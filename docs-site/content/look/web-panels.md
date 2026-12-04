---
title: Web Panels
kind: feature
synonyms: web panel, web panels, keep panel loaded, panel reloads, panel lost my notes, site in the side panel, website in sidebar, pin a site to the side panel, keep a site open on the side, side panel website, vivaldi web panels, mobile site in panel, chat in the side panel, sidebar app, panel for a website, open in side panel
origin: helm
status: shipped
path: helm://settings/sidebarAndTabs
menu: Settings > Sidebar & tabs > Web Panels
default: On, with no panels
helm: Like Vivaldi's Web Panels. Chrome and Helium can't put a website in the side panel.
pref: helium.helm.web_panels.enabled | boolean | true | false hides Web Panels: no panels, no + in the side panel and no Open in Side Panel in the right-click menu
pref: helium.helm.web_panels.list | list | [] | Your panels in order, each {"url", "title", "mobile", "keep"}. mobile true asks for the site's mobile version. keep true is Keep loaded: the page stays while the panel is hidden
related: side-panel-position, change-keyboard-shortcuts, command-bar, right-click-menus
order: 16
source: patches/helm/look/web-panels.patch
source: patches/helm/look/web-panels-prefs.patch
source: patches/helm/settings/web-panels-settings.patch
source: chrome/browser/ui/views/side_panel/helm/helm_web_panels.cc
source: chrome/browser/resources/settings/appearance_page/helm_web_panels_card.ts
source: patches/helm/look/web-panels-keep-loaded.patch
---

A web panel keeps a website in the side panel, next to whatever tab you're on. Use it for a chat, a to-do list or notes you want beside every page.

## Add a panel

- Right-click a page and choose **Open in Side Panel**. To add a link's page instead, right-click the link and choose **Open Link in Side Panel**.
- Or open the side panel, go to the site in a tab, and click **+** at the top of the side panel.

The panel opens straight away. A site you already have just opens its panel.

## Use a panel

- The top of the side panel shows a button for each panel, after Helm's own panels (bookmarks, reading list and, with AI features on, the agent panel). Click one to switch. The one showing has its name next to its icon. Point at a button to see its name and the site it's on.
- Panels on the same site would share one icon, so each gets a letter tile instead: the first letter of its name, on a colour of its own.
- Click **⋯** at the top of the side panel, or right-click a panel's button, for **Back**, **Reload**, **Mobile site**, **Keep loaded**, **Open in new tab** and **Remove panel**. The menu's title is the site the panel is on now, such as `notes.example.com`, even after you follow a link inside it.
- Links that open a new tab or window open as tabs, not in the panel.
- The page keeps going while you switch tabs or panels, so a chat stays signed in and a video keeps playing.

## Mobile or desktop site

New panels ask for the site's mobile version, which fits a narrow panel better. Turn **Mobile site** off in the panel's **⋯** menu, or in Settings, to get the desktop version. In Mobile, the page is never wider than a large phone, even if you drag the side panel wider.

## Keep a panel's page loaded

A panel that's been hidden for 10 minutes lets its page go to save memory, and loads it again when you show it. Helm doesn't let a page go when:

- the panel is set to **Keep loaded**, in its **⋯** menu or in Settings, or
- you've typed into the page, such as a half-written note or message. Helm uses the same check that stops Chromium unloading a background tab with a form you've filled in. It only sees typing in the page's own fields, so a page that saves your work somewhere Helm can't see may still reload.

Turn on **Keep loaded** for a notes or chat panel you never want reloaded. Each kept panel keeps using memory while it's hidden.

## Keys for panels

The first nine panels have commands, **Web panel:** and the site's name, and **Add this page as a web panel** adds the current page. Run them from the command bar (<kbd>⌘E</kbd>) or give them keys in **Keyboard & commands** > **Shortcuts**. They have no keys to start with. A panel's command shows it, or hides the side panel if that panel is showing. The keys belong to the position, so moving a panel up moves it to that key.

## Change your panels

1. Press <kbd>⌘,</kbd> to open **Settings**, then click **Sidebar & tabs**.
2. Under **Web Panels**, use a panel's up and down arrows to change its place, **Mobile site** to switch versions, **Keep loaded** to keep its page while it's hidden, or **Remove** to delete it.
3. Turn off **Show web panels** to hide them all. Your list stays, and comes back when you turn it on again.

## Good to know

- A panel's page loads the first time you show it, not when Helm starts.
- A panel hidden for 10 minutes lets its page go to save memory, unless it's set to **Keep loaded** or you've typed into it. Showing it again loads the page where you left it.
- Each window has its own copy of a panel's page.
- Panels share the profile's sign-ins and cookies with your tabs.
- Only web pages (http and https) can be panels.
- When the side panel is too narrow for every button, the last panels drop off the top row until you widen it. Their commands and Settings still reach them.
- To move the side panel to the other edge of the window, see [[side-panel-position]].
