# Implementation Model — Tool Mapping

Planning model (Cursor) uses Cursor tools. Paste the **matching section** into external prompts so the implementation model maps skills correctly.

---

## DeepSeek (Chat / Agent / CLI)

Tool names vary by product. Use whatever your DeepSeek agent exposes; typical mapping:

| Intent | Typical tool |
|--------|----------------|
| Read files | `read_file` / file read |
| Create files | `write_file` / create |
| Edit files | `search_replace` / `edit` / patch |
| Run commands | `terminal` / `bash` / `run_command` |
| Search code | `grep` / codebase search |

**If no skill system:** Replace "activate_skill" blocks with inline rule bullets from the prompt.

---

## Gemini CLI (Antigravity)

| Skill / Cursor reference | Gemini CLI |
|--------------------------|------------|
| Read | `read_file` |
| Write | `write_file` |
| Edit | `replace` |
| Bash | `run_shell_command` |
| Grep | `grep_search` |
| Glob | `glob` |
| TodoWrite | `write_todos` |
| Skill | `activate_skill` |
| WebSearch | `google_web_search` |
| Task / subagent | `@generalist` with full inline prompt |

Full Gemini reference: `.agents/skills/using-superpowers/references/gemini-tools.md`

---

## Cursor (when planning model executes locally)

Do not paste this into external prompts. Cursor uses native tools (`Read`, `Write`, `StrReplace`, `Shell`, `Task`, etc.) per agent configuration.

Use `docs/superpowers/plans/` and `subagent-driven-development` instead of paste-ready external prompts.
