# Asset credits, third-party software, and trademarks

This file is **not** a license for original game code. Original code in this repository is under the [MIT License](LICENSE), copyright Ramish Sediqi.

## Runtime loaded from the network

The browser worker [`js/pyodide-worker.mjs`](js/pyodide-worker.mjs) loads **Pyodide** `v314.0.8` (Python 3.14) from jsDelivr:

- `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs`
- index URL `https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`

Pyodide is not vendored in this repository. Its own license (Mozilla Public License 2.0) and notices apply to Pyodide. See [https://github.com/pyodide/pyodide](https://github.com/pyodide/pyodide). Python itself is licensed under the [PSF License](https://docs.python.org/3/license.html).

jsDelivr is a third-party CDN. This project does not host or claim that service.

## Standard library and test runners

- `server.py` uses Python’s `http.server` (PSF License).
- JavaScript tests use Node’s built-in `node:test` and `node:assert/strict`.
- Python tests use `unittest`.

## Trademarks

- **Python** and the Python logo are trademarks of the Python Software Foundation. This project uses the word “Python” to describe a game that runs Python in the browser. It does **not** include the official Python logo and is not affiliated with or endorsed by the PSF.
- Other product names (Node.js, jsDelivr, GitHub, and so on) belong to their owners and are used only for identification.

## Asset credits

This repository contains no image, font, audio, or map files. Every visual asset is written directly as SVG markup or CSS in the files below.

| Asset | Location | Source | License |
| ----- | -------- | ------ | ------- |
| Robots, coins, walls, arena grid, flags | [`js/main.js`](js/main.js), [`css/styles.css`](css/styles.css) | Original to this project | MIT ([LICENSE](LICENSE)) |
| Header mark, UI icons | [`index.html`](index.html), [`js/lessons.js`](js/lessons.js) | Original to this project | MIT ([LICENSE](LICENSE)) |
| Lesson text and sample programs | [`js/lesson-data.js`](js/lesson-data.js), [`programs/starters.json`](programs/starters.json) | Original to this project | MIT ([LICENSE](LICENSE)) |
| Fonts | Not included | Your operating system's installed fonts | Not redistributed |

## Original graphics

Robots, coins, walls, the arena, UI icons, and the header mark in [`index.html`](index.html) are original SVG/CSS in this repository. They are licensed with the original code under the [MIT License](LICENSE). System fonts (for example Arial Rounded MT Bold, Avenir Next, SF Mono, and generic sans-serif/monospace fallbacks) are not redistributed as files.
