export const LESSONS = [
  {
    id: "first-command",
    number: 1,
    title: "Your first command",
    intro: [
      "A command tells your robot to do something.",
      "In Python, calling a function runs its instructions.",
      "This game gives you actions you can call on your robot.",
    ],
    example: ["robot.move_forward()"],
    exampleNote: "This moves your robot one square to the right, if the square is clear.",
    parts: [
      { token: "robot", role: "Your robot", text: "The object you control." },
      { token: ".", role: "Connect", text: "Access its action." },
      { token: "move_forward", role: "Action", text: "Move one square right." },
      { token: "()", role: "Call", text: "Run the action." },
    ],
    method: "A function attached to an object is called a method.",
    turn: [
      "Make your robot move two squares to the right.",
      "Write the commands yourself in the Race tab.",
    ],
  },
  {
    id: "meet-robot",
    number: 2,
    title: "Meet your robot",
    intro: [
      "In your code, robot is a name for the robot you control.",
      "It refers to a Python object.",
      "The game creates it for you, ready to receive commands.",
    ],
    information: "The game tracks each robot’s position and collected coins.",
    actions: "Your code tells it to move or collect a coin.",
    example: ["robot.move_forward()"],
    method: "An action on an object is called a method.",
    sameName: "Each player’s program has its own robot. Keep the name robot in your code.",
    programs: [
      { robot: "blue", title: "Blue’s program", code: "robot.move_forward()", note: "Controls the blue robot." },
      { robot: "purple", title: "Purple’s program", code: "robot.move_forward()", note: "Controls the purple robot." },
    ],
    turn: [
      "Open Purple’s tab in Race.",
      "Write a command to move that robot one square up.",
      "Which robot will your command control?",
    ],
  },
  {
    id: "four-actions",
    number: 3,
    title: "The four actions",
    intro: [
      "Your robot can move or collect a coin.",
      "Write one action per line. Include the parentheses ().",
    ],
    actions: [
      {
        title: "Move forward",
        code: "robot.move_forward()",
        lines: ["Move one square to the RIGHT.", "Forward always means right in this game."],
      },
      {
        title: "Move up",
        code: "robot.move_up()",
        lines: ["Move one square UP, to the row above."],
      },
      {
        title: "Move down",
        code: "robot.move_down()",
        lines: ["Move one square DOWN, to the row below."],
      },
      {
        title: "Collect a coin",
        code: "robot.collect.coin()",
        lines: ["Pick up a coin on your CURRENT square.", "Moving onto a coin does not collect it."],
      },
    ],
    remember: ["Walls and map edges block movement.", "No coin on your square? Collecting does nothing."],
    turn: [
      "Choose a coin on the race map.",
      "Plan your moves, then collect it.",
      "Which actions will you need, and in what order?",
    ],
  },
  {
    id: "order-matters",
    number: 4,
    title: "Order matters",
    intro: [
      "Python runs these commands from top to bottom.",
      "Changing their order can change the result.",
    ],
    setup: "Your robot starts on an empty square. A coin is one square to its right.",
    examples: [
      {
        title: "Move, then collect",
        code: ["robot.move_forward()", "robot.collect.coin()"],
        steps: ["Move onto the coin’s square.", "Pick up the coin."],
        result: "1 coin",
        coins: 1,
      },
      {
        title: "Collect, then move",
        code: ["robot.collect.coin()", "robot.move_forward()"],
        steps: ["Try to collect on an empty square.", "Move onto the coin’s square."],
        result: "0 coins",
        coins: 0,
        stillThere: "The coin is still there.",
      },
    ],
    reminder: "Standing on a coin does not collect it. You must call robot.collect.coin().",
    turn: [
      "Find a coin on your race map.",
      "Write the moves to reach it, then collect it.",
      "Before you run: What will each line do?",
    ],
  },
  {
    id: "comments",
    number: 5,
    title: "Comments",
    intro: [
      "A comment is a note for people reading your code.",
      "Start a comment with # outside a string. Python ignores the comment.",
      "Use comments to explain your plan.",
    ],
    example: [
      "# Move toward the finish",
      "robot.move_forward()",
      "",
      "robot.move_up()  # Move to the row above",
    ],
    exampleNotes: [
      "Lines 1 and 4: notes for you.",
      "Lines 2 and 4: actions for your robot.",
      "The robot tries to move right, then up.",
    ],
    forms: [
      {
        title: "On its own line",
        code: ["# Move right", "robot.move_forward()"],
        note: "The note is above the command.",
      },
      {
        title: "After a command",
        code: ["robot.move_up()  # Move up"],
        note: "The command runs. The comment is ignored.",
      },
    ],
    silenced: "# robot.move_forward()",
    silencedNote: "Adding # before a command stops that line from running. This line is now a comment.",
    turn: [
      "Add a comment explaining your next move.",
      "Run your code. Did the comment change what the robot did?",
    ],
  },
  {
    id: "variables",
    number: 6,
    title: "Variables",
    intro: [
      "A variable is a name that refers to a value.",
      "Use = to assign a value to a name.",
      "You can use that name later in your program.",
    ],
    assignment: "coin_goal = 3",
    parts: [
      { token: "coin_goal", role: "Name", text: "A name you choose." },
      { token: "=", role: "Assign", text: "Give the name a value." },
      { token: "3", role: "Value", text: "The number to remember." },
    ],
    meaning: "Here, coin_goal refers to the number 3.",
    change: ["coin_goal = 3", "coin_goal = 5"],
    changeNotes: [
      "After line 1: coin_goal is 3.",
      "After line 2: coin_goal is 5.",
      "The same name now refers to a new value.",
    ],
    names: "Choose clear names: coin_goal, steps, player_name. Use underscores instead of spaces.",
    notScore: "Setting coin_goal does not give you coins or move your robot. You still need to write the robot’s action commands.",
    turn: [
      "Choose how many coins you want to collect.",
      "Create a variable named coin_goal with that number.",
      "Change its value. What number does it refer to now?",
    ],
  },
  {
    id: "types",
    number: 7,
    title: "Types of values",
    intro: [
      "Values can be numbers, text, or true-or-false answers.",
      "A value’s type tells Python what kind of information it is.",
      "Here are four common types.",
    ],
    types: [
      {
        title: "Whole numbers",
        badge: "int",
        code: "coin_goal = 3",
        text: "An integer is a number with no fractional part.",
        examples: "Examples: 0, 3, -2",
      },
      {
        title: "Decimal numbers",
        badge: "float",
        code: "target_time = 12.5",
        text: "A float can represent a number with a fractional part.",
        examples: "Examples: 0.5, 12.5, -2.5",
      },
      {
        title: "Text",
        badge: "str",
        code: 'player_name = "Blue"',
        text: "A string stores text. Put it inside quotes.",
        examples: 'Examples: "Blue", "Hello", "3"',
      },
      {
        title: "True or false",
        badge: "bool",
        code: "is_ready = True",
        text: "A Boolean value is either True or False.",
        examples: "Use capital T and F, without quotes.",
      },
    ],
    quotes: [
      { label: "3", text: "int" },
      { label: '"3"', text: "str" },
      { label: '"True"', text: "str" },
    ],
    quotesNote: "A number inside quotes is text. These variables store information. They do not change the robot by themselves.",
    turn: [
      "Create four variables: a coin goal, a target time, a player name, and a ready status.",
      "Use a different type for each. Add a comment naming its type.",
    ],
  },
  {
    id: "print",
    number: 8,
    title: "Seeing values with print()",
    intro: [
      "print() displays information in the Output panel.",
      "Put a value or variable name inside the parentheses.",
      "Use it to check what your program is doing.",
    ],
    code: ["coin_goal = 3", "print(coin_goal)", "coin_goal = 5", "print(coin_goal)"],
    output: "3\n5",
    outputNote: "Each print() shows the value at that moment.",
    remains: "Changing the variable does not erase an earlier printed line.",
    compare: [
      { code: "print(coin_goal)", output: "5", note: "Displays the variable’s current value." },
      { code: 'print("coin_goal")', output: "coin_goal", note: "Displays the exact text inside the quotes." },
    ],
    builtin: "print() is built into Python. Write print(), not robot.print(). It displays information; it does not move your robot.",
    turn: [
      "Create a player_name variable with your name.",
      "Print its value, then change it and print again.",
      "Predict the two output lines before you run.",
    ],
  },
  {
    id: "numbers",
    number: 9,
    title: "Working with numbers",
    intro: [
      "Python can calculate with numbers.",
      "Use math operators to add, subtract, multiply, and divide.",
      "Use print() to see the result.",
    ],
    operators: [
      { symbol: "+", name: "Add", code: "print(3 + 2)", output: "5" },
      { symbol: "−", name: "Subtract", code: "print(8 - 3)", output: "5" },
      { symbol: "×", name: "Multiply", code: "print(3 * 2)", output: "6" },
      { symbol: "÷", name: "Divide", code: "print(6 / 2)", output: "3.0" },
    ],
    divideNote: "For these numbers, / returns a float: 3.0.",
    plan: ["coin_goal = 8", "planned_coins = 3", "coins_needed = coin_goal - planned_coins", "print(coins_needed)"],
    planOutput: "5",
    planNote: "We need to plan for 5 more coins. These are planning numbers. They do not change your race score.",
    order: [
      { code: "print(2 + 3 * 4)", output: "14", note: "2 + 3 * 4 gives 14." },
      { code: "print((2 + 3) * 4)", output: "20", note: "(2 + 3) * 4 gives 20." },
    ],
    orderNote: "Multiplication and division come before addition and subtraction. Parentheses go first.",
    turn: [
      "Set a coin goal of 10 and a planned count of 4.",
      "Calculate how many more coins you need, then print the answer.",
      "Predict the result before you run.",
    ],
  },
  {
    id: "loops",
    number: 10,
    title: "Repeating with for loops",
    intro: [
      "A loop repeats a block of code.",
      "Use for with range() to repeat actions a set number of times.",
    ],
    repeated: ["robot.move_forward()", "robot.move_forward()", "robot.move_forward()"],
    loop: ["for step in range(3):", "    robot.move_forward()"],
    sameEffect: "Both try to move right three times. Walls still block movement.",
    parts: [
      { token: "for", text: "Start a loop." },
      { token: "step", text: "A variable: 0, then 1, then 2." },
      { token: "range(3)", text: "Three repetitions: 0, 1, 2." },
      { token: "in", text: "Connect the variable to those values." },
      { token: ":", text: "Start the indented block." },
    ],
    unused: "This example does not need to use step inside the loop.",
    outside: ["for step in range(3):", "    robot.move_forward()", "robot.collect.coin()"],
    outsideNote: "Indent the repeated action by 4 spaces. Movement is attempted three times, then collection is attempted once. The last line is outside the loop.",
    timeNote: "A loop can use fewer lines. Each robot action still takes its normal amount of game time.",
    turn: [
      "Find a clear path on the map.",
      "Write a loop to move right four times.",
      "Predict the final square before you run it.",
    ],
  },
];

const CALL = /^([A-Za-z_]\w*)(\.)(.+)(\(\))$/;
const KEYWORDS = new Set(["for", "in", "True", "False", "and", "or", "not"]);
const CALL_NAMES = new Set(["print", "range"]);

export function highlightPython(code) {
  const raw = String(code);
  const indent = raw.match(/^\s*/)[0];
  const rest = raw.slice(indent.length);
  const commentAt = commentStart(rest);
  const statement = commentAt >= 0 ? rest.slice(0, commentAt) : rest;
  const comment = commentAt >= 0 ? rest.slice(commentAt) : "";
  const trimmed = statement.trimEnd();
  const trailing = statement.slice(trimmed.length);
  const match = trimmed.match(CALL);
  const body = match ? highlightCall(match) : highlightTokens(trimmed);
  return (
    escapeHtml(indent) +
    body +
    escapeHtml(trailing) +
    (comment ? `<span class="tok-comment">${escapeHtml(comment)}</span>` : "")
  );
}

function highlightCall(match) {
  const [, name, , rest, call] = match;
  const actions = rest
    .split(".")
    .map((part) => `<span class="tok-action">${escapeHtml(part)}</span>`)
    .join('<span class="tok-dot">.</span>');
  const nameClass = name === "robot" ? "tok-name" : "tok-action";
  return `<span class="${nameClass}">${escapeHtml(name)}</span><span class="tok-dot">.</span>${actions}<span class="tok-call">${escapeHtml(call)}</span>`;
}

function highlightTokens(code) {
  let html = "";
  let index = 0;
  while (index < code.length) {
    const character = code[index];
    if (character === '"' || character === "'") {
      let end = index + 1;
      while (end < code.length && code[end] !== character) {
        if (code[end] === "\\") end += 1;
        end += 1;
      }
      if (end < code.length) end += 1;
      html += `<span class="tok-string">${escapeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }
    if (/\d/.test(character) || (character === "." && /\d/.test(code[index + 1] || ""))) {
      let end = index + 1;
      while (end < code.length && /[\d.]/.test(code[end])) end += 1;
      html += `<span class="tok-number">${escapeHtml(code.slice(index, end))}</span>`;
      index = end;
      continue;
    }
    if (/[A-Za-z_]/.test(character)) {
      let end = index + 1;
      while (end < code.length && /\w/.test(code[end])) end += 1;
      const word = code.slice(index, end);
      const tokenClass = word === "robot"
        ? "tok-name"
        : KEYWORDS.has(word)
          ? "tok-keyword"
          : CALL_NAMES.has(word)
            ? "tok-call"
            : "tok-action";
      html += `<span class="${tokenClass}">${escapeHtml(word)}</span>`;
      index = end;
      continue;
    }
    if (character === "(" || character === ")") {
      html += `<span class="tok-call">${escapeHtml(character)}</span>`;
      index += 1;
      continue;
    }
    html += escapeHtml(character);
    index += 1;
  }
  return html;
}

function commentStart(text) {
  let quote = "";
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quote) {
      if (character === "\\") {
        index += 1;
        continue;
      }
      if (character === quote) quote = "";
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (character === "#") return index;
  }
  return -1;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
