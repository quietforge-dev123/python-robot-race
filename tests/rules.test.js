import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  COINS,
  COLS,
  COMMANDS,
  FINISH_COL,
  RACE_MS,
  ROBOT_ORDER,
  ROWS,
  SIMULTANEOUS_COIN_RULE,
  STARTS,
  STEP_MS,
  WALLS,
  canReachFinish,
  cellKey,
  createRace,
  raceStandings,
  simulateRace,
  stepRace,
  withRobot,
} from "../js/rules.js";

const queues = JSON.parse(
  readFileSync(new URL("./starter-queues.json", import.meta.url), "utf8"),
);
const starters = JSON.parse(
  readFileSync(new URL("../programs/starters.json", import.meta.url), "utf8"),
);

function repeat(action, count) {
  return Array.from({ length: count }, () => action);
}

test("exposes exactly the four player commands", () => {
  assert.deepEqual(
    COMMANDS.map((command) => command.code),
    [
      "robot.move_forward()",
      "robot.move_up()",
      "robot.move_down()",
      "robot.collect.coin()",
    ],
  );
  assert.match(SIMULTANEOUS_COIN_RULE, /Blue, then Purple, then Orange, then Green/);
});

test("map keeps a right-up-down route from every start", () => {
  assert.equal(ROBOT_ORDER.length, 4);
  const wallSet = new Set(WALLS.map(([x, y]) => cellKey(x, y)));
  const seen = new Set();
  for (const id of ROBOT_ORDER) {
    const start = STARTS[id];
    assert.equal(canReachFinish(start.x, start.y), true, id);
    assert.equal(wallSet.has(cellKey(start.x, start.y)), false);
    seen.add(cellKey(start.x, start.y));
  }
  assert.equal(seen.size, 4);
  for (const [x, y] of COINS) {
    assert.ok(x > 0 && x < FINISH_COL && y >= 0 && y < ROWS);
    assert.equal(wallSet.has(cellKey(x, y)), false);
  }
  for (const [x, y] of WALLS) {
    assert.ok(x > 0 && x < FINISH_COL && y >= 0 && y < ROWS);
  }
});

test("movement, walls, and boundaries consume an action", () => {
  let state = createRace({ blue: ["forward", "up", "down"] });
  state = stepRace(state, STEP_MS).state;
  assert.deepEqual([state.robots.blue.x, state.robots.blue.y], [1, 1]);
  state = stepRace(state, STEP_MS * 2).state;
  assert.deepEqual([state.robots.blue.x, state.robots.blue.y], [1, 0]);
  state = stepRace(state, STEP_MS * 3).state;
  assert.deepEqual([state.robots.blue.x, state.robots.blue.y], [1, 1]);

  state = withRobot(createRace(), "purple", {
    x: 2,
    y: 2,
    queue: ["forward"],
    cursor: 0,
    exhausted: false,
  });
  const blocked = stepRace(state, STEP_MS);
  assert.equal(blocked.state.robots.purple.x, 2);
  assert.equal(blocked.state.robots.purple.cursor, 1);
  assert.equal(blocked.events[0].type, "blocked");

  state = withRobot(createRace(), "blue", {
    x: 0,
    y: 0,
    queue: ["up"],
    cursor: 0,
  });
  state = stepRace(state, STEP_MS).state;
  assert.deepEqual([state.robots.blue.x, state.robots.blue.y], [0, 0]);

  state = withRobot(createRace(), "green", {
    x: 4,
    y: ROWS - 1,
    queue: ["down"],
    cursor: 0,
  });
  state = stepRace(state, STEP_MS).state;
  assert.equal(state.robots.green.y, ROWS - 1);

  state = withRobot(createRace(), "orange", {
    x: FINISH_COL,
    y: 3,
    queue: ["forward"],
    cursor: 0,
    finished: false,
  });
  state = stepRace(state, STEP_MS).state;
  assert.equal(state.robots.orange.x, FINISH_COL);
  assert.equal(state.robots.orange.finished, false);
});

test("coins are collected only by the collect command", () => {
  let state = createRace({ blue: ["forward", "collect"] });
  state = stepRace(state, STEP_MS).state;
  assert.equal(state.robots.blue.coins, 0);
  assert.equal(state.coins.has(cellKey(1, 1)), true);
  const collected = stepRace(state, STEP_MS * 2);
  assert.equal(collected.state.robots.blue.coins, 1);
  assert.equal(collected.state.coins.has(cellKey(1, 1)), false);
  assert.equal(collected.events.some((event) => event.type === "collect"), true);

  state = withRobot(createRace(), "green", {
    x: 4,
    y: 4,
    queue: ["collect"],
    cursor: 0,
  });
  const miss = stepRace(state, STEP_MS);
  assert.equal(miss.state.robots.green.coins, 0);
  assert.equal(miss.state.robots.green.cursor, 1);
  assert.equal(miss.events[0].type, "miss");
});

test("a shared coin is awarded once, in robot order", () => {
  const pairs = [
    ["blue", "purple"],
    ["purple", "orange"],
    ["orange", "green"],
  ];
  for (const [winner, loser] of pairs) {
    let state = withRobot(createRace(), winner, {
      x: 1,
      y: 1,
      queue: ["collect"],
      cursor: 0,
    });
    state = withRobot(state, loser, {
      x: 1,
      y: 1,
      queue: ["collect"],
      cursor: 0,
    });
    state = stepRace(state, STEP_MS).state;
    assert.equal(state.robots[winner].coins, 1, winner);
    assert.equal(state.robots[loser].coins, 0, loser);
    assert.equal(state.coins.has(cellKey(1, 1)), false);
    state = stepRace(state, STEP_MS * 2).state;
    assert.equal(state.robots[winner].coins, 1);
    assert.equal(state.robots[loser].coins, 0);
  }
});

test("robots can share a tile and do not collect by moving onto a coin", () => {
  let state = withRobot(createRace(), "blue", {
    x: 1,
    y: 6,
    queue: ["forward"],
    cursor: 0,
  });
  state = withRobot(state, "green", {
    x: 1,
    y: 6,
    queue: ["forward"],
    cursor: 0,
  });
  state = stepRace(state, STEP_MS).state;
  assert.deepEqual([state.robots.blue.x, state.robots.green.x], [2, 2]);
  assert.equal(state.robots.blue.coins, 0);
  assert.equal(state.coins.has(cellKey(2, 6)), true);
});

test("crossing the finish stops that robot and records the time", () => {
  let state = withRobot(createRace(), "blue", {
    x: FINISH_COL - 1,
    y: 0,
    queue: ["forward", "collect", "up"],
    cursor: 0,
    finished: false,
  });
  state = stepRace(state, 1200).state;
  assert.equal(state.robots.blue.finished, true);
  assert.equal(state.robots.blue.finishTime, 1200);
  assert.equal(state.robots.blue.x, FINISH_COL);
  assert.equal(state.robots.blue.cursor, 1);
  state = stepRace(state, 1600).state;
  assert.equal(state.robots.blue.cursor, 1);
  assert.equal(state.robots.blue.coins, 0);
});

test("an exhausted program leaves the robot in place", () => {
  let state = createRace({ blue: ["forward"] });
  state = stepRace(state, STEP_MS).state;
  const parked = { x: state.robots.blue.x, y: state.robots.blue.y };
  state = stepRace(state, STEP_MS * 2).state;
  assert.deepEqual(
    { x: state.robots.blue.x, y: state.robots.blue.y },
    parked,
  );
  assert.equal(state.robots.blue.exhausted, true);
  assert.equal(state.robots.blue.finished, false);
});

test("the deadline stops the race before another action", () => {
  const state = simulateRace(
    { orange: repeat("down", 500) },
    { raceMs: 2000, stepMs: 400 },
  );
  assert.equal(state.robots.orange.cursor, 4);
  assert.equal(state.robots.orange.finished, false);
  assert.equal(state.robots.orange.y, STARTS.orange.y + 4);
});

test("ranking uses coins, then time, then a shared rank", () => {
  let state = createRace();
  state = withRobot(state, "blue", {
    finished: true,
    coins: 2,
    finishTime: 2000,
  });
  state = withRobot(state, "purple", {
    finished: true,
    coins: 2,
    finishTime: 2000,
  });
  state = withRobot(state, "orange", {
    finished: true,
    coins: 2,
    finishTime: 3200,
  });
  state = withRobot(state, "green", {
    finished: false,
    coins: 9,
    finishTime: null,
  });
  const standings = raceStandings(state);
  assert.deepEqual(
    standings.finishers.map((robot) => [robot.id, robot.rank]),
    [
      ["blue", 1],
      ["purple", 1],
      ["orange", 3],
    ],
  );
  assert.deepEqual(
    standings.dnf.map((robot) => robot.id),
    ["green"],
  );

  state = withRobot(createRace(), "blue", {
    finished: true,
    coins: 1,
    finishTime: 5000,
  });
  state = withRobot(state, "purple", {
    finished: true,
    coins: 1,
    finishTime: 1200,
  });
  const faster = raceStandings(state);
  assert.equal(faster.finishers[0].id, "purple");
  assert.equal(faster.finishers[0].rank, 1);
  assert.equal(faster.finishers[1].id, "blue");
  assert.equal(faster.finishers[1].rank, 2);
});

test("starter queues finish, and coins beat a faster empty-handed robot", () => {
  const original = queues.blue.slice();
  const state = simulateRace(queues);
  assert.deepEqual(queues.blue, original);
  assert.equal(state.robots.blue.coins, 1);
  assert.equal(state.robots.green.coins, 1);
  assert.equal(state.robots.orange.coins, 1);
  assert.equal(state.robots.purple.coins, 0);
  for (const id of ROBOT_ORDER) {
    assert.equal(state.robots[id].finished, true, id);
    assert.equal(state.robots[id].x, FINISH_COL);
    assert.equal(state.robots[id].finishTime, queues[id].length * STEP_MS);
    assert.ok(state.robots[id].finishTime < RACE_MS);
  }
  assert.equal(state.coins.has(cellKey(1, 1)), false);
  assert.equal(state.coins.has(cellKey(3, 7)), false);
  assert.equal(state.coins.has(cellKey(2, 6)), false);
  assert.equal(state.coins.has(cellKey(5, 6)), true);
  const standings = raceStandings(state);
  assert.deepEqual(
    standings.finishers.map((robot) => [robot.id, robot.rank]),
    [
      ["blue", 1],
      ["green", 2],
      ["orange", 3],
      ["purple", 4],
    ],
  );
  assert.equal(standings.dnf.length, 0);
});

test("starter programs mention only the real commands", () => {
  const sources = Object.values(starters).map((lines) => lines.join("\n"));
  assert.equal(sources.length, 4);
  assert.ok(sources.some((source) => source.includes("robot.collect.coin()")));
  for (const source of sources) {
    assert.match(source, /robot\.move_forward\(\)/);
    assert.equal(source.includes("turn_right"), false);
    assert.equal(source.includes("collect_coin"), false);
    assert.equal(source.includes("move_left"), false);
    assert.equal(source.includes("move_backward"), false);
  }
});

test("full-length race executes 149 actions and then stops", () => {
  const state = simulateRace({ blue: repeat("down", 400) });
  assert.equal(state.robots.blue.cursor, 149);
  assert.equal(state.robots.blue.finished, false);
  assert.equal(state.robots.blue.y, ROWS - 1);
  assert.equal(COLS, 16);
});
