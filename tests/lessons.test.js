import assert from "node:assert/strict";
import test from "node:test";
import { LESSONS, highlightPython } from "../js/lesson-data.js";

test("lessons 1 through 10 are listed and lesson 10 is last", () => {
  assert.deepEqual(
    LESSONS.map((lesson) => lesson.title),
    [
      "Your first command",
      "Meet your robot",
      "The four actions",
      "Order matters",
      "Comments",
      "Variables",
      "Types of values",
      "Seeing values with print()",
      "Working with numbers",
      "Repeating with for loops",
    ],
  );
  assert.equal(LESSONS.at(-1).number, 10);
});

test("lesson examples keep the real robot commands", () => {
  const text = JSON.stringify(LESSONS);
  assert.match(text, /robot\.move_forward\(\)/);
  assert.match(text, /robot\.move_up\(\)/);
  assert.match(text, /robot\.move_down\(\)/);
  assert.match(text, /robot\.collect\.coin\(\)/);
  assert.equal(text.includes("collect_coin"), false);
  assert.equal(text.includes("turn_right"), false);
  assert.equal(text.includes("robot.position"), false);
});

test("order matters shows both orders from the same kind of start", () => {
  const lesson = LESSONS[3];
  assert.equal(lesson.examples[0].code[0], "robot.move_forward()");
  assert.equal(lesson.examples[0].code[1], "robot.collect.coin()");
  assert.equal(lesson.examples[0].result, "1 coin");
  assert.equal(lesson.examples[1].code[0], "robot.collect.coin()");
  assert.equal(lesson.examples[1].code[1], "robot.move_forward()");
  assert.equal(lesson.examples[1].result, "0 coins");
  assert.match(lesson.setup, /one square to its right/);
});

test("syntax highlighting keeps the nested collect command", () => {
  const html = highlightPython("robot.collect.coin()");
  assert.match(html, /tok-name">robot</);
  assert.match(html, /tok-action">collect</);
  assert.match(html, /tok-action">coin</);
  assert.match(html, /tok-call">\(\)<\/span>$/);
});

test("comments are highlighted and a hash inside quotes stays text", () => {
  const comment = highlightPython("robot.move_up()  # Move up");
  assert.match(comment, /tok-comment"># Move up</);
  const quoted = highlightPython('print("Move #1")');
  assert.match(quoted, /tok-string">"Move #1"</);
  assert.equal(quoted.includes("tok-comment"), false);
});
