"""Tests for the real Python harness and the shipped starter programs."""

import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "python"))

from harness import MAX_ACTIONS, MAX_OUTPUT_CHARS, execute  # noqa: E402


def run(source, filename="robot.py"):
    return json.loads(execute(source, filename))


class HarnessTests(unittest.TestCase):
    def test_nested_collect_and_moves(self):
        result = run(
            "\n".join(
                [
                    "robot.move_forward()",
                    "robot.collect.coin()",
                    "robot.move_up()",
                    "robot.move_down()",
                ]
            )
        )
        self.assertTrue(result["ok"], result["error"])
        self.assertEqual(
            result["actions"],
            ["forward", "collect", "up", "down"],
        )

    def test_loops_conditions_variables_and_comments(self):
        source = "\n".join(
            [
                "# comments are ignored",
                "steps = 3",
                "for step in range(steps):",
                "    if step == 1:",
                "        robot.collect.coin()",
                "    else:",
                "        robot.move_forward()",
            ]
        )
        result = run(source)
        self.assertEqual(result["actions"], ["forward", "collect", "forward"])

    def test_syntax_error_reports_file_and_line(self):
        result = run("robot.move_forward()\nrobot.move_up(\n", "Blue.py")
        self.assertFalse(result["ok"])
        self.assertIn('File "Blue.py", line 2', result["error"])
        self.assertIn("SyntaxError", result["error"])

    def test_runtime_error_reports_the_player_line(self):
        result = run("robot.move_forward()\nrobot.turn_right()\n", "Purple.py")
        self.assertFalse(result["ok"])
        self.assertIn("Purple.py", result["error"])
        self.assertIn("line 2", result["error"])
        self.assertIn("turn_right", result["error"])

    def test_wrong_collect_name_is_an_attribute_error(self):
        result = run("robot.collect_coin()\n", "Orange.py")
        self.assertFalse(result["ok"])
        self.assertIn("collect_coin", result["error"])
        self.assertIn("line 1", result["error"])

    def test_action_limit(self):
        result = run(
            "for step in range(%d):\n    robot.move_forward()\n" % (MAX_ACTIONS + 5)
        )
        self.assertFalse(result["ok"])
        self.assertIn(f"Action limit of {MAX_ACTIONS}", result["error"])
        self.assertEqual(result["actions"], [])

    def test_comments_do_not_create_actions(self):
        result = run(
            "\n".join(
                [
                    "# Move toward the finish",
                    "robot.move_forward()",
                    "",
                    'robot.move_up()  # Move to the row above',
                    "# robot.collect.coin()",
                    'print("Move #1")',
                ]
            )
        )
        self.assertTrue(result["ok"], result["error"])
        self.assertEqual(result["actions"], ["forward", "up"])
        self.assertEqual(result["output"], "Move #1\n")

    def test_print_only_program_has_no_actions(self):
        result = run(
            "\n".join(
                [
                    "coin_goal = 3",
                    "print(coin_goal)",
                    "coin_goal = 5",
                    "print(coin_goal)",
                    'print("coin_goal")',
                ]
            )
        )
        self.assertTrue(result["ok"], result["error"])
        self.assertEqual(result["actions"], [])
        self.assertEqual(result["output"], "3\n5\ncoin_goal\n")

    def test_arithmetic_order_and_float_division(self):
        result = run(
            "\n".join(
                [
                    "print(3 + 2)",
                    "print(8 - 3)",
                    "print(3 * 2)",
                    "print(6 / 2)",
                    "print(2 + 3 * 4)",
                    "print((2 + 3) * 4)",
                    "coin_goal = 8",
                    "planned_coins = 3",
                    "print(coin_goal - planned_coins)",
                ]
            )
        )
        self.assertTrue(result["ok"], result["error"])
        self.assertEqual(result["actions"], [])
        self.assertEqual(result["output"], "5\n5\n6\n3.0\n14\n20\n5\n")

    def test_loop_queues_three_moves_then_one_collect(self):
        result = run(
            "\n".join(
                [
                    "for step in range(3):",
                    "    robot.move_forward()",
                    "robot.collect.coin()",
                ]
            )
        )
        self.assertTrue(result["ok"], result["error"])
        self.assertEqual(result["actions"], ["forward", "forward", "forward", "collect"])

    def test_players_do_not_share_variables(self):
        first = run("score = 4\nprint(score)\n", "Blue.py")
        second = run("print(score)\n", "Purple.py")
        self.assertEqual(first["output"], "4\n")
        self.assertFalse(second["ok"])
        self.assertIn("Purple.py", second["error"])
        self.assertIn("score", second["error"])
        self.assertIn("line 1", second["error"])

    def test_indentation_undefined_types_and_zero_division(self):
        indent = run("for step in range(3):\nrobot.move_forward()\n", "Blue.py")
        self.assertFalse(indent["ok"])
        self.assertIn("IndentationError", indent["error"])
        self.assertIn("line 2", indent["error"])

        missing_colon = run("for step in range(3)\n    robot.move_forward()\n", "Blue.py")
        self.assertFalse(missing_colon["ok"])
        self.assertIn("SyntaxError", missing_colon["error"])

        undefined = run("print(missing_name)\n", "Blue.py")
        self.assertIn("NameError", undefined["error"])
        self.assertIn("line 1", undefined["error"])

        mixed = run('print("3" + 3)\n', "Blue.py")
        self.assertIn("TypeError", mixed["error"])

        zero = run("print(1 / 0)\n", "Blue.py")
        self.assertIn("ZeroDivisionError", zero["error"])
        self.assertIn("line 1", zero["error"])

    def test_output_limit(self):
        result = run('print("x" * %d)\n' % (MAX_OUTPUT_CHARS + 50))
        self.assertFalse(result["ok"])
        self.assertIn("Output limit", result["error"])
        self.assertLessEqual(len(result["output"]), MAX_OUTPUT_CHARS)

    def test_starters_match_the_race_queues(self):
        starters = json.loads((ROOT / "programs" / "starters.json").read_text())
        expected = json.loads((ROOT / "tests" / "starter-queues.json").read_text())
        self.assertEqual(set(starters), {"blue", "purple", "orange", "green"})
        for robot, lines in starters.items():
            result = run("\n".join(lines) + "\n", f"{robot}.py")
            self.assertTrue(result["ok"], result["error"])
            self.assertEqual(result["actions"], expected[robot], robot)


if __name__ == "__main__":
    unittest.main()
