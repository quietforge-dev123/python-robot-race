# Contributing

Thanks for taking an interest in Python Robot Race. This repository is a small portfolio project. Clear, focused changes are easier to review than large rewrites.

## Development setup

You need:

- Python 3 (the helper server uses only the standard library; tests were run with Python 3.14)
- Node.js (needed only to run the JavaScript tests; tests were run with Node 24)

From the repository root:

```bash
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
python3 server.py
```

Then open [http://127.0.0.1:8765](http://127.0.0.1:8765). You can also run `npm start`, which calls the same `python3 server.py` command.

The first load downloads [Pyodide](https://pyodide.org/) from jsDelivr so the browser can run real Python.

## Tests

```bash
npm test
```

That runs:

- `node --test tests/rules.test.js tests/lessons.test.js`
- `python3 tests/test_harness.py`

Run a single suite if you prefer:

```bash
node --test tests/rules.test.js
node --test tests/lessons.test.js
python3 tests/test_harness.py
```

## Project boundaries

- Robot commands stay `robot.move_forward()`, `robot.move_up()`, `robot.move_down()`, and `robot.collect.coin()`.
- Race rules live in [`js/rules.js`](js/rules.js). The Python harness in [`python/harness.py`](python/harness.py) only records actions; it does not simulate the track.
- Lessons live in [`js/lesson-data.js`](js/lesson-data.js).
- Do not add API keys, tracking, or network calls other than the existing Pyodide CDN load unless a change clearly needs them.

## Pull requests

1. Keep the original project goals: beginners write short Python programs for four robots on one track.
2. Include tests when you change rules, the harness, or lesson data.
3. Describe what you changed and how you verified it (`npm test` and, if you could, a local race).
4. Do not commit virtual environments, caches, or `.env` files.

By contributing, you agree that your original contributions are licensed under the same [MIT License](LICENSE) as the rest of the original code in this repository.
