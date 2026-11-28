# Writing Helm docs pages

Every page is one Markdown file in `content/<section>/<id>.md`. The file name
is the page id, which is also its URL (`pages/<id>.html`) and the name other
pages use to link to it. Run `python3 build.py` after any change; it rebuilds
the site and checks every pref name against the Chromium tree.

## A page

```markdown
---
title: Vertical tabs
synonyms: sidebar tabs, tabs on the side, side tabs, tab sidebar, arc style
origin: helium
status: shipped
path: helm://settings/appearance
menu: Settings > Appearance and behavior > Layout > Vertical
default: Vertical
helm: Helm starts with vertical tabs. Helium and Chrome put tabs on top.
pref: helium.browser.layout | integer | 2 | 0 = Classic, 1 = Compact, 2 = Vertical, 3 = Dynamic
related: compact-sidebar, vertical-tabs-on-right, expand-tabs-on-hover
source: chrome/browser/resources/settings/appearance_page/appearance_layout_page.html.ts
source: chrome/browser/ui/tabs/tab_strip_prefs.cc:40
---

Your tabs sit in a sidebar on the left of the window instead of in a row
along the top. The sidebar also holds pinned tabs and tab groups.

## Steps

1. Open **Settings** with <kbd>⌘,</kbd>.
2. Click **Appearance and behavior**.
3. Under **Layout**, pick **Vertical**.

## Good to know

- Drag the sidebar's edge to change its width.
```

## Front matter

One `key: value` per line between the `---` lines. Keys marked "repeat" may
appear more than once.

| Key | Required | What it holds |
|---|---|---|
| `title` | yes | What a person calls the thing, in sentence case. "Vertical tabs", not "Browser layout". |
| `synonyms` | yes | Comma-separated words people might type instead: slang, other browsers' names, the opposite wish ("turn off X"). Search matches these. |
| `kind` | no | `setting` (default), `task` (a "How do I" page), `feature`, `shortcuts`, `troubleshooting`, `reference`. |
| `origin` | yes | Who built it: `helm`, `helium` or `chromium`. |
| `status` | yes | `shipped` or `coming-soon`. Coming-soon pages say what is planned and nothing more. |
| `path` | for settings | The page that holds the setting, as Helm shows it: `helm://settings/...`. Repeat for several. |
| `menu` | for settings | The click path, with `>` between steps, starting from where the user starts (`Settings`, the `Helm` menu, the `⋮` menu, the new tab page). Use the exact on-screen labels. |
| `default` | for settings | The default in Helm, in words. |
| `helm` | no | One sentence on how Helm differs from Chrome or Helium here. Shown as a note. |
| `pref` | no, repeat | `name \| type \| default \| values \| scope`. Type is what the tree registers: `boolean`, `integer`, `string`, `list`, `dictionary`, `double`, `filepath`, `time` or `int64` (`tools/tree_prefs.py <name>` shows it). Default as stored (`true`, `2`, `"glow"`). Values explains what each value means. Scope is `profile` (the default) or `local` for browser-wide Local State prefs. Leave trailing fields out if empty. |
| `related` | no | Comma-separated page ids. |
| `source` | yes | A file (optionally `:line`) in the Chromium tree or the Helm repo that proves the page. Repeat. Not shown to readers; `build.py --check` verifies them. |
| `order` | no | A number to sort pages inside their section (default 100, lower first). |

## Body

- The first paragraph says what the setting does, in one or two sentences. It
  is also the search result's description, so make it stand alone.
- `## Steps` is a numbered list of clicks. Bold every on-screen label exactly
  as Helm shows it (`**Appearance**`). One action per step.
- `## Good to know` (optional) holds caveats, interactions with other settings,
  and anything Helm does differently.
- Link to another page with `[[page-id]]` or `[[page-id|link text]]`.
- Write keys as `<kbd>⌘⇧T</kbd>`. The site draws each key as its own keycap.
- Plain Markdown otherwise: `**bold**`, `*italic*`, `` `code` ``, links,
  lists, `###` subheadings and pipe tables.

### Shortcut tables

A fenced block named `shortcuts` becomes a table where every row is its own
search result:

````markdown
```shortcuts
⌘T | Open a new tab | File > New Tab
⌘⇧T | Reopen the last closed tab | File > Reopen Closed Tab | Also brings back closed windows
```
````

Columns: keys, action, where it lives in the menu bar (or `-`), notes.

## Voice

- Say what it does. "Puts your tabs in a sidebar", not "a powerful way to
  organise your workflow".
- Plain words, short sentences, active voice, second person.
- No em dashes. Use a full stop or a comma.
- Sentence case for titles and headings. Straight quotes.
- No marketing words: seamless, powerful, effortless, robust, elevate.
- If a fact isn't in the source, leave it out or mark the page `coming-soon`.

## Adding a feature that just landed

1. Copy the closest page in the same section and rename it to the new id.
2. Fill the front matter from the patch: the pref name, its type and default,
   the settings path, and the source file.
3. Change `status:` from `coming-soon` to `shipped` if a placeholder already
   exists.
4. Run `python3 build.py`. Fix anything it reports.

## Sections

`content/sections.txt` lists the sections in order: `folder | title |
description`. A new folder needs a line there.
