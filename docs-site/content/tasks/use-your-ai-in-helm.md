---
title: Let your AI agent use Helm
kind: task
synonyms: ai in the browser, claude in helm, codex in helm, agent browsing, automate the browser, let ai click for me, browser automation, mcp
origin: helm
status: shipped
related: helm-mcp, for-ai-agents, connect-your-ai, agent-panel
order: 6
source: mcp/README.md
---

Helm has no AI of its own. It lets the agent you already use, such as Claude Code, Codex or Cursor, work in your browser while you watch.

## Steps

1. Add Helm's MCP server to your agent. See [[helm-mcp]].
2. Ask your agent for something in Helm, for example "open my GitHub notifications in Helm and list the unread ones".
3. When it needs to sign in, macOS asks you to **Allow** or **Deny**. The agent never sees the password.

## Good to know

- By default the agent gets its own Helm profile, apart from your everyday tabs. You can let it use your everyday Helm instead. See [[helm-mcp]].
- Agents change settings by pref name. See [[for-ai-agents]].
- Giving tasks from inside Helm, in the [[agent-panel]] (<kbd>⌘J</kbd>), comes with Hitch.
