import { mountLessons } from "./lessons.js";
import {
  COINS,
  COLS,
  FINISH_COL,
  RACE_MS,
  ROBOT_NAMES,
  ROBOT_ORDER,
  ROWS,
  SIMULTANEOUS_COIN_RULE,
  STEP_MS,
  WALLS,
  cellKey,
  createRace,
  raceStandings,
  stepRace,
} from "./rules.js";

const START_WEIGHT = 1.72;
const CELL_WEIGHT = 1;
const SPRITE_WEIGHT = 0.78;
const TOTAL_WEIGHT = START_WEIGHT + (COLS - 1) * CELL_WEIGHT;
const PYTHON_TIMEOUT_MS = 2500;
const PYTHON_HARD_TIMEOUT_MS = 6000;
const SOURCE_LIMIT = 30000;
const STORAGE_KEY = "python-robot-race-programs";
const VIEW_KEY = "python-robot-race-view";
const BLANK_PROGRAM = "# Write your robot's instructions here";

const COLORS = {
  blue: "#3c9cf0",
  purple: "#a86bff",
  orange: "#ff8d2f",
  green: "#35d36a",
};

const arena = document.querySelector("#arena");
const grid = document.querySelector("#grid");
const wallsLayer = document.querySelector("#walls");
const coinsLayer = document.querySelector("#coins");
const robotsLayer = document.querySelector("#robots");
const tabs = document.querySelector("#tabs");
const editor = document.querySelector("#editor");
const gutter = document.querySelector("#gutter");
const coinRule = document.querySelector("#coin-rule");
const guideRobot = document.querySelector("#guide-robot");
const resultsWrap = document.querySelector("#results-wrap");
const scores = document.querySelector("#scores");
const errorBox = document.querySelector("#error");
const outputBox = document.querySelector("#output");
const outputPlayer = document.querySelector("#output-player");
const runButton = document.querySelector("#run");
const resetButton = document.querySelector("#reset");
const results = document.querySelector("#results");
const statusBadge = document.querySelector("#status");
const savedNote = document.querySelector("#saved-note");
const raceView = document.querySelector("#race-view");
const lessonsView = document.querySelector("#lessons-view");
const modeRace = document.querySelector("#mode-race");
const modeLessons = document.querySelector("#mode-lessons");
const clock = document.querySelector("#clock");
const timeBar = document.querySelector("#time-bar");

const robotElements = new Map();
const scoreElements = new Map();

let programs = {};
let outputs = Object.fromEntries(ROBOT_ORDER.map((id) => [id, ""]));
let activeRobot = "blue";
let editorReady = false;
let raceState = createRace();
let phase = "loading";
let pythonReady = false;
let pythonBusy = false;
let runToken = 0;
let frameId = 0;
let displayedSecond = 60;
let worker = null;
let readyPromise = Promise.resolve();
let interruptBuffer = null;

try {
  if (typeof crossOriginIsolated === "boolean" && crossOriginIsolated) {
    interruptBuffer = new Uint8Array(new SharedArrayBuffer(1));
  }
} catch {
  interruptBuffer = null;
}

arena.style.setProperty("--aspect", String(TOTAL_WEIGHT / ROWS));
coinRule.textContent = SIMULTANEOUS_COIN_RULE;

for (const id of ROBOT_ORDER) {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.role = "tab";
  tab.id = `tab-${id}`;
  tab.dataset.robot = id;
  tab.textContent = ROBOT_NAMES[id];
  tab.style.background = COLORS[id];
  tab.setAttribute("aria-selected", id === activeRobot ? "true" : "false");
  tab.setAttribute("aria-controls", "editor");
  tab.addEventListener("click", () => selectRobot(id));
  tabs.append(tab);

  const robot = document.createElement("div");
  robot.className = "robot instant";
  robot.dataset.robot = id;
  robot.innerHTML = `<div class="sprite">${robotMarkup(COLORS[id])}</div><span class="badge"></span><span class="yours">Your robot</span>`;
  robotsLayer.append(robot);
  robotElements.set(id, robot);

  const score = document.createElement("p");
  score.className = "score";
  score.dataset.robot = id;
  score.style.background = COLORS[id];
  score.innerHTML = `<span class="face">${robotMarkup(COLORS[id])}</span><span class="count"></span>`;
  scores.append(score);
  scoreElements.set(id, score);
}

tabs.addEventListener("keydown", (event) => {
  const current = ROBOT_ORDER.indexOf(activeRobot);
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = ROBOT_ORDER[(current + delta + ROBOT_ORDER.length) % ROBOT_ORDER.length];
    selectRobot(next);
    document.querySelector(`#tab-${next}`).focus();
  }
});

buildArena();
renderWorld(raceState, []);
setClock(RACE_MS);
showEmptyResults();

editor.addEventListener("input", () => {
  programs[activeRobot] = editor.value;
  savePrograms();
  paintGutter();
});
editor.addEventListener("scroll", () => {
  gutter.scrollTop = editor.scrollTop;
});
runButton.addEventListener("click", () => {
  void startRun();
});
resetButton.addEventListener("click", resetRace);

const lessonView = mountLessons(lessonsView, {
  onTryRace() {
    showView("race", { focusEditor: true });
  },
});

modeRace.addEventListener("click", () => showView("race"));
modeLessons.addEventListener("click", () => showView("lessons"));
document.querySelector(".mode-tabs").addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  const lessons = event.key === "ArrowRight";
  showView(lessons ? "lessons" : "race");
  (lessons ? modeLessons : modeRace).focus();
});

void boot();

function showView(next, { focusEditor = false } = {}) {
  const lessons = next === "lessons";
  document.body.classList.toggle("view-lessons", lessons);
  raceView.hidden = lessons;
  lessonsView.hidden = !lessons;
  modeRace.setAttribute("aria-selected", lessons ? "false" : "true");
  modeLessons.setAttribute("aria-selected", lessons ? "true" : "false");
  try {
    sessionStorage.setItem(VIEW_KEY, next);
  } catch {
    // The open tab still changes when session storage is blocked.
  }
  if (lessons) lessonView.restoreScroll();
  if (focusEditor) requestAnimationFrame(() => editor.focus());
}

function bootWorker() {
  if (worker) worker.terminate();
  worker = new Worker(new URL("./pyodide-worker.mjs", import.meta.url), { type: "module" });
  readyPromise = new Promise((resolve, reject) => {
    const onMessage = (event) => {
      if (event.data.type === "ready") {
        worker.removeEventListener("message", onMessage);
        resolve();
      } else if (event.data.type === "init-error") {
        worker.removeEventListener("message", onMessage);
        reject(new Error(event.data.error));
      }
    };
    worker.addEventListener("message", onMessage);
    worker.postMessage({ type: "init", interruptBuffer });
  });
  return readyPromise;
}

function loadPrograms() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (saved && typeof saved === "object") {
      if (ROBOT_ORDER.includes(saved.__active)) activeRobot = saved.__active;
      return Object.fromEntries(
        ROBOT_ORDER.map((id) => [id, typeof saved[id] === "string" ? saved[id] : BLANK_PROGRAM]),
      );
    }
  } catch {
    // Unreadable storage falls back to the blank starter comment.
  }
  return Object.fromEntries(ROBOT_ORDER.map((id) => [id, BLANK_PROGRAM]));
}

function savePrograms() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...programs, __active: activeRobot }));
    savedNote.hidden = false;
    return true;
  } catch {
    savedNote.hidden = true;
    return false;
  }
}

async function boot() {
  setStatus("Loading…", "busy");
  programs = loadPrograms();
  editor.disabled = false;
  selectRobot(activeRobot);
  editorReady = true;
  savePrograms();
  try {
    if (sessionStorage.getItem(VIEW_KEY) === "lessons") showView("lessons");
  } catch {
    // Stay on the race when session storage cannot be read.
  }
  try {
    await bootWorker();
    pythonReady = true;
    if (phase === "loading") setPhase("ready");
  } catch (error) {
    pythonReady = false;
    setStatus("Python failed", "error");
    showError(
      error.message ||
        "The Python runtime failed to load. Check the network connection and reload.",
    );
  }
}

function selectRobot(id) {
  if (editorReady && programs[activeRobot] !== undefined) {
    programs[activeRobot] = editor.value;
    savePrograms();
  }
  activeRobot = id;
  editor.value = programs[id] ?? "";
  editor.setAttribute("aria-label", `${ROBOT_NAMES[id]}'s Python program`);
  for (const button of tabs.querySelectorAll("button")) {
    button.setAttribute("aria-selected", button.dataset.robot === id ? "true" : "false");
  }
  guideRobot.innerHTML = robotMarkup(COLORS[id]);
  highlightSelected();
  paintGutter();
  renderOutput();
}

function highlightSelected() {
  for (const id of ROBOT_ORDER) {
    robotElements.get(id).classList.toggle("selected", id === activeRobot);
    scoreElements.get(id).classList.toggle("selected", id === activeRobot);
  }
}

function paintGutter() {
  const count = Math.max(12, editor.value.split("\n").length);
  gutter.replaceChildren(
    ...Array.from({ length: count }, (_, index) => {
      const line = document.createElement("span");
      line.textContent = String(index + 1);
      return line;
    }),
  );
  gutter.scrollTop = editor.scrollTop;
}

async function startRun() {
  if (!pythonReady || pythonBusy || phase === "racing" || phase === "checking") return;
  programs[activeRobot] = editor.value;
  const token = ++runToken;
  pythonBusy = true;
  setPhase("checking");
  clearError();
  editor.readOnly = true;
  const queues = {};
  try {
    for (const id of ROBOT_ORDER) {
      const source = programs[id] ?? "";
      if (source.length > SOURCE_LIMIT) {
        if (token !== runToken) return;
        failProgram(
          id,
          `${ROBOT_NAMES[id]}'s program is too long. Keep it under ${SOURCE_LIMIT.toLocaleString()} characters.`,
        );
        return;
      }
      outputs[id] = "";
      renderOutput();
      const result = await runProgram(id, source);
      if (token !== runToken) return;
      outputs[id] = typeof result.output === "string" ? result.output : "";
      renderOutput();
      if (!result.ok) {
        failProgram(id, formatProgramError(id, result.error));
        return;
      }
      queues[id] = result.actions;
    }
    if (token !== runToken) return;
    beginRace(queues);
  } finally {
    pythonBusy = false;
    if (token !== runToken) {
      editor.readOnly = false;
      if (pythonReady && phase !== "racing" && phase !== "finished" && phase !== "error") {
        setPhase("ready");
      }
    }
    updateRunButton();
  }
}

function failProgram(id, message) {
  selectRobot(id);
  showError(message);
  editor.readOnly = false;
  setPhase("error");
  editor.focus();
}

async function runProgram(id, source) {
  await readyPromise;
  const requestId = ++runProgram.requestId;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(soft);
      clearTimeout(hard);
      worker.removeEventListener("message", onMessage);
      resolve(value);
    };
    const soft = setTimeout(() => {
      if (interruptBuffer) interruptBuffer[0] = 2;
    }, PYTHON_TIMEOUT_MS);
    const hard = setTimeout(() => {
      finish({ ok: false, error: "TIMEOUT", terminated: true });
      pythonReady = false;
      updateRunButton();
      setStatus("Reloading Python…", "busy");
      bootWorker()
        .then(() => {
          pythonReady = true;
          updateRunButton();
          if (phase === "loading") setPhase("ready");
        })
        .catch(() => {
          pythonReady = false;
          setStatus("Python failed", "error");
          updateRunButton();
        });
    }, PYTHON_HARD_TIMEOUT_MS);
    const onMessage = (event) => {
      const data = event.data;
      if (data.type === "result" && data.requestId === requestId) finish(data);
    };
    worker.addEventListener("message", onMessage);
    if (interruptBuffer) interruptBuffer[0] = 0;
    worker.postMessage({
      type: "run",
      requestId,
      id,
      source,
      filename: `${ROBOT_NAMES[id]}.py`,
    });
  });
}
runProgram.requestId = 0;

function beginRace(queues) {
  cancelAnimationFrame(frameId);
  raceState = createRace(queues);
  renderWorld(raceState, [], true);
  showEmptyResults();
  setPhase("racing");
  editor.readOnly = true;
  const started = performance.now();
  let nextActionAt = STEP_MS;
  displayedSecond = 60;
  const tick = (now) => {
    if (phase !== "racing") return;
    const elapsed = now - started;
    const remaining = Math.max(0, RACE_MS - elapsed);
    setClock(remaining);
    while (nextActionAt <= elapsed && nextActionAt < RACE_MS) {
      const actionTime = nextActionAt;
      const stepped = stepRace(raceState, actionTime);
      raceState = stepped.state;
      renderWorld(raceState, stepped.events);
      nextActionAt += STEP_MS;
      if (ROBOT_ORDER.every((id) => raceState.robots[id].finished)) {
        setClock(RACE_MS - actionTime);
        finishRace();
        return;
      }
    }
    if (elapsed >= RACE_MS) {
      setClock(0);
      finishRace();
      return;
    }
    frameId = requestAnimationFrame(tick);
  };
  frameId = requestAnimationFrame(tick);
}

function finishRace() {
  if (phase !== "racing") return;
  cancelAnimationFrame(frameId);
  setPhase("finished");
  editor.readOnly = false;
  renderResults(raceStandings(raceState));
}

function resetRace() {
  runToken += 1;
  if (interruptBuffer) interruptBuffer[0] = 2;
  cancelAnimationFrame(frameId);
  raceState = createRace();
  renderWorld(raceState, [], true);
  setClock(RACE_MS);
  showEmptyResults();
  clearError();
  editor.readOnly = false;
  if (phase === "racing" || phase === "finished" || phase === "checking") {
    phase = pythonReady ? "ready" : "loading";
  }
  if (pythonBusy) setStatus("Stopping…", "busy");
  else if (pythonReady) setPhase("ready");
  else setStatus("Loading Python…", "busy");
  updateRunButton();
}

function setPhase(next) {
  phase = next;
  if (next === "ready") setStatus("Ready", "ready");
  if (next === "checking") setStatus("Checking…", "busy");
  if (next === "racing") setStatus("Racing", "racing");
  if (next === "finished") setStatus("Finished", "done");
  if (next === "error") setStatus("Fix code", "error");
  if (next === "loading") setStatus("Loading…", "busy");
  updateRunButton();
}

function updateRunButton() {
  const canRun = phase === "ready" || phase === "error" || phase === "finished";
  runButton.disabled = !(pythonReady && !pythonBusy && canRun);
}

function setStatus(text, kind) {
  statusBadge.textContent = text;
  statusBadge.className = `status ${kind || ""}`.trim();
}

function setClock(remaining) {
  const seconds = Math.ceil(remaining / 1000);
  const shown = Math.min(60, Math.max(0, seconds));
  if (shown !== displayedSecond) {
    displayedSecond = shown;
    const minutes = Math.floor(shown / 60);
    const rest = shown % 60;
    clock.textContent = `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
  }
  timeBar.style.transform = `scaleX(${Math.max(0, remaining) / RACE_MS})`;
}

function showEmptyResults() {
  results.replaceChildren();
  resultsWrap.hidden = true;
}

function renderResults(standings) {
  resultsWrap.hidden = false;
  results.replaceChildren();
  for (const robot of standings.finishers) {
    results.append(resultRow(robot, true));
  }
  for (const robot of standings.dnf) {
    results.append(resultRow(robot, false));
  }
}

function resultRow(robot, finished) {
  const row = document.createElement("div");
  row.className = "result-row";
  if (finished && robot.rank === 1) row.classList.add("is-first");

  const place = document.createElement("span");
  place.className = "place";
  if (finished) {
    place.textContent = ordinal(robot.rank);
  } else {
    place.innerHTML =
      '<svg class="clock-mini" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"></circle><path d="M12 8v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path></svg>';
  }

  const face = document.createElement("span");
  face.className = "mini";
  face.innerHTML = robotMarkup(COLORS[robot.id]);

  const name = document.createElement("span");
  name.className = "rname";
  name.textContent = robot.name;

  const score = document.createElement("span");
  score.className = "rscore";
  if (finished) {
    const coins = robot.coins === 1 ? "1 coin" : `${robot.coins} coins`;
    score.textContent = `${coins} · ${(robot.finishTime / 1000).toFixed(1)}s`;
  } else {
    score.classList.add("dnf-label");
    score.textContent = "Did not finish";
  }

  row.append(place, face, name, score);
  return row;
}

function ordinal(rank) {
  const suffix = rank % 10 === 1 && rank % 100 !== 11
    ? "st"
    : rank % 10 === 2 && rank % 100 !== 12
      ? "nd"
      : rank % 10 === 3 && rank % 100 !== 13
        ? "rd"
        : "th";
  return `${rank}${suffix}`;
}

function formatProgramError(id, error) {
  const name = ROBOT_NAMES[id];
  if (error === "TIMEOUT") {
    return `${name}'s program was stopped because it ran too long. Check for an infinite loop.`;
  }
  const cleaned = String(error).replace(/^PythonError:\s*/i, "").trim();
  return `${name}'s program failed:\n${cleaned}`;
}

function renderOutput() {
  outputPlayer.textContent = ROBOT_NAMES[activeRobot];
  const text = outputs[activeRobot] || "";
  outputBox.textContent = text || "Nothing has been printed for this robot.";
  outputBox.classList.toggle("is-empty", text.length === 0);
}

function showError(message) {
  errorBox.hidden = false;
  errorBox.textContent = message;
}

function clearError() {
  errorBox.hidden = true;
  errorBox.textContent = "";
}

function buildArena() {
  const svgNS = "http://www.w3.org/2000/svg";
  grid.setAttribute("viewBox", `0 0 ${TOTAL_WEIGHT} ${ROWS}`);
  grid.setAttribute("preserveAspectRatio", "none");
  for (let column = 1; column < COLS; column += 1) {
    const line = document.createElementNS(svgNS, "line");
    const x = columnLeft(column);
    line.setAttribute("x1", x);
    line.setAttribute("x2", x);
    line.setAttribute("y1", 0);
    line.setAttribute("y2", ROWS);
    grid.append(line);
  }
  for (let row = 1; row < ROWS; row += 1) {
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", 0);
    line.setAttribute("x2", TOTAL_WEIGHT);
    line.setAttribute("y1", row);
    line.setAttribute("y2", row);
    grid.append(line);
  }

  const finish = document.querySelector("#finish-strip");
  finish.style.left = percent(columnLeft(FINISH_COL));
  finish.style.width = percent(columnWidth(FINISH_COL));
  const start = document.querySelector("#start-line");
  start.style.left = percent(columnLeft(1));
  const startFlag = document.querySelector("#start-flag");
  startFlag.style.left = percent(columnLeft(1));
  startFlag.style.top = "8px";
  const finishFlag = document.querySelector("#finish-flag");
  finishFlag.style.left = percent(columnLeft(FINISH_COL) + columnWidth(FINISH_COL) / 2);
  finishFlag.style.top = "8px";

  for (const [x, y] of WALLS) {
    const wall = document.createElement("div");
    wall.className = "wall";
    placeInCell(wall, x, y, 0.72, 0.62);
    wallsLayer.append(wall);
  }
  for (const [x, y] of COINS) {
    const coin = document.createElement("div");
    coin.className = "coin";
    coin.dataset.key = cellKey(x, y);
    coin.innerHTML = coinMarkup();
    placeInCell(coin, x, y, 0.5, 0.5);
    coinsLayer.append(coin);
  }
}

function renderWorld(state, events, instant = false) {
  const bumps = new Set(events.filter((event) => event.type === "blocked").map((event) => event.id));
  const groups = new Map();
  for (const id of ROBOT_ORDER) {
    const robot = state.robots[id];
    const key = cellKey(robot.x, robot.y);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(id);
  }
  for (const id of ROBOT_ORDER) {
    const robot = state.robots[id];
    const element = robotElements.get(id);
    element.classList.toggle("instant", instant);
    const sprite = SPRITE_WEIGHT;
    const cell = columnWidth(robot.x);
    const width = sprite;
    const height = sprite * (96 / 80);
    let left = columnLeft(robot.x) + (cell - width) / 2;
    if (robot.x === 0) left = columnLeft(0) + cell - width - 0.08;
    const sharing = groups.get(cellKey(robot.x, robot.y));
    const offset = sharing.length > 1 ? (sharing.indexOf(id) - (sharing.length - 1) / 2) * 0.18 : 0;
    element.style.width = percent(width);
    element.style.height = `${(height / ROWS) * 100}%`;
    element.style.left = percent(left + offset);
    element.style.top = `${((robot.y + (1 - height) / 2) / ROWS) * 100}%`;
    const badge = element.querySelector(".badge");
    badge.textContent = String(robot.coins);
    badge.classList.toggle("show", robot.coins > 0);
    element.classList.toggle("selected", id === activeRobot);
    element.classList.remove("bump");
    if (bumps.has(id) && !instant) {
      void element.offsetWidth;
      element.classList.add("bump");
    }
    const count = scoreElements.get(id).querySelector(".count");
    const coins = robot.coins === 1 ? "1 coin" : `${robot.coins} coins`;
    count.textContent = `${robot.name}: ${coins}`;
    scoreElements.get(id).classList.toggle("selected", id === activeRobot);
  }
  for (const coin of coinsLayer.children) {
    coin.classList.toggle("gone", !state.coins.has(coin.dataset.key));
  }
  if (instant) {
    requestAnimationFrame(() => {
      for (const element of robotElements.values()) element.classList.remove("instant");
    });
  }
}

function placeInCell(element, x, y, widthFactor, heightFactor) {
  const width = columnWidth(x) * widthFactor;
  const height = heightFactor;
  const left = columnLeft(x) + (columnWidth(x) - width) / 2;
  const top = y + (1 - height) / 2;
  element.style.left = percent(left);
  element.style.top = `${(top / ROWS) * 100}%`;
  element.style.width = percent(width);
  element.style.height = `${(height / ROWS) * 100}%`;
}

function columnLeft(x) {
  return x === 0 ? 0 : START_WEIGHT + (x - 1) * CELL_WEIGHT;
}

function columnWidth(x) {
  return x === 0 ? START_WEIGHT : CELL_WEIGHT;
}

function percent(units) {
  return `${(units / TOTAL_WEIGHT) * 100}%`;
}

function robotMarkup(color) {
  return `<svg viewBox="0 0 80 96" aria-hidden="true">
    <ellipse cx="40" cy="91" rx="16" ry="4" fill="rgba(20,40,30,0.18)"></ellipse>
    <line x1="40" y1="16" x2="40" y2="6" stroke="#243044" stroke-width="3" stroke-linecap="round"></line>
    <circle cx="40" cy="5" r="3.5" fill="#243044"></circle>
    <rect x="13" y="16" width="54" height="38" rx="16" fill="${color}" stroke="#243044" stroke-width="2.5"></rect>
    <rect x="20" y="23" width="40" height="25" rx="12" fill="#f7fbff"></rect>
    <ellipse cx="32" cy="35" rx="4" ry="4.4" fill="#243044"></ellipse>
    <ellipse cx="48" cy="35" rx="4" ry="4.4" fill="#243044"></ellipse>
    <circle cx="33.3" cy="33.6" r="1.3" fill="white"></circle>
    <circle cx="49.3" cy="33.6" r="1.3" fill="white"></circle>
    <path d="M33 43q7 6 14 0" fill="none" stroke="#243044" stroke-width="2" stroke-linecap="round"></path>
    <rect x="22" y="52" width="36" height="22" rx="10" fill="${color}" stroke="#243044" stroke-width="2.5"></rect>
    <rect x="31" y="58" width="18" height="10" rx="5" fill="white"></rect>
    <rect x="8" y="56" width="12" height="8" rx="4" fill="${color}" stroke="#243044" stroke-width="2"></rect>
    <rect x="60" y="56" width="12" height="8" rx="4" fill="${color}" stroke="#243044" stroke-width="2"></rect>
    <rect x="26" y="73" width="10" height="12" rx="4" fill="#243044"></rect>
    <rect x="44" y="73" width="10" height="12" rx="4" fill="#243044"></rect>
  </svg>`;
}

function coinMarkup() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="25" r="15" fill="#e39b16"></circle>
    <circle cx="24" cy="23" r="15" fill="#ffd45a" stroke="#f0b429" stroke-width="2"></circle>
    <ellipse cx="19" cy="18" rx="4" ry="2.4" fill="white" opacity="0.8"></ellipse>
    <path d="M37 8l1.2 3.2L41.5 12l-3.3.8L37 16l-1.2-3.2L32.5 12l3.3-.8z" fill="#fff6cc"></path>
  </svg>`;
}
