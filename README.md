# Python Robot Race

> **Experimental software — use at your own risk.** Provided as-is under the [MIT License](LICENSE). See [DISCLAIMER.md](DISCLAIMER.md).

A local browser game where you write **real Python** for four robots and race them across a mint-green track. Collect coins, dodge walls, and reach the checkered finish before the clock hits zero.

This is a portfolio project. It was built with assistance from the author’s own AI coding agent. The game does **not** call an AI model at runtime. Python in the page is executed by [Pyodide](https://pyodide.org/) in a Web Worker.

## Table of contents

- [Play in one minute](#play-in-one-minute)
- [Gameplay](#gameplay)
- [Features and limitations](#features-and-limitations)
- [Requirements](#requirements)
- [Install and run](#install-and-run)
- [How it works](#how-it-works)
- [Game loop](#game-loop)
- [Repository layout](#repository-layout)
- [Changing the game](#changing-the-game)
- [Tests](#tests)
- [Troubleshooting](#troubleshooting)
- [License and credits](#license-and-credits)
- [Contributing](#contributing)
- [Disclaimer](#disclaimer)

## Play in one minute

```bash
git clone https://github.com/rameshsadiqi8/python-robot-race.git
cd python-robot-race
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
python3 server.py
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765). The first load downloads Pyodide (Python 3.14) from jsDelivr. Wait until the header status says **Ready**, then click **Run race**.

There are no extra Python or npm packages to install for play. `npm start` is an alias for `python3 server.py`.

## Gameplay

### Objective

Program Blue, Purple, Orange, and Green so they reach the finish column with as many coins as possible in **60 seconds**.

### Track

- Grid is **16 columns × 8 rows** ([`js/rules.js`](js/rules.js)).
- Column `0` is the start lane. Column `15` is the finish. A robot finishes only by **moving onto** that column.
- Rows count downward: `move_up` decreases `y`, `move_down` increases `y`.
- Walking over a coin does **not** pick it up. You must call `robot.collect.coin()` on that square.
- Hitting a wall or leaving the grid **blocks** the move. The robot stays put. The failed command still uses that step.

Starting cells:

| Robot  | Start `(x, y)` |
| ------ | -------------- |
| Blue   | `(0, 1)`       |
| Purple | `(0, 2)`       |
| Orange | `(0, 3)`       |
| Green  | `(0, 4)`       |

### Commands

Write ordinary Python. Only these calls queue a robot action:

```python
robot.move_forward()   # one tile right
robot.move_up()        # one tile up
robot.move_down()      # one tile down
robot.collect.coin()   # coin on this tile, if any
```

Comments, assignments, `print()`, loops, and other Python do not move the robot by themselves. Each of the four calls appends one action. Programs are capped at **250** actions and **30,000** characters. `print()` is capped at **4,000** characters of captured output.

### Pace and time

- The race lasts **60,000 ms**.
- Every **400 ms**, each unfinished robot executes at most one queued command.
- Moves resolve first, then collects. If several robots collect the same coin on one step, it is awarded in order: **Blue, then Purple, then Orange, then Green**. The others get nothing for that coin.

### Scoring, win, and lose

Only robots that reach the finish **before time runs out** are ranked.

1. More coins rank higher.
2. Equal coins: earlier finish time ranks higher.
3. Equal coins and equal finish time share a rank; the next rank skips ahead (Olympic-style).
4. Robots still on the track when the timer ends are listed as not finished. They do not qualify.

There is no single “you win” screen beyond the results strip. Use **Reset** to stop a race, clear the board, and try again. **Reset** does not wipe your editor text.

### Controls

| Control | What it does |
| ------- | ------------ |
| Robot tabs | Edit that robot’s program |
| **Run race** | Compile all four programs in Python, then play the queues |
| **Reset** | Stop the current run and restore the empty track |
| **Race** / **Lessons** | Switch the two main views |
| Lesson list | Ten Python basics lessons with Try / Previous / Next |

Race programs are saved in `localStorage` under `python-robot-race-programs`. Lesson index and scroll use `sessionStorage`.

## Features and limitations

**Included**

- Real CPython in the browser via Pyodide 314.0.8 (Python 3.14)
- Four robots, four commands, walls, coins, 60-second clock
- Syntax and runtime errors shown with file name and line
- `print()` output per robot
- Ten lessons (commands, objects, order, comments, variables, types, print, numbers, `for` loops)
- Keyboard support for robot tabs and Race/Lessons tabs
- Cross-origin isolation headers so Pyodide can interrupt a stuck program when `SharedArrayBuffer` is available

**Limitations**

- There is no left move. Paths cannot go west.
- The shipped starter programs in [`programs/starters.json`](programs/starters.json) are used by tests. The live editor starts from a blank comment unless the browser already has saved code.
- Opening `index.html` as a file URL will not work: the worker, harness, and Pyodide need HTTP plus the isolation headers from `server.py`.
- The first visit needs network access to jsDelivr. Offline play after that depends on the browser cache.
- Not packaged as a native app, PyPI package, or hosted site.
- Layout is aimed at a desktop-width window.

## Requirements

Tested while preparing this repository:

| Tool | Version used |
| ---- | ------------ |
| macOS | Darwin (development machine) |
| CPython | 3.14.5 (server and harness tests) |
| Node.js | 24.17.0 (JavaScript tests only) |
| Browser | Chromium-based embedded browser (a full race, Reset, a syntax error, and the Lessons view were checked) |

The helper server uses only the Python standard library. The page’s Python is **Pyodide 314.0.8**, not your system interpreter. Other Python 3 versions that can run `http.server` should be able to serve the files; that was not separately certified here. Windows, Linux, Firefox, and Safari were not tested in this publication pass.

## Install and run

1. Install Python 3 if you do not already have `python3`.
2. Clone the repository and create a virtual environment (optional for play, recommended so your shell stays tidy):

```bash
cd python-robot-race
python3 -m venv .venv
source .venv/bin/activate
```

3. Start the local server from the repository root (so paths like `/css/styles.css` resolve):

```bash
python3 server.py
```

Equivalent:

```bash
npm start
```

4. Visit `http://127.0.0.1:8765`.
5. Wait for **Ready**, write programs, click **Run race**.

Stop the server with Ctrl+C.

## How it works

**Entry point.** [`index.html`](index.html) loads [`css/styles.css`](css/styles.css) and [`js/main.js`](js/main.js). [`server.py`](server.py) serves the tree on `127.0.0.1:8765` with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`.

**Python execution.** [`js/main.js`](js/main.js) boots a module worker from [`js/pyodide-worker.mjs`](js/pyodide-worker.mjs). The worker loads Pyodide, then `fetch`es [`python/harness.py`](python/harness.py) and runs `execute(source, filename)` for each robot. The harness exposes a `robot` object. Allowed methods push `"forward"`, `"up"`, `"down"`, or `"collect"` onto a list. `print()` is captured. Result JSON: `{ ok, error, actions, output }`.

**Game loop.** After all four programs succeed, `beginRace` creates state with `createRace(queues)` and drives `requestAnimationFrame`. Every 400 ms it calls `stepRace` from [`js/rules.js`](js/rules.js) until 60 seconds elapse or every robot has finished.

**Input.** Clicks and a few arrow keys. There is no WASD control of robots. Programs are the input.

**State.** `phase` is `loading` → `ready` → `checking` → `racing` → `finished` (or `error`). Race positions, coins, and queues live in the object returned by `createRace`.

**Rendering.** SVG grid, DOM robots, coin SVGs, and CSS walls. Positions use weighted columns so the start lane is wider than a normal cell.

**Collisions.** `applyMove` rejects out-of-bounds cells and wall cells. Robots do not block each other. Coins are removed from a `Set` when collected.

**Scoring.** `raceStandings` sorts finishers by coins, then finish time.

**Lessons.** [`js/lessons.js`](js/lessons.js) mounts the Lessons tab from [`js/lesson-data.js`](js/lesson-data.js).

## Game loop

```mermaid
flowchart TD
  A[Load page] --> B[Boot Pyodide worker]
  B --> C[Ready]
  C --> D[Edit four programs]
  D --> E[Run race]
  E --> F[Worker: execute harness]
  F -->|any program fails| G[Show error]
  G --> D
  F -->|all ok| H[createRace with action queues]
  H --> I[requestAnimationFrame]
  I --> J{elapsed + 400ms?}
  J -->|yes| K[stepRace: moves then collects]
  K --> L[Render robots, coins, clock]
  L --> M{all finished or 60s?}
  M -->|no| I
  M -->|yes| N[Show standings]
  N --> O[Reset]
  O --> C
```

## Repository layout

```text
.
├── index.html              # Page shell, Race UI
├── server.py               # Local HTTP server
├── package.json            # npm start / npm test
├── css/styles.css
├── js/
│   ├── main.js             # Boot, editor, race animation
│   ├── rules.js            # Grid, coins, walls, step, standings
│   ├── pyodide-worker.mjs  # Pyodide + harness
│   ├── lessons.js          # Lessons tab
│   └── lesson-data.js      # Lesson 1–10 copy
├── python/harness.py       # Execute player Python
├── programs/starters.json  # Sample programs used by tests
└── tests/
```

Important files:

- [`index.html`](index.html)
- [`server.py`](server.py)
- [`js/main.js`](js/main.js)
- [`js/rules.js`](js/rules.js)
- [`js/pyodide-worker.mjs`](js/pyodide-worker.mjs)
- [`python/harness.py`](python/harness.py)
- [`js/lesson-data.js`](js/lesson-data.js)
- [`programs/starters.json`](programs/starters.json)

## Changing the game

| What | Where |
| ---- | ----- |
| Grid size, timer, step pace | `COLS`, `ROWS`, `RACE_MS`, `STEP_MS` in [`js/rules.js`](js/rules.js) |
| Walls and coins | `WALLS`, `COINS` |
| Start squares | `STARTS` |
| Allowed robot methods | [`python/harness.py`](python/harness.py) and the command list in [`index.html`](index.html) |
| Robot look | `robotMarkup` in [`js/main.js`](js/main.js) |
| Colors | `COLORS` in [`js/main.js`](js/main.js) |
| Lessons | [`js/lesson-data.js`](js/lesson-data.js) |
| Sample programs for tests | [`programs/starters.json`](programs/starters.json) |
| Theme | [`css/styles.css`](css/styles.css) |

After rule changes, run `npm test`. `canReachFinish` in `rules.js` is used in tests to keep start cells able to reach the finish.

## Tests

```bash
npm test
```

Requires `python3` and `node` on your `PATH`. No `npm install` is required; there are no package dependencies.

## Troubleshooting

| Symptom | What to try |
| ------- | ----------- |
| Status stays on **Loading…** or **Python failed** | Confirm the server is `server.py` (isolation headers), you used `http://127.0.0.1:8765`, and the machine can reach jsDelivr |
| **Run race** stays disabled | Wait for **Ready**. Reset if a previous run is stuck |
| Syntax error after Run | The header switches to **Fix code** and selects the failing robot. Fix that file and run again |
| Program hangs | Soft interrupt at 2.5s when isolation is on; hard worker restart at 6s |
| Code missing after refresh | Storage may be blocked. Check that the origin is `http://127.0.0.1:8765` |
| Port already in use | Stop the other process on 8765 or change `PORT` in [`server.py`](server.py) |

## License and credits

- Original game code and original SVG/CSS graphics: [MIT License](LICENSE), copyright Ramish Sediqi.
- Asset credits, the Pyodide runtime (MPL-2.0, loaded from a CDN, not included in this repository), and trademark notes: [THIRD_PARTY.md](THIRD_PARTY.md). The MIT License covers this repository's original code and graphics only. It does not cover Pyodide, CPython, or other third-party software.
- This project is not affiliated with the Python Software Foundation.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Disclaimer

This is experimental software, provided as-is. Read [DISCLAIMER.md](DISCLAIMER.md) and the [LICENSE](LICENSE). In the game, a short notice sits in the footer at the bottom of the page in both the Race and Lessons views. It links to the full disclaimer, which `server.py` serves at `http://127.0.0.1:8765/DISCLAIMER.md`.
