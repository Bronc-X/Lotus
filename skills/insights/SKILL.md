---
name: insights
description: 分析本机 Codex 和 Claude Code 最近会话，统计任务类型、工具、修改文件、Skill 使用和失败信号，生成可验证的 JSON 或 HTML 工作习惯报告。用户点名 insights、使用回顾、30 天统计或工作流摩擦分析时使用。
---

# Insights

Use the bundled local parser. Do not invent statistics from conversation memory
or claim a 30-day analysis without executing it.

## Workflow

1. Choose the requested window, defaulting to 30 days.
2. Run the parser in JSON mode first:

```powershell
python scripts/insights_report.py --days 30 --format json
```

3. Add `--cwd <path>` when the user asks about one project.
4. Use the returned counts as evidence for patterns and friction points.
5. Generate a standalone local HTML report when a readable artifact is useful:

```powershell
python scripts/insights_report.py --days 30 --format html --output insights-report.html
```

6. Open the generated report for the user when the host supports a visible file
   or browser handoff.

## Data Sources

- Codex: `~/.codex/sessions/**/*.jsonl` and
  `~/.codex/archived_sessions/**/*.jsonl`
- Claude Code: `~/.claude/projects/**/*.jsonl`

All parsing is local and read-only. The script sends no history or report data
to external services.

## Interpretation

- Review only the project or history the user placed in scope.
- Separate measured counts from interpretation.
- Distinguish observed patterns from hypotheses.
- Treat keyword-based task categories as estimates.
- A tool failure signal means a recorded failed command or tool event, not
  necessarily an unresolved task.
- Low counts may mean missing, archived, locked, or differently formatted
  history; report coverage and skipped files.
- Recommend changes only when the measured pattern supports them.
- Do not infer that skipping planning or using fewer skills is inherently a
  problem.
- Prefer removing redundant rules over automatically adding global
  instructions.

## Output Contract

Report:

- covered date range and hosts;
- session and user-turn counts;
- average user turns per session;
- task-category distribution;
- top tools, modified files, and explicitly used skills;
- sessions containing failure signals;
- concrete workflow improvements tied to those measurements.

Never modify source code or history while running insights.
