// Pyodide 314.0.8 (Python 3.14). Module workers are required:
// https://pyodide.org/en/stable/usage/webworker.html
// indexURL must be passed explicitly inside a worker.

import { loadPyodide } from "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs";

const INDEX_URL = "https://cdn.jsdelivr.net/pyodide/v314.0.8/full/";

let pyodide = null;
let ready = false;

self.onmessage = async (event) => {
  const message = event.data;
  if (message.type === "init") {
    try {
      pyodide = await loadPyodide({ indexURL: INDEX_URL });
      if (message.interruptBuffer) {
        pyodide.setInterruptBuffer(message.interruptBuffer);
      }
      const response = await fetch(new URL("../python/harness.py", import.meta.url));
      if (!response.ok) {
        throw new Error(`Could not load the Python harness (${response.status}).`);
      }
      pyodide.runPython(await response.text());
      ready = true;
      self.postMessage({ type: "ready" });
    } catch (error) {
      self.postMessage({
        type: "init-error",
        error: error && error.message ? error.message : String(error),
      });
    }
    return;
  }

  if (message.type !== "run") return;
  if (!ready || !pyodide) {
    self.postMessage({
      type: "result",
      requestId: message.requestId,
      id: message.id,
      ok: false,
      actions: [],
      output: "",
      error: "Python is still loading.",
    });
    return;
  }

  try {
    pyodide.globals.set("user_source", message.source);
    pyodide.globals.set("user_filename", message.filename);
    const raw = pyodide.runPython("execute(user_source, user_filename)");
    const parsed = JSON.parse(raw);
    self.postMessage({
      type: "result",
      requestId: message.requestId,
      id: message.id,
      ok: parsed.ok,
      actions: parsed.actions,
      output: parsed.output || "",
      error: parsed.error,
    });
  } catch (error) {
    const text = error && error.message ? error.message : String(error);
    const timeout = text.includes("KeyboardInterrupt");
    self.postMessage({
      type: "result",
      requestId: message.requestId,
      id: message.id,
      ok: false,
      actions: [],
      output: "",
      error: timeout ? "TIMEOUT" : text,
    });
  }
};
