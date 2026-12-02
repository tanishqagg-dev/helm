---
title: Connect your AI
kind: feature
synonyms: hitch, connect cursor, connect claude desktop, connect claude, connect claude code, connect codex, connect t3 code, use my ai subscription, link ai, mcp, ai setup, agent setup
origin: helm
status: shipped
menu: Setup > Your AI
default: None connected
pref: helium.helm.ai.client | string | "none" | "none", "claude", "codex" or "t3code". Setup sets it to the first app you connect there, and Hitch reads it.
related: helm-mcp, agent-panel, for-ai-agents
order: 2
source: onboarding/CONTRACT.md
source: mcp/README.md
source: patches/helm/core/helm-prefs-and-sidebar-default.patch
source: patches/helm/onboarding/ai-connect.patch
source: onboarding/src/pages/ConnectAI.svelte
---

Helm doesn't come with its own AI. You connect the agent you already use, such as Claude Code, Codex or T3 Code, and it works in Helm for you.

## Today: Helm's MCP server

Add Helm's MCP server to your agent and ask it to do things in Helm. It opens tabs, reads and fills pages, signs in without seeing your passwords, and changes Helm's settings. Setup's **Your AI** step adds it to Claude Code, Codex, Claude Desktop or Cursor for you, with no Terminal. For other agents, add it by hand. See [[setup]] and [[helm-mcp]].

To let it use your everyday Helm, with your own tabs and sign-ins, turn on [[let-ai-agents-control-helm]].

## Coming soon: Hitch

- If Hitch is on your Mac, setup's **Your AI** step leaves your apps' settings alone, because Hitch brings Helm's tools to them itself.
- Hitch connects that agent for you, and the [[agent-panel]] (<kbd>⌘J</kbd>) lets you give it tasks from inside Helm. Until Hitch ships, the panel shows "Connect Claude Code, Codex or T3 Code with Hitch".
