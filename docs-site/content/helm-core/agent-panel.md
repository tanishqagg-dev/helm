---
title: Agent panel
kind: feature
synonyms: ai panel, ai sidebar, ask claude, claude in the browser, codex, t3 code, ai agent, ai assistant, copilot, chat with ai, cmd j, ⌘J, let ai use the browser, browser agent, hitch
origin: helm
status: shipped
menu: Window > Agent Panel
default: Closed. ⌘J opens it on the right of the window.
helm: Helm has no AI of its own. The panel talks to the agent you already use, through Hitch.
related: ai-features, connect-your-ai, helm-mcp, command-bar, full-page-screenshot, passwords, keyboard-shortcuts
order: 2
source: extension/helm-core/manifest.json
source: extension/helm-core/README.md
source: patches/helm/keyboard/unlock-tab-numbers-and-agent-key.patch
---

Press ⌘J to open the agent panel on the right side of the window. You tell your own AI agent (Claude Code, Codex or T3 Code) what to do in the current tab, and watch each step as it works.

## Steps

1. Press <kbd>⌘J</kbd>. Or choose **Window** > **Agent Panel**, or press <kbd>⌘E</kbd> and pick **Agent panel**.
2. Type what you want done in this tab, for example "find the cheapest flight on this page".
3. Press <kbd>⏎</kbd> to send. <kbd>⇧⏎</kbd> starts a new line.
4. Watch the steps fill in. Press **Stop** to end the task.
5. Press <kbd>⌘J</kbd> again to hide the panel. A running task keeps going while it's hidden.

## What you'll see

- **Steps**: each action the agent takes, with a spinner while it runs and a check when it's done.
- **Needs you**: the one orange card. It appears when the agent wants to sign in to a site with one of your saved passwords, and offers **Allow once**, **Always for** the site, and **Deny**. The card never takes focus, so pressing <kbd>⏎</kbd> in the message box can't approve a password by accident.
- **No agent connected**: a sleeping paper boat and "Connect Claude Code, Codex or T3 Code with Hitch". Send stays off until Hitch answers. Anything you typed is kept.

## Good to know

- The panel needs Hitch, Helm's companion app, to reach your agent. Hitch isn't released yet. Until then, your agent can drive Helm through Helm's MCP server. See [[helm-mcp]].
- Your agent never sees your passwords. A sign-in request only names the site and the username, and the reply is only your decision. Typing the password into the page is Helm's job, and that part isn't built yet: today Helm passes on your decision and fills nothing. Helm also can't save passwords yet (see [[passwords]]).
- To undo every **Always** answer, press <kbd>⌘E</kbd> and pick **Forget "Always" sign-in approvals**.
- To see how the panel works without an agent, type `/demo` in the message box. It plays a scripted task and touches no pages. Type `/demo off` to leave.
- With **AI features** off in **Settings** > **System**, the panel closes and <kbd>⌘J</kbd> and its <kbd>⌘E</kbd> row go. See [[ai-features]].
- In Chrome on the Mac, <kbd>⌘J</kbd> is **Edit** > **Find** > **Jump to Selection**. Helm took the shortcut off that menu item. To give the panel other keys, or none, find **Agent panel** in **Settings** > **Keyboard & commands** > **Shortcuts**. See [[change-keyboard-shortcuts]].
