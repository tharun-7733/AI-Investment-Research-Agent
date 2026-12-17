# Compatibility

The package uses the open Agent Skills format: a directory containing `SKILL.md` with standard `name` and `description` frontmatter, followed by Markdown instructions. It is agent-agnostic at the file-format level and is intended for coding agents that support this standard.

Agensi's public materials name supported/connected agent experiences including Claude Code, Codex CLI, Cursor, VS Code/GitHub Copilot, Gemini CLI, and others. This is not a claim that this skill was executed under each agent. Triggering, tool access, and local installation details vary by agent and version; follow that agent's skill-installation guide.

## Technical prerequisites
- An agent capable of reading the skill and the target repository.
- For implementation, the repository's normal development tools and dependencies.
- Browser or network access only when the API contract must be checked against official online docs or a sandbox endpoint. User-supplied OpenAPI files or docs work offline.
- No required external service, API account, language runtime, or bundled dependency is imposed by the skill itself.
