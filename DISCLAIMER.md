# Disclaimer

**Experimental software — use at your own risk.**

This game is experimental software provided as-is, without warranties, subject to the accompanying [license](LICENSE) and applicable law. Users are responsible for deciding whether and where to run it and for maintaining appropriate backups. To the maximum extent permitted by applicable law, the authors and contributors disclaim liability as provided in the accompanying license. Nothing in this notice excludes rights or liabilities that applicable law does not allow to be excluded.

## What the game actually does on your machine

- **Browser storage.** Robot programs are saved in the browser's `localStorage` (key `python-robot-race-programs`). The current view, lesson, and lesson scroll position use `sessionStorage`. These values stay in that browser profile and can be lost if you clear site data. Copy any program you want to keep.
- **Local helper server.** [`server.py`](server.py) binds to `127.0.0.1:8765` and serves the files in the repository folder (including directory listings) to your own browser. It is meant for local play and development. Do not change it to listen on other interfaces or expose it to untrusted networks.
- **Network download.** The in-browser Python runtime, [Pyodide](https://pyodide.org/), is downloaded from the public jsDelivr CDN on first load (and whenever the browser cache misses). Decide whether that is acceptable in your environment.
- **Running Python you write.** Programs you type run inside Pyodide in a Web Worker in your browser, not with your system Python. Only run code you understand, especially code pasted from someone else.

The game does not use an AI model, collect analytics, or send your programs anywhere.

This document is not legal advice and does not guarantee legal protection.
