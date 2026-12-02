---
title: Control Helm from Claude Code, Codex or Cursor
kind: feature
synonyms: mcp, mcp server, helm mcp, password for ai, ai logins, agent sign in, keychain logins, let ai control the browser, browser automation, claude code browser, codex browser, cursor browser, claude desktop, agent tools, ai agent drives helm, model context protocol, hitch
origin: helm
status: shipped
related: let-ai-agents-control-helm, webmcp, for-ai-agents, connect-your-ai, passwords
order: 3
source: mcp/README.md
source: mcp/LOGINS.md
source: mcp/src/tools/data.ts
source: patches/helm/search/search-engines-api.patch
source: patches/helm/mcp/agent-tab-state-api.patch
source: patches/helm/onboarding/ai-connect.patch
---

Helm's MCP server lets an AI agent on your Mac, such as Claude Code, Codex, Cursor or Claude Desktop, use Helm: open tabs, read pages, click and type, and change Helm's settings. It's the first part of Hitch, Helm's bridge to your AI.

## Set it up

1. You need Node 22 or newer and a copy of the Helm repo. In Terminal, go to the repo's `mcp` folder and run `npm install`, then `npm run build`.
2. Add the server to your agent. For Claude Code, run `claude mcp add helm -- node /path/to/helm/mcp/dist/helm-mcp.mjs`, using the path to your copy. Codex, Cursor and Claude Desktop take the same command in their MCP settings; `mcp/README.md` has each one's file.
3. Ask your agent to do something in Helm. The first time, the server opens its own Helm window.

## Which Helm it uses

- **Its own profile (the default).** The server starts Helm with a separate profile, so the agent can't see your everyday tabs, cookies or history. Sign-ins you make there are kept.
- **Your everyday Helm.** Turn on **Settings** > **System** > **Let AI agents control Helm**, then add `--attach-user` to the server's command. Helm asks before the app connects, and **Always allow** skips the question next time. See [[let-ai-agents-control-helm]].
- **Your everyday profile, with Helm closed.** Add `--use-my-profile` and the server starts Helm with your own tabs, sign-ins and extensions, and leaves Helm open when it stops. If Helm is already open, use `--attach-user` instead.
- **One space per agent.** Add `--isolated` and each agent gets its own cookies, storage and cache. Tabs there don't show the agent marks, and can't be pinned or grouped.

## What agents can do

| Area | Examples |
|---|---|
| Pages | Read a page as an outline or Markdown, find elements, click, type, fill forms, upload files, take screenshots, save as PDF |
| Tabs and windows | Open, close, switch, pin, mute, group and move tabs; open windows, including incognito |
| Helm's settings | Read and change any pref that Settings can change, including Helm's own (`prefs`), switch layout, app icon and toolbar buttons (`helm_look`), list and set search engines (`search_engines`), turn [[ai-mode]] on and off before and after a local model runs (`ai_mode`) |
| Site tools | Use tools that websites offer to agents. See [[webmcp]]. |
| Your data | Search history, manage bookmarks and extensions, delete browsing data, manage downloads |
| Testing | Watch and block network requests, throttle the connection, pretend to be a phone or another place |

## Signing in without sharing passwords

The agent can sign in to a site for you without ever seeing the password.

1. Save the login yourself, in Terminal: `node dist/helm-mcp.mjs logins add github.com yourname` (from the `mcp` folder). It asks for the password and stores it in the macOS Keychain.
2. When the agent wants to sign in, macOS asks "An AI agent wants to sign in to https://github.com as yourname". Click **Allow** or **Deny**. It denies on its own after 60 seconds.
3. Helm types the password into the page. The agent only sees dots.

The agent can't add logins, can't send one to a different site, and can't run its own code on the page while a password is in it.

## Good to know

- While an agent works in a tab, Helm marks the tab and keeps it running in the background. See [[let-ai-agents-control-helm]].
- Setup's **Your AI** step adds the server to Claude Code, Codex, Claude Desktop or Cursor for you, with no Terminal. For other apps, add it yourself. See [[setup]] and [[connect-your-ai]].
- The server ships inside Helm, at `Helm.app/Contents/Resources/helm-mcp`.
- Pref names and values for the `prefs` tool are on each setting's page and in [the pref reference](pref-reference.html). See [[for-ai-agents]].
- Over HTTP, the server only listens on your own Mac (127.0.0.1).
