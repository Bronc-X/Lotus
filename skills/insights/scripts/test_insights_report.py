import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path

import insights_report


class InsightsReportTests(unittest.TestCase):
    def test_codex_history_is_aggregated(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            home = Path(temp_dir)
            session_dir = home / ".codex" / "sessions" / "2026" / "08" / "10"
            session_dir.mkdir(parents=True)
            skill_dir = home / ".codex" / "skills" / "mini-investigate"
            skill_dir.mkdir(parents=True)
            (skill_dir / "SKILL.md").write_text(
                "---\nname: mini-investigate\ndescription: test\n---\n",
                encoding="utf-8",
            )
            now = dt.datetime.now(dt.timezone.utc).isoformat()
            events = [
                {
                    "timestamp": now,
                    "type": "session_meta",
                    "payload": {
                        "id": "session-1",
                        "cwd": "D:\\repo",
                    },
                },
                {
                    "timestamp": now,
                    "type": "event_msg",
                    "payload": {
                        "type": "user_message",
                        "message": "Use $mini-investigate to fix the frontend bug",
                    },
                },
                {
                    "timestamp": now,
                    "type": "response_item",
                    "payload": {
                        "type": "custom_tool_call",
                        "name": "apply_patch",
                        "input": "*** Update File: D:\\repo\\app.ts\n",
                    },
                },
                {
                    "timestamp": now,
                    "type": "response_item",
                    "payload": {
                        "type": "function_call_output",
                        "output": "Exit code: 1\nOutput: failed",
                    },
                },
            ]
            path = session_dir / "rollout-test.jsonl"
            path.write_text(
                "\n".join(json.dumps(event) for event in events),
                encoding="utf-8",
            )

            report = insights_report.build_report(home, 30, "codex", "D:\\repo")

            self.assertEqual(report["coverage"]["sessions"], 1)
            self.assertEqual(report["summary"]["user_turns"], 1)
            self.assertEqual(report["summary"]["sessions_with_failure_signals"], 1)
            self.assertEqual(report["top_tools"][0]["name"], "apply_patch")
            self.assertEqual(report["top_modified_files"][0]["name"], "D:\\repo\\app.ts")
            self.assertEqual(report["top_skills"][0]["name"], "mini-investigate")
            categories = {item["name"] for item in report["task_categories"]}
            self.assertIn("debug", categories)
            self.assertIn("frontend", categories)

    def test_html_output_contains_measured_sections(self):
        report = {
            "generated_at": "2026-08-10T00:00:00+00:00",
            "window": {"days": 30, "source": "all"},
            "coverage": {"sessions": 0, "hosts": {}, "skipped_files": 0},
            "summary": {
                "user_turns": 0,
                "average_user_turns_per_session": 0,
                "sessions_with_failure_signals": 0,
            },
            "task_categories": [],
            "top_tools": [],
            "top_modified_files": [],
            "top_skills": [],
            "sessions": [],
        }
        output = insights_report.render_html(report)
        self.assertIn("Local Agent Insights", output)
        self.assertIn("Explicit skill usage", output)

    def test_path_fragments_are_not_counted_as_skills(self):
        counter = insights_report.collections.Counter()
        insights_report.add_skill_mentions(
            counter,
            "Read /lines/10 and use $goal.\n/subagent split this task\n@insights",
        )
        self.assertEqual(counter["goal"], 1)
        self.assertEqual(counter["subagent"], 1)
        self.assertEqual(counter["insights"], 1)
        self.assertNotIn("lines", counter)


if __name__ == "__main__":
    unittest.main()
