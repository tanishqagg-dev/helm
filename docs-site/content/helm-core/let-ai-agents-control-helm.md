---
title: Let AI agents control Helm
kind: setting
synonyms: needs you, agent needs you, agent tab mark, allow ai agents, ai access, agent access, remote debugging, let claude control helm, let codex use my tabs, stop the agent, an ai agent is controlling helm, always allow, remove an app, trusted apps, revoke agent access, agent permission, mcp access
origin: helm
status: shipped
path: helm://settings/system
menu: Settings > System > Let AI agents control Helm
default: Off
helm: Chrome hides this switch at chrome://inspect for developers. Helm puts it in Settings and asks before every app it doesn't know.
pref: devtools.remote_debugging.user-enabled | boolean | false | true lets AI apps on this Mac connect, after you approve each one | local
pref: helm.agents.trusted | list | [] | The apps you picked **Always allow** for: a name, a hash of the app's token and the date added. Remove entries in Settings. | local
related: helm-mcp, webmcp, agent-panel, for-ai-agents
order: 2
source: patches/helm/mcp/agent-approval-prompt.patch
source: patches/helm/mcp/agent-prefs-allowlist.patch
source: patches/helm/mcp/agent-tab-state-api.patch
source: patches/helm/ui/agent-wake.patch
source: patches/helm/ui/council-rows.patch
source: patches/helm/ui/track6-address-in-tab.patch
source: patches/helm/onboarding/ai-connect.patch
---

With this switch on, AI apps on your Mac, such as Claude Code, Codex or Cursor using Helm MCP, can use your everyday Helm: your tabs and the sites you're signed in to. Helm asks you before each app connects.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **System**.
3. Turn on **Let AI agents control Helm**.
4. Start your agent with Helm MCP set to use your everyday Helm. See [[helm-mcp]].

## When an app asks to connect

Helm shows "Let Claude Code control Helm?" (with the name the app gave) and explains that it could open, read and use your tabs, and act as you on sites where you're signed in.

- **Always allow** lets this app connect from now on without asking. It's offered when the app can prove it's the same app next time.
- **Allow once** lets it in for this session.
- **Deny** turns it away. Deny is the selected button, so pressing <kbd>⏎</kbd> by accident denies.

Helm can't check that an app really is what it says. Allow it only if you just started it. An app that gives no name shows as "Let an app control Helm?", with only **Allow** and **Deny**.

## While an agent is connected

A bar across the window says "An AI agent is controlling Helm". Click **Stop** to turn **Let AI agents control Helm** off and disconnect every agent at once.

While an agent works in a tab, a small turning arc shows at the end of the tab. The tab keeps running at full speed in the background. Helm doesn't slow it down or put it to sleep.

When the agent waits for you, for example on a CAPTCHA, a two-factor code or a sign-in approval, the tab turns a soft Ember (orange-red), with an Ember edge and a **Needs you** label. Screen readers hear "Agent working" or "Agent needs your approval".

This works in the sidebar and with tabs on top. A pinned tab, or a tab too narrow for the label, shows the state around its icon instead.

## Disconnect an app setup connected

Apps that setup's **Your AI** step connected are listed under **Let AI agents control Helm** in **Settings** > **System**, marked "Uses Helm MCP · connected in setup". Click **Disconnect** next to one to remove exactly what setup wrote to that app's settings. See [[setup]].

## Remove an app you always allowed

1. Press <kbd>⌘,</kbd> and click **System**.
2. Under **Let AI agents control Helm**, each app shows "Connects without asking" and the date you allowed it.
3. Click **Remove** next to the app. Next time it connects, Helm asks again.

## Good to know

- Helm MCP's own separate profile doesn't need this switch. It's only for your everyday Helm. See [[helm-mcp]].
- Both prefs are browser-wide (Local State), the same for every profile.
