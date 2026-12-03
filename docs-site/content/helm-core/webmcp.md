---
title: Site tools for AI agents (WebMCP)
kind: feature
synonyms: webmcp, web mcp, model context, document.modelContext, form toolname, site tools, tools for agents, ai tools on websites, turn off webmcp
origin: helm
status: shipped
path: helm://flags/#enable-webmcp-testing
menu: helm://flags > WebMCP for testing
default: On
helm: Chrome keeps WebMCP behind a flag. Helm turns it on, so sites can offer tools to your AI agents.
related: ai-features, helm-mcp, let-ai-agents-control-helm, for-ai-agents
order: 4
source: patches/helm/mcp/webmcp-on-by-default.patch
source: chrome/browser/flag_descriptions.h:3549
source: patches/helm/ai/ai-features-switch.patch
---

Websites can offer ready-made tools to your AI agents, such as "search this shop" or "add to cart", through WebMCP. An agent that uses a site's own tool is faster and more reliable than one clicking through the page.

## How agents use it

Agents connected through Helm MCP list a page's tools and call them with the `webmcp` tool. Nothing changes for you: sites without WebMCP work as before. See [[helm-mcp]].

## Turn it off

Turning off **AI features** in **Settings** > **System** turns WebMCP off for new pages. Pages already open keep it until you reload or close them. See [[ai-features]].

To turn off only WebMCP:

1. Go to helm://flags/#enable-webmcp-testing.
2. Set **WebMCP for testing** to **Disabled**.
3. Click **Relaunch**.

## Good to know

- Sites offer tools with `document.modelContext` in JavaScript, or with a `toolname` attribute on a form.
- Treat what a site's tool returns like anything else on the web: it can be wrong or try to mislead the agent.
