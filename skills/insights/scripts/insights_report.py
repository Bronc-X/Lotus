#!/usr/bin/env python3
"""Analyze local Codex and Claude JSONL histories without sending data externally."""

from __future__ import annotations

import argparse
import collections
import datetime as dt
import html
import json
import os
import re
import sys
from pathlib import Path
from typing import Any, Iterable


UTC = dt.timezone.utc
SKILL_MENTION_RE = re.compile(r"(?<![\w-])\$([a-z0-9][a-z0-9-]{1,63})", re.I)
SKILL_COMMAND_RE = re.compile(
    r"(?m)^\s*[/@]([a-z0-9][a-z0-9-]{1,63})(?:\s|$)", re.I
)
SKILL_PATH_RE = re.compile(
    r"(?:^|[\\/])skills[\\/]([a-z0-9][a-z0-9-]{1,63})[\\/]SKILL\.md",
    re.I,
)
PATCH_FILE_RE = re.compile(
    r"^\*\*\* (?:Add|Update|Delete) File:\s*(.+?)\s*$", re.M
)

CATEGORY_PATTERNS = {
    "debug": re.compile(r"\bbug\b|\bfix\b|\berror\b|\bdebug\b|修复|报错|排查|故障", re.I),
    "frontend": re.compile(
        r"\bui\b|\bfrontend\b|\bwebsite\b|\bpage\b|\bcss\b|网页|页面|前端|界面|视觉",
        re.I,
    ),
    "research": re.compile(r"\bresearch\b|\bsearch\b|\bfind\b|调研|搜索|查找|调查", re.I),
    "documentation": re.compile(
        r"\bdocx?\b|\breport\b|\bslides?\b|\bdocument\b|文档|报告|幻灯片|教材",
        re.I,
    ),
    "release": re.compile(
        r"\bdeploy\b|\brelease\b|\bship\b|\bpush\b|\bcommit\b|部署|发布|推送|提交",
        re.I,
    ),
    "review-security": re.compile(
        r"\breview\b|\baudit\b|\bsecurity\b|审查|审核|安全|漏洞",
        re.I,
    ),
    "feature": re.compile(
        r"\bbuild\b|\bcreate\b|\bimplement\b|\badd\b|新增|实现|创建|开发|功能",
        re.I,
    ),
}


def parse_timestamp(value: Any) -> dt.datetime | None:
    if not isinstance(value, str) or not value:
        return None
    try:
        parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=UTC)
    return parsed.astimezone(UTC)


def content_text(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                value = item.get("text") or item.get("input_text")
                if isinstance(value, str):
                    parts.append(value)
        return "\n".join(parts)
    if isinstance(content, dict):
        value = content.get("text") or content.get("input_text")
        return value if isinstance(value, str) else ""
    return ""


def stringify(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    try:
        return json.dumps(value, ensure_ascii=False)
    except (TypeError, ValueError):
        return str(value)


def add_skill_mentions(
    counter: collections.Counter[str], text: str, known_skills: set[str] | None = None
) -> None:
    for match in SKILL_MENTION_RE.finditer(text):
        name = match.group(1).lower()
        if not known_skills or name in known_skills:
            counter[name] += 1
    for match in SKILL_COMMAND_RE.finditer(text):
        name = match.group(1).lower()
        if not known_skills or name in known_skills:
            counter[name] += 1


def add_skill_paths(counter: collections.Counter[str], text: str) -> None:
    for match in SKILL_PATH_RE.finditer(text):
        counter[match.group(1).lower()] += 1


def add_patch_files(counter: collections.Counter[str], text: str) -> None:
    for match in PATCH_FILE_RE.finditer(text):
        counter[match.group(1).strip()] += 1


def iter_jsonl(path: Path) -> Iterable[dict[str, Any]]:
    with path.open("r", encoding="utf-8", errors="replace") as handle:
        for line in handle:
            try:
                value = json.loads(line)
            except json.JSONDecodeError:
                continue
            if isinstance(value, dict):
                yield value


def discover_history(home: Path, source: str) -> list[tuple[str, Path]]:
    roots: list[tuple[str, Path]] = []
    if source in {"all", "codex"}:
        roots.extend(
            [
                ("codex", home / ".codex" / "sessions"),
                ("codex", home / ".codex" / "archived_sessions"),
            ]
        )
    if source in {"all", "claude"}:
        roots.append(("claude", home / ".claude" / "projects"))

    files: list[tuple[str, Path]] = []
    seen: set[Path] = set()
    for host, root in roots:
        if not root.exists():
            continue
        for path in root.rglob("*.jsonl"):
            resolved = path.resolve()
            if resolved not in seen:
                seen.add(resolved)
                files.append((host, path))
    return files


def discover_skill_names(home: Path) -> set[str]:
    roots = [
        home / ".codex" / "skills",
        home / ".claude" / "skills",
        home / ".agents" / "skills",
    ]
    names: set[str] = set()
    for root in roots:
        if not root.exists():
            continue
        for skill_file in root.rglob("SKILL.md"):
            names.add(skill_file.parent.name.lower())
    return names


def is_synthetic_user_context(text: str) -> bool:
    stripped = text.lstrip()
    return stripped.startswith(
        (
            "# AGENTS.md instructions",
            "<environment_context>",
            "<permissions instructions>",
            "<skills_instructions>",
            "<plugins_instructions>",
            "<collaboration_mode>",
        )
    )


def analyze_file(
    host: str,
    path: Path,
    cutoff: dt.datetime,
    cwd_filter: str | None,
    known_skills: set[str],
) -> dict[str, Any] | None:
    session_id = path.stem
    cwd = ""
    first_timestamp: dt.datetime | None = None
    last_timestamp: dt.datetime | None = None
    user_turns = 0
    assistant_turns = 0
    failure_signals = 0
    tools: collections.Counter[str] = collections.Counter()
    files: collections.Counter[str] = collections.Counter()
    skills: collections.Counter[str] = collections.Counter()
    user_texts: list[str] = []
    fallback_user_texts: list[str] = []
    event_user_turns = 0

    try:
        events = iter_jsonl(path)
        for event in events:
            timestamp = parse_timestamp(event.get("timestamp"))
            if timestamp:
                first_timestamp = min(first_timestamp, timestamp) if first_timestamp else timestamp
                last_timestamp = max(last_timestamp, timestamp) if last_timestamp else timestamp

            event_type = event.get("type")
            payload = event.get("payload")
            if not isinstance(payload, dict):
                payload = event

            if event_type == "session_meta":
                session_id = str(payload.get("id") or payload.get("session_id") or session_id)
                cwd = str(payload.get("cwd") or cwd)
                continue

            cwd = str(payload.get("cwd") or event.get("cwd") or cwd)
            item_type = payload.get("type")
            role = payload.get("role")

            if item_type == "message" or event_type in {"user", "assistant"}:
                role = role or event_type
                text = content_text(payload.get("content") or payload.get("message"))
                if role == "user":
                    if host == "claude":
                        user_turns += 1
                        user_texts.append(text)
                        add_skill_mentions(skills, text, known_skills)
                    elif text and not is_synthetic_user_context(text):
                        fallback_user_texts.append(text)
                elif role == "assistant":
                    assistant_turns += 1

            if item_type in {"function_call", "custom_tool_call"}:
                tool_name = str(payload.get("name") or "unknown")
                tools[tool_name] += 1
                blob = stringify(payload.get("arguments")) + "\n" + stringify(payload.get("input"))
                add_skill_paths(skills, blob)
                add_patch_files(files, blob)

            if item_type in {"function_call_output", "custom_tool_call_output"}:
                output = stringify(payload.get("output"))
                if re.search(r"Exit code:\s*[1-9]\d*|\"status\"\s*:\s*\"failed\"", output):
                    failure_signals += 1

            if event_type == "event_msg":
                if payload.get("type") == "user_message":
                    text = content_text(payload.get("message"))
                    if text and not is_synthetic_user_context(text):
                        event_user_turns += 1
                        user_texts.append(text)
                        add_skill_mentions(skills, text, known_skills)
                if payload.get("type") in {
                    "patch_apply_end",
                    "mcp_tool_call_end",
                    "exec_command_end",
                }:
                    changes = payload.get("changes")
                    if isinstance(changes, dict):
                        for changed_path in changes:
                            files[str(changed_path)] += 1
                    if payload.get("success") is False or payload.get("error"):
                        failure_signals += 1

            # Claude tool-use blocks may be nested inside assistant content.
            message = payload.get("message")
            if isinstance(message, dict):
                for block in message.get("content") or []:
                    if isinstance(block, dict) and block.get("type") == "tool_use":
                        name = str(block.get("name") or "unknown")
                        tools[name] += 1
                        blob = stringify(block.get("input"))
                        add_skill_paths(skills, blob)
                        add_patch_files(files, blob)
    except (OSError, PermissionError):
        return {"skipped": True, "path": str(path)}

    if not last_timestamp or last_timestamp < cutoff:
        return None
    if cwd_filter and cwd_filter.lower() not in cwd.lower():
        return None

    if host == "codex":
        if event_user_turns:
            user_turns = event_user_turns
        else:
            user_texts = fallback_user_texts
            user_turns = len(fallback_user_texts)
            for text in fallback_user_texts:
                add_skill_mentions(skills, text, known_skills)

    joined_text = "\n".join(user_texts)
    categories = [
        name for name, pattern in CATEGORY_PATTERNS.items() if pattern.search(joined_text)
    ]
    if not categories:
        categories = ["other"]

    return {
        "host": host,
        "path": str(path),
        "session_id": session_id,
        "cwd": cwd,
        "first_timestamp": first_timestamp.isoformat() if first_timestamp else None,
        "last_timestamp": last_timestamp.isoformat(),
        "user_turns": user_turns,
        "assistant_turns": assistant_turns,
        "failure_signals": failure_signals,
        "tools": tools,
        "files": files,
        "skills": skills,
        "categories": categories,
    }


def top_items(counter: collections.Counter[str], limit: int = 15) -> list[dict[str, Any]]:
    return [{"name": name, "count": count} for name, count in counter.most_common(limit)]


def build_report(
    home: Path, days: int, source: str, cwd_filter: str | None
) -> dict[str, Any]:
    now = dt.datetime.now(UTC)
    cutoff = now - dt.timedelta(days=days)
    sessions: list[dict[str, Any]] = []
    skipped_files = 0
    known_skills = discover_skill_names(home)

    for host, path in discover_history(home, source):
        result = analyze_file(host, path, cutoff, cwd_filter, known_skills)
        if result and result.get("skipped"):
            skipped_files += 1
        elif result:
            sessions.append(result)

    tools: collections.Counter[str] = collections.Counter()
    files: collections.Counter[str] = collections.Counter()
    skills: collections.Counter[str] = collections.Counter()
    categories: collections.Counter[str] = collections.Counter()
    hosts: collections.Counter[str] = collections.Counter()
    user_turns = 0
    failure_sessions = 0

    for session in sessions:
        hosts[session["host"]] += 1
        user_turns += session["user_turns"]
        if session["failure_signals"]:
            failure_sessions += 1
        tools.update(session["tools"])
        files.update(session["files"])
        skills.update(session["skills"])
        categories.update(session["categories"])

    session_count = len(sessions)
    return {
        "generated_at": now.isoformat(),
        "window": {
            "days": days,
            "from": cutoff.isoformat(),
            "to": now.isoformat(),
            "cwd_filter": cwd_filter,
            "source": source,
        },
        "coverage": {
            "sessions": session_count,
            "hosts": dict(hosts),
            "skipped_files": skipped_files,
        },
        "summary": {
            "user_turns": user_turns,
            "average_user_turns_per_session": round(
                user_turns / session_count, 2
            )
            if session_count
            else 0,
            "sessions_with_failure_signals": failure_sessions,
        },
        "task_categories": top_items(categories),
        "top_tools": top_items(tools),
        "top_modified_files": top_items(files),
        "top_skills": top_items(skills),
        "sessions": [
            {
                key: value
                for key, value in session.items()
                if key not in {"tools", "files", "skills"}
            }
            for session in sorted(
                sessions, key=lambda item: item["last_timestamp"], reverse=True
            )
        ],
    }


def render_table(items: list[dict[str, Any]], empty: str) -> str:
    if not items:
        return f"<p class='empty'>{html.escape(empty)}</p>"
    rows = "".join(
        f"<tr><td>{html.escape(str(item['name']))}</td>"
        f"<td>{int(item['count'])}</td></tr>"
        for item in items
    )
    return f"<table><thead><tr><th>Item</th><th>Count</th></tr></thead><tbody>{rows}</tbody></table>"


def render_html(report: dict[str, Any]) -> str:
    coverage = report["coverage"]
    summary = report["summary"]
    window = report["window"]
    sessions_json = html.escape(json.dumps(report["sessions"], ensure_ascii=False))
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Local Agent Insights</title>
<style>
:root {{ color-scheme: light dark; font-family: Inter, "Segoe UI", sans-serif; }}
body {{ margin: 0; background: #f5f6f8; color: #17191d; }}
main {{ max-width: 1120px; margin: 0 auto; padding: 32px 20px 56px; }}
h1 {{ margin: 0 0 8px; font-size: 32px; }}
.meta {{ color: #606774; margin-bottom: 24px; }}
.metrics {{ display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 12px; }}
.metric {{ background: white; border: 1px solid #dfe3e8; border-radius: 8px; padding: 16px; }}
.metric strong {{ display: block; font-size: 28px; margin-top: 6px; }}
.grid {{ display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 16px; margin-top: 16px; }}
section {{ background: white; border: 1px solid #dfe3e8; border-radius: 8px; padding: 18px; }}
h2 {{ font-size: 17px; margin: 0 0 12px; }}
table {{ width: 100%; border-collapse: collapse; }}
th,td {{ text-align: left; padding: 8px 6px; border-bottom: 1px solid #eceff2; }}
th:last-child,td:last-child {{ text-align: right; }}
.empty {{ color: #737b87; }}
details {{ margin-top: 16px; }}
pre {{ overflow: auto; max-height: 360px; font-size: 12px; }}
@media (max-width: 760px) {{
  .metrics,.grid {{ grid-template-columns: 1fr; }}
}}
@media (prefers-color-scheme: dark) {{
  body {{ background: #111318; color: #f3f4f6; }}
  .metric,section {{ background: #1b1e24; border-color: #343943; }}
  .meta,.empty {{ color: #aab0ba; }}
  th,td {{ border-color: #303540; }}
}}
</style>
</head>
<body><main>
<h1>Local Agent Insights</h1>
<p class="meta">{window['days']} days · {html.escape(window['source'])} · generated {html.escape(report['generated_at'])}</p>
<div class="metrics">
  <div class="metric">Sessions<strong>{coverage['sessions']}</strong></div>
  <div class="metric">User turns<strong>{summary['user_turns']}</strong></div>
  <div class="metric">Avg turns/session<strong>{summary['average_user_turns_per_session']}</strong></div>
  <div class="metric">Failure-signal sessions<strong>{summary['sessions_with_failure_signals']}</strong></div>
</div>
<div class="grid">
  <section><h2>Task categories</h2>{render_table(report['task_categories'], 'No categorized tasks')}</section>
  <section><h2>Top tools</h2>{render_table(report['top_tools'], 'No tool calls found')}</section>
  <section><h2>Top modified files</h2>{render_table(report['top_modified_files'], 'No patch file evidence found')}</section>
  <section><h2>Explicit skill usage</h2>{render_table(report['top_skills'], 'No explicit skill mentions found')}</section>
</div>
<details><summary>Session coverage data</summary><pre>{sessions_json}</pre></details>
</main></body></html>"""


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--days", type=int, default=30)
    parser.add_argument("--source", choices=("all", "codex", "claude"), default="all")
    parser.add_argument("--cwd", help="Case-insensitive substring filter for session cwd")
    parser.add_argument("--format", choices=("json", "html"), default="json")
    parser.add_argument("--output", type=Path)
    parser.add_argument(
        "--home",
        type=Path,
        default=Path.home(),
        help=argparse.SUPPRESS,
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.days <= 0:
        print("--days must be greater than zero", file=sys.stderr)
        return 2

    report = build_report(args.home, args.days, args.source, args.cwd)
    rendered = (
        json.dumps(report, ensure_ascii=False, indent=2)
        if args.format == "json"
        else render_html(report)
    )

    if args.output:
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(rendered, encoding="utf-8")
        print(str(args.output.resolve()))
    else:
        print(rendered)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
