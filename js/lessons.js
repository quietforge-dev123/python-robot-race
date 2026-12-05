import { LESSONS, highlightPython } from "./lesson-data.js";

const LESSON_KEY = "python-robot-race-lesson";
const SCROLL_KEY = "python-robot-race-lesson-scroll";

const COLORS = {
  blue: "#3c9cf0",
  purple: "#a86bff",
};

export function mountLessons(root, { onTryRace }) {
  let index = loadIndex();
  const scrolls = loadScrolls();

  root.innerHTML = `
    <div class="lessons-layout">
      <aside class="lesson-sidebar">
        <h2>PYTHON BASICS</h2>
        <p class="sidebar-lead">Read a lesson. Try it in your race.</p>
        <div class="lesson-nav" id="lesson-nav" role="tablist" aria-label="Python basics lessons"></div>
        <div class="sidebar-mascot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
        <p class="sidebar-foot">Learn at your own pace.</p>
      </aside>
      <div class="lesson-reading" id="lesson-reading" tabindex="-1"></div>
    </div>
  `;

  const nav = root.querySelector("#lesson-nav");
  const reading = root.querySelector("#lesson-reading");

  LESSONS.forEach((lesson, lessonIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lesson-link";
    button.id = `lesson-tab-${lesson.id}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", "lesson-reading");
    button.dataset.index = String(lessonIndex);
    button.innerHTML = `<span class="lesson-num">${lesson.number}</span><span>${lesson.title}</span>`;
    button.addEventListener("click", () => selectLesson(lessonIndex));
    nav.append(button);
  });

  nav.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const delta = event.key === "ArrowDown" ? 1 : -1;
    const next = (index + delta + LESSONS.length) % LESSONS.length;
    selectLesson(next);
    nav.querySelector(`[data-index="${next}"]`).focus();
  });

  reading.addEventListener("scroll", () => {
    scrolls[LESSONS[index].id] = reading.scrollTop;
    saveScrolls(scrolls);
  });

  function selectLesson(next) {
    scrolls[LESSONS[index].id] = reading.scrollTop;
    saveScrolls(scrolls);
    index = next;
    sessionStorage.setItem(LESSON_KEY, LESSONS[index].id);
    render();
    reading.scrollTop = scrolls[LESSONS[index].id] || 0;
  }

  function render() {
    const lesson = LESSONS[index];
    for (const button of nav.querySelectorAll(".lesson-link")) {
      const selected = Number(button.dataset.index) === index;
      button.setAttribute("aria-selected", selected ? "true" : "false");
    }
    reading.innerHTML = lessonMarkup(lesson, index);
    reading.querySelector("[data-try]")?.addEventListener("click", () => onTryRace());
    reading.querySelector("[data-prev]")?.addEventListener("click", () => selectLesson(index - 1));
    reading.querySelector("[data-next]")?.addEventListener("click", () => selectLesson(index + 1));
    keepLessonVisible();
  }

  function keepLessonVisible() {
    const button = nav.querySelector(`[data-index="${index}"]`);
    const sidebar = button.closest(".lesson-sidebar");
    const top = button.offsetTop;
    const bottom = top + button.offsetHeight;
    if (top < sidebar.scrollTop) sidebar.scrollTop = Math.max(0, top - 8);
    else if (bottom > sidebar.scrollTop + sidebar.clientHeight) {
      sidebar.scrollTop = bottom - sidebar.clientHeight + 8;
    }
  }

  render();
  reading.scrollTop = scrolls[LESSONS[index].id] || 0;

  return {
    restoreScroll() {
      reading.scrollTop = scrolls[LESSONS[index].id] || 0;
    },
  };
}

function lessonMarkup(lesson, index) {
  const previous = LESSONS[index - 1];
  const next = LESSONS[index + 1];
  return `
    <article class="lesson-card" aria-labelledby="lesson-title">
      <p class="lesson-kicker">Lesson ${lesson.number}</p>
      <h2 id="lesson-title">${escapeText(lesson.title)}</h2>
      ${bodyFor(lesson)}
      <div class="your-turn">
        <p class="turn-label">Your turn</p>
        <div>${lesson.turn.map((line) => `<p>${escapeText(line)}</p>`).join("")}</div>
      </div>
      <footer class="lesson-footer">
        <div class="lesson-jumps">
          ${previous ? `<button type="button" data-prev>Previous: ${escapeText(previous.title)}</button>` : ""}
          ${next ? `<button type="button" data-next>Next: ${escapeText(next.title)}</button>` : ""}
        </div>
        <div class="try-wrap">
          <button type="button" class="try-race" data-try>Try in Race</button>
          <p>Opens your existing editor. Your code stays saved.</p>
        </div>
      </footer>
    </article>
  `;
}

function bodyFor(lesson) {
  if (lesson.id === "first-command") return firstCommand(lesson);
  if (lesson.id === "meet-robot") return meetRobot(lesson);
  if (lesson.id === "four-actions") return fourActions(lesson);
  if (lesson.id === "order-matters") return orderMatters(lesson);
  if (lesson.id === "comments") return commentsLesson(lesson);
  if (lesson.id === "variables") return variablesLesson(lesson);
  if (lesson.id === "types") return typesLesson(lesson);
  if (lesson.id === "print") return printLesson(lesson);
  if (lesson.id === "numbers") return numbersLesson(lesson);
  return loopsLesson(lesson);
}

function firstCommand(lesson) {
  return `
    <div class="intro-row">
      <div class="intro-bot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
      <div>${lesson.intro.map((line) => `<p>${escapeText(line)}</p>`).join("")}</div>
    </div>
    <h3>Read this example</h3>
    <div class="example-row">
      ${codeBlock(lesson.example)}
      <div class="move-demo" aria-hidden="true">
        <div class="mini-tile">${robotSvg(COLORS.blue)}</div>
        <span class="mini-arrow">→</span>
        <div class="mini-tile dashed"></div>
      </div>
    </div>
    <p class="example-note">${escapeText(lesson.exampleNote)}</p>
    <h3>What does each part mean?</h3>
    <div class="part-grid">
      ${lesson.parts.map((part, partIndex) => `
        <article class="syntax-part part-${partIndex}">
          <p class="syntax-token">${escapeText(part.token)}</p>
          <p class="syntax-role">${escapeText(part.role)}</p>
          <p>${escapeText(part.text)}</p>
        </article>
      `).join("")}
    </div>
    <p class="method-note">${escapeText(lesson.method)}</p>
  `;
}

function meetRobot(lesson) {
  return `
    <div class="intro-row">
      <div class="intro-bot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
      <div>${lesson.intro.map((line) => `<p>${withRobotWord(line)}</p>`).join("")}</div>
    </div>
    <h3>One robot, two things to understand</h3>
    <div class="two-cards">
      <article class="info-pane">
        <h4>Its information</h4>
        <p>${escapeText(lesson.information)}</p>
        <div class="stat-row">
          <span class="mini-face">${robotSvg(COLORS.blue)}</span>
          <span class="name-pill blue">Blue</span>
          <span class="stat">Position <span class="grid-dots" aria-hidden="true"></span></span>
          <span class="stat">Coins: 0</span>
        </div>
      </article>
      <article class="info-pane actions-pane">
        <h4>Its actions</h4>
        <p>${escapeText(lesson.actions)}</p>
        ${codeBlock(lesson.example)}
        <p class="method-note">${escapeText(lesson.method)}</p>
      </article>
    </div>
    <h3>Same name. Different robot.</h3>
    <div class="two-cards">
      ${lesson.programs.map((program) => `
        <article class="program-card ${program.robot}">
          <span class="mini-face">${robotSvg(COLORS[program.robot])}</span>
          <div>
            <p class="program-title">${escapeText(program.title)}</p>
            ${codeBlock([program.code])}
            <p>${escapeText(program.note)}</p>
          </div>
        </article>
      `).join("")}
    </div>
    <p class="center-note">${withRobotWord(lesson.sameName)}</p>
  `;
}

function fourActions(lesson) {
  const pictures = [
    `<div class="mini-tile">${robotSvg(COLORS.blue)}</div><span class="mini-arrow">→</span><div class="mini-tile dashed"></div>`,
    `<div class="stack"><div class="mini-tile dashed"></div><span class="mini-arrow up">↑</span><div class="mini-tile">${robotSvg(COLORS.blue)}</div></div>`,
    `<div class="stack"><div class="mini-tile">${robotSvg(COLORS.blue)}</div><span class="mini-arrow down">↓</span><div class="mini-tile dashed"></div></div>`,
    `<div class="mini-tile same"><span class="on-tile">${robotSvg(COLORS.blue)}</span><span class="on-coin"></span></div>`,
  ];
  return `
    <div class="intro-row">
      <div class="intro-bot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
      <div>${lesson.intro.map((line) => `<p>${escapeText(line)}</p>`).join("")}</div>
    </div>
    <div class="action-grid">
      ${lesson.actions.map((action, actionIndex) => `
        <article class="action-lesson">
          <h3>${actionIndex + 1}. ${escapeText(action.title)}</h3>
          <div class="action-body">
            <div>
              ${codeBlock([action.code])}
              ${action.lines.map((line) => `<p>${escapeText(line)}</p>`).join("")}
            </div>
            <div class="move-demo" aria-hidden="true">${pictures[actionIndex]}</div>
          </div>
        </article>
      `).join("")}
    </div>
    <p class="remember">${lesson.remember.map((line) => escapeText(line)).join("<br>")}</p>
  `;
}

function orderMatters(lesson) {
  return `
    <div class="intro-row">
      <div class="intro-bot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
      <div>${lesson.intro.map((line) => `<p>${escapeText(line)}</p>`).join("")}</div>
    </div>
    <div class="setup-banner">
      <p><strong>Same start for both examples.</strong> ${escapeText(lesson.setup)}</p>
      <div class="move-demo" aria-hidden="true">
        <div class="mini-tile">${robotSvg(COLORS.blue)}</div>
        <div class="mini-tile"><span class="on-coin"></span></div>
      </div>
    </div>
    <div class="two-cards">
      ${lesson.examples.map((example) => `
        <article class="order-card ${example.coins ? "got-coin" : "missed-coin"}">
          <h3>${escapeText(example.title)}</h3>
          ${codeBlock(example.code, true)}
          <ol>${example.steps.map((step) => `<li>${escapeText(step)}</li>`).join("")}</ol>
          <div class="end-state ${example.coins ? "" : "same"}" aria-hidden="true">
            ${example.coins ? `${robotSvg(COLORS.blue)}<span class="on-coin"></span>` : `<span class="on-tile">${robotSvg(COLORS.blue)}</span><span class="on-coin"></span>`}
          </div>
          ${example.stillThere ? `<p class="still-there">${escapeText(example.stillThere)}</p>` : ""}
          <p class="result-pill">Result: ${escapeText(example.result)}</p>
        </article>
      `).join("")}
    </div>
    <p class="remember">${reminderHtml(lesson.reminder)}</p>
  `;
}

function reminderHtml(text) {
  const command = "robot.collect.coin()";
  const [before, after] = text.split(command);
  return `${escapeText(before)}<code>${highlightPython(command)}</code>${escapeText(after || "")}`;
}

function withRobotWord(text) {
  return escapeText(text).replaceAll("robot", "<strong class=\"tok-name\">robot</strong>");
}

function commentsLesson(lesson) {
  return `
    ${intro(lesson)}
    <h3>Read this example</h3>
    <div class="example-row">
      ${codeBlock(lesson.example, true)}
      <div class="callouts">
        ${lesson.exampleNotes.map((note) => `<p>${escapeText(note)}</p>`).join("")}
      </div>
    </div>
    <h3>Two ways to write a comment</h3>
    <div class="two-cards">
      ${lesson.forms.map((form) => `
        <article class="info-pane">
          <h4>${escapeText(form.title)}</h4>
          ${codeBlock(form.code)}
          <p>${escapeText(form.note)}</p>
        </article>
      `).join("")}
    </div>
    <div class="setup-banner">
      <p><strong>#</strong> ${escapeText(lesson.silencedNote)}</p>
      ${codeBlock([lesson.silenced])}
    </div>
  `;
}

function variablesLesson(lesson) {
  return `
    ${intro(lesson)}
    <h3>Give a value a name</h3>
    <div class="example-row">
      ${codeBlock([lesson.assignment])}
      <div class="part-grid variable-parts">
        ${lesson.parts.map((part, partIndex) => `
          <article class="syntax-part part-${partIndex}">
            <p class="syntax-token">${escapeText(part.token)}</p>
            <p class="syntax-role">${escapeText(part.role)}</p>
            <p>${escapeText(part.text)}</p>
          </article>
        `).join("")}
      </div>
    </div>
    <p>${escapeText(lesson.meaning)}</p>
    <h3>Change the value</h3>
    <div class="example-row">
      ${codeBlock(lesson.change, true)}
      <div class="callouts">
        ${lesson.changeNotes.map((note) => `<p>${escapeText(note)}</p>`).join("")}
      </div>
    </div>
    <p class="center-note">${escapeText(lesson.names)}</p>
    <p class="remember">${escapeText(lesson.notScore)}</p>
  `;
}

function typesLesson(lesson) {
  return `
    ${intro(lesson)}
    <div class="action-grid">
      ${lesson.types.map((item) => `
        <article class="info-pane">
          <h4>${escapeText(item.title)} <span class="type-badge">${escapeText(item.badge)}</span></h4>
          ${codeBlock([item.code])}
          <p>${escapeText(item.text)}</p>
          <p class="example-note">${escapeText(item.examples)}</p>
        </article>
      `).join("")}
    </div>
    <div class="setup-banner">
      <p><strong>Quotes change the type.</strong></p>
      <div class="type-pills">
        ${lesson.quotes.map((item) => `<span>${escapeText(item.label)} → ${escapeText(item.text)}</span>`).join("")}
      </div>
      <p>${escapeText(lesson.quotesNote)}</p>
    </div>
  `;
}

function printLesson(lesson) {
  return `
    ${intro(lesson)}
    <h3>Read the code. See the output.</h3>
    <div class="two-cards">
      <article class="info-pane">
        <h4>Python code</h4>
        ${codeBlock(lesson.code, true)}
      </article>
      <article class="info-pane output-sample">
        <h4>Output</h4>
        <pre class="sample-output">${escapeText(lesson.output)}</pre>
        <p>${escapeText(lesson.outputNote)}</p>
      </article>
    </div>
    <p class="center-note">${escapeText(lesson.remains)}</p>
    <h3>A variable or text?</h3>
    <div class="two-cards">
      ${lesson.compare.map((item) => `
        <article class="info-pane">
          ${codeBlock([item.code])}
          <p><strong>Output:</strong> ${escapeText(item.output)}</p>
          <p>${escapeText(item.note)}</p>
        </article>
      `).join("")}
    </div>
    <p class="remember">${escapeText(lesson.builtin)}</p>
  `;
}

function numbersLesson(lesson) {
  return `
    ${intro(lesson)}
    <div class="operator-grid">
      ${lesson.operators.map((item) => `
        <article class="operator">
          <p class="op-symbol" aria-hidden="true">${escapeText(item.symbol)}</p>
          <p>${escapeText(item.name)}</p>
          ${codeBlock([item.code])}
          <p>Output: ${escapeText(item.output)}</p>
        </article>
      `).join("")}
    </div>
    <p class="center-note">${escapeText(lesson.divideNote)}</p>
    <h3>Calculate with variables</h3>
    <div class="two-cards">
      <article class="info-pane">
        ${codeBlock(lesson.plan, true)}
      </article>
      <article class="info-pane output-sample">
        <h4>Output</h4>
        <pre class="sample-output">${escapeText(lesson.planOutput)}</pre>
        <p>${escapeText(lesson.planNote)}</p>
      </article>
    </div>
    <h3>Order counts in math, too.</h3>
    <div class="two-cards">
      ${lesson.order.map((item) => `
        <article class="info-pane">
          ${codeBlock([item.code])}
          <p>Output: ${escapeText(item.output)}. ${escapeText(item.note)}</p>
        </article>
      `).join("")}
    </div>
    <p class="remember">${escapeText(lesson.orderNote)}</p>
  `;
}

function loopsLesson(lesson) {
  return `
    ${intro(lesson)}
    <h3>Three commands, or one loop</h3>
    <div class="two-cards">
      <article class="info-pane">
        <h4>Write it three times</h4>
        ${codeBlock(lesson.repeated)}
      </article>
      <article class="info-pane">
        <h4>Repeat it with a loop</h4>
        ${codeBlock(lesson.loop)}
      </article>
    </div>
    <p class="center-note">${escapeText(lesson.sameEffect)}</p>
    <h3>Read the loop</h3>
    <div class="part-grid loop-parts">
      ${lesson.parts.map((part, partIndex) => `
        <article class="syntax-part part-${partIndex % 4}">
          <p class="syntax-token">${escapeText(part.token)}</p>
          <p>${escapeText(part.text)}</p>
        </article>
      `).join("")}
    </div>
    <p class="center-note">${escapeText(lesson.unused)}</p>
    <h3>Indentation matters</h3>
    <div class="example-row">
      ${codeBlock(lesson.outside)}
      <p>${escapeText(lesson.outsideNote)}</p>
    </div>
    <p class="remember">${escapeText(lesson.timeNote)}</p>
  `;
}

function intro(lesson) {
  return `
    <div class="intro-row">
      <div class="intro-bot" aria-hidden="true">${robotSvg(COLORS.blue, true)}</div>
      <div>${lesson.intro.map((line) => `<p>${escapeText(line)}</p>`).join("")}</div>
    </div>
  `;
}

function codeBlock(lines, numbered = false) {
  const rows = lines.map((line, lineIndex) => `
    <div class="code-line">
      ${numbered ? `<span class="code-gutter">${lineIndex + 1}</span>` : ""}
      <code>${highlightPython(line)}</code>
    </div>
  `).join("");
  return `<div class="code-block">${rows}</div>`;
}

function robotSvg(color, spark = false) {
  return `<svg class="lesson-bot" viewBox="0 0 80 96" aria-hidden="true">
    ${spark ? '<path d="M62 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6c445"/>' : ""}
    <line x1="40" y1="16" x2="40" y2="6" stroke="#243044" stroke-width="3" stroke-linecap="round"></line>
    <circle cx="40" cy="5" r="3.5" fill="#243044"></circle>
    <rect x="13" y="16" width="54" height="38" rx="16" fill="${color}" stroke="#243044" stroke-width="2.5"></rect>
    <rect x="20" y="23" width="40" height="25" rx="12" fill="#f7fbff"></rect>
    <ellipse cx="32" cy="35" rx="4" ry="4.4" fill="#243044"></ellipse>
    <ellipse cx="48" cy="35" rx="4" ry="4.4" fill="#243044"></ellipse>
    <path d="M33 43q7 6 14 0" fill="none" stroke="#243044" stroke-width="2" stroke-linecap="round"></path>
    <rect x="22" y="54" width="36" height="20" rx="10" fill="${color}" stroke="#243044" stroke-width="2.5"></rect>
    <rect x="8" y="58" width="12" height="8" rx="4" fill="${color}" stroke="#243044" stroke-width="2"></rect>
    <rect x="60" y="58" width="12" height="8" rx="4" fill="${color}" stroke="#243044" stroke-width="2"></rect>
  </svg>`;
}

function loadIndex() {
  const saved = sessionStorage.getItem(LESSON_KEY);
  const found = LESSONS.findIndex((lesson) => lesson.id === saved);
  return found >= 0 ? found : 0;
}

function loadScrolls() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || "{}");
    return saved && typeof saved === "object" ? saved : {};
  } catch {
    return {};
  }
}

function saveScrolls(scrolls) {
  sessionStorage.setItem(SCROLL_KEY, JSON.stringify(scrolls));
}

function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
