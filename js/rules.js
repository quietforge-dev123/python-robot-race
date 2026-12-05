/**
 * Python Robot Race rules.
 *
 * Rows count downward: move_up decreases y, move_down increases y.
 * Column 0 is the start lane. Column FINISH_COL is the checkered finish.
 * A robot finishes only by moving onto that column. Coins are not collected
 * by walking over them.
 *
 * On each step every robot performs at most one command. Moves resolve
 * first, then collect commands. If several robots collect the same coin on
 * that step, it is awarded in ROBOT_ORDER: Blue, Purple, Orange, Green.
 * The others get nothing for that coin. A failed move or collect still
 * consumes the action.
 *
 * Finishers are ranked by coins (more is better), then earlier finish time.
 * Equal coins and equal finish time share a rank, and the next rank skips
 * ahead. Robots still on the track when time runs out are not ranked.
 */

export const COLS = 16;
export const ROWS = 8;
export const FINISH_COL = COLS - 1;
export const STEP_MS = 400;
export const RACE_MS = 60_000;

export const ROBOT_ORDER = ["blue", "purple", "orange", "green"];

export const ROBOT_NAMES = {
  blue: "Blue",
  purple: "Purple",
  orange: "Orange",
  green: "Green",
};

export const STARTS = {
  blue: { x: 0, y: 1 },
  purple: { x: 0, y: 2 },
  orange: { x: 0, y: 3 },
  green: { x: 0, y: 4 },
};

export const WALLS = [
  [6, 0],
  [7, 0],
  [3, 2],
  [3, 3],
  [3, 4],
  [6, 5],
  [7, 5],
  [11, 1],
  [12, 1],
  [12, 3],
  [12, 4],
];

export const COINS = [
  [2, 0],
  [9, 0],
  [13, 0],
  [1, 1],
  [5, 1],
  [8, 1],
  [14, 1],
  [4, 2],
  [9, 2],
  [13, 2],
  [6, 3],
  [14, 3],
  [8, 4],
  [13, 4],
  [1, 5],
  [9, 5],
  [13, 5],
  [2, 6],
  [5, 6],
  [10, 6],
  [14, 6],
  [3, 7],
  [7, 7],
];

export const COMMANDS = [
  { code: "robot.move_forward()", hint: "one tile right" },
  { code: "robot.move_up()", hint: "one tile up" },
  { code: "robot.move_down()", hint: "one tile down" },
  { code: "robot.collect.coin()", hint: "coin on this tile" },
];

export const SIMULTANEOUS_COIN_RULE =
  "If several robots collect the same coin on one step, it goes to Blue, then Purple, then Orange, then Green.";

const DELTAS = {
  forward: [1, 0],
  up: [0, -1],
  down: [0, 1],
};

const WALL_SET = new Set(WALLS.map(([x, y]) => cellKey(x, y)));

export function cellKey(x, y) {
  return `${x},${y}`;
}

export function createRace(queues = {}) {
  const robots = {};
  for (const id of ROBOT_ORDER) {
    const start = STARTS[id];
    const queue = Array.isArray(queues[id]) ? queues[id].slice() : [];
    robots[id] = {
      id,
      name: ROBOT_NAMES[id],
      x: start.x,
      y: start.y,
      coins: 0,
      queue,
      cursor: 0,
      finished: false,
      finishTime: null,
      exhausted: queue.length === 0,
    };
  }
  return {
    coins: new Set(COINS.map(([x, y]) => cellKey(x, y))),
    robots,
    elapsed: 0,
  };
}

export function withRobot(state, id, fields) {
  const next = cloneRace(state);
  const robot = next.robots[id];
  Object.assign(robot, fields);
  if (fields.queue) robot.queue = fields.queue.slice();
  return next;
}

export function stepRace(state, elapsedMs) {
  const next = cloneRace(state);
  const events = [];
  const collectors = [];

  for (const id of ROBOT_ORDER) {
    const robot = next.robots[id];
    if (robot.finished) continue;
    if (robot.cursor >= robot.queue.length) {
      robot.exhausted = true;
      continue;
    }
    const action = robot.queue[robot.cursor];
    robot.cursor += 1;
    if (action === "collect") {
      collectors.push(id);
      continue;
    }
    const moved = applyMove(robot, action);
    if (!moved) {
      events.push({ id, type: "blocked", action });
      continue;
    }
    events.push({ id, type: "move", action, x: robot.x, y: robot.y });
    if (robot.x === FINISH_COL) {
      robot.finished = true;
      robot.finishTime = elapsedMs;
      events.push({ id, type: "finish", x: robot.x, y: robot.y });
    }
  }

  for (const id of collectors) {
    const robot = next.robots[id];
    const gained = takeCoin(next, robot);
    events.push({ id, type: gained ? "collect" : "miss", x: robot.x, y: robot.y });
  }

  next.elapsed = elapsedMs;
  return { state: next, events };
}

export function simulateRace(queues, options = {}) {
  const stepMs = options.stepMs ?? STEP_MS;
  const raceMs = options.raceMs ?? RACE_MS;
  let state = createRace(queues);
  let elapsed = 0;
  while (elapsed + stepMs < raceMs) {
    if (ROBOT_ORDER.every((id) => state.robots[id].finished)) break;
    elapsed += stepMs;
    state = stepRace(state, elapsed).state;
  }
  return state;
}

export function raceStandings(state) {
  const finishers = ROBOT_ORDER.map((id) => ({ ...state.robots[id] })).filter(
    (robot) => robot.finished,
  );
  finishers.sort(
    (a, b) =>
      b.coins - a.coins ||
      a.finishTime - b.finishTime ||
      ROBOT_ORDER.indexOf(a.id) - ROBOT_ORDER.indexOf(b.id),
  );
  for (let index = 0; index < finishers.length; index += 1) {
    const robot = finishers[index];
    const previous = finishers[index - 1];
    if (
      previous &&
      previous.coins === robot.coins &&
      previous.finishTime === robot.finishTime
    ) {
      robot.rank = previous.rank;
    } else {
      robot.rank = index + 1;
    }
  }
  const dnf = ROBOT_ORDER.map((id) => ({ ...state.robots[id] })).filter(
    (robot) => !robot.finished,
  );
  return { finishers, dnf };
}

export function canReachFinish(startX, startY) {
  const seen = new Set();
  const queue = [[startX, startY]];
  while (queue.length) {
    const [x, y] = queue.shift();
    const key = cellKey(x, y);
    if (seen.has(key)) continue;
    seen.add(key);
    if (x === FINISH_COL) return true;
    for (const [dx, dy] of [
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(nx, ny) || WALL_SET.has(cellKey(nx, ny))) continue;
      queue.push([nx, ny]);
    }
  }
  return false;
}

function applyMove(robot, action) {
  const delta = DELTAS[action];
  if (!delta) return false;
  const nx = robot.x + delta[0];
  const ny = robot.y + delta[1];
  if (!inBounds(nx, ny) || WALL_SET.has(cellKey(nx, ny))) return false;
  robot.x = nx;
  robot.y = ny;
  return true;
}

function takeCoin(state, robot) {
  const key = cellKey(robot.x, robot.y);
  if (!state.coins.has(key)) return false;
  state.coins.delete(key);
  robot.coins += 1;
  return true;
}

function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}

function cloneRace(state) {
  const robots = {};
  for (const id of ROBOT_ORDER) {
    const robot = state.robots[id];
    robots[id] = { ...robot, queue: robot.queue.slice() };
  }
  return {
    coins: new Set(state.coins),
    robots,
    elapsed: state.elapsed,
  };
}
