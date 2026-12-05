"""Robot program harness for Python Robot Race.

Players may use ordinary Python. The only robot commands are:

- robot.move_forward()
- robot.move_up()
- robot.move_down()
- robot.collect.coin()

Each call appends one action. The race plays that queue back one step at a time.
"""

import json
import linecache
import sys
import traceback

MAX_ACTIONS = 250
MAX_OUTPUT_CHARS = 4000


def execute(source, filename):
    """Run one player's program and return a JSON string.

    The result is ``{"ok": bool, "error": str, "actions": list[str], "output": str}``.
    ``error`` is ``"TIMEOUT"`` when a keyboard interrupt stops the program.
    Printing, comments, and ordinary assignments do not create robot actions.
    """

    class Collector:
        def __init__(self, owner):
            self._owner = owner

        def coin(self):
            self._owner._push("collect")

    class Robot:
        def __init__(self):
            self.actions = []
            self.collect = Collector(self)

        def move_forward(self):
            self._push("forward")

        def move_up(self):
            self._push("up")

        def move_down(self):
            self._push("down")

        def _push(self, action):
            if len(self.actions) >= MAX_ACTIONS:
                raise RuntimeError(
                    f"Action limit of {MAX_ACTIONS} exceeded. "
                    f"Each program can queue at most {MAX_ACTIONS} commands."
                )
            self.actions.append(action)

    robot = Robot()
    namespace = {
        "robot": robot,
        "__name__": "__main__",
        "__builtins__": __builtins__,
    }
    captured = _LimitedStdout()
    previous_stdout = sys.stdout
    linecache.cache[filename] = (
        len(source),
        None,
        source.splitlines(keepends=True),
        filename,
    )
    sys.stdout = captured
    try:
        try:
            code = compile(source, filename, "exec")
            exec(code, namespace)
        except KeyboardInterrupt:
            return _result(False, "TIMEOUT", [], captured.text)
        except SyntaxError as error:
            message = (
                f'  File "{error.filename}", line {error.lineno}\n'
                f"    {(error.text or '').rstrip()}\n"
                f"{type(error).__name__}: {error.msg}"
            )
            return _result(False, message, [], captured.text)
        except Exception as error:
            frames = [
                frame
                for frame in traceback.extract_tb(error.__traceback__)
                if frame.filename == filename
            ]
            if frames:
                frame = frames[-1]
                message = (
                    f'  File "{frame.filename}", line {frame.lineno}\n'
                    f"    {(frame.line or '').rstrip()}\n"
                    f"{type(error).__name__}: {error}"
                )
            else:
                message = f"{type(error).__name__}: {error}"
            return _result(False, message, [], captured.text)
        return _result(True, "", robot.actions, captured.text)
    finally:
        sys.stdout = previous_stdout
        linecache.cache.pop(filename, None)


class _LimitedStdout:
    def __init__(self):
        self._parts = []
        self._size = 0

    def write(self, text):
        text = "" if text is None else str(text)
        if not text:
            return 0
        room = MAX_OUTPUT_CHARS - self._size
        if room <= 0 or len(text) > room:
            if room > 0:
                self._parts.append(text[:room])
                self._size += room
            raise RuntimeError(
                f"Output limit of {MAX_OUTPUT_CHARS} characters exceeded. "
                "Print less text."
            )
        self._parts.append(text)
        self._size += len(text)
        return len(text)

    def flush(self):
        return None

    @property
    def text(self):
        return "".join(self._parts)


def _result(ok, error, actions, output):
    return json.dumps(
        {"ok": ok, "error": error, "actions": actions, "output": output}
    )
