# Helm MCP test results

Run 2026-11-28T14-16-10 against 58 tools on the dev Helm (fresh profile, own port). 49/49 scenarios passed.

| Scenario | Result | Time | Notes |
|---|---|---|---|
| launch and status | pass | 8.4 s | Helm pid 78530, port 59205 |
| tabs: open, list | pass | 3.6 s |  |
| snapshot: structure, frames, shadow DOM | pass | 0.1 s | full 2376 chars, interactive 2035, viewport 2347 |
| find | pass | 0.1 s | - button "Increment" [ref=e58] |
| click by ref, selector, point; double and right click | pass | 0.6 s |  |
| click errors: disabled, covered, force | pass | 14.7 s | button "Under the overlay" is covered by span#overlay, so a click would land there instead. |
| hover reveals a menu | pass | 0.4 s |  |
| fill, type, contenteditable, date, range | pass | 0.5 s |  |
| select, check, radio, switch | pass | 0.7 s |  |
| upload files through a file chooser button | pass | 0.2 s | Attached 2 files via file chooser (#pick). |
| press keys and shortcuts | pass | 0.3 s |  |
| clipboard copy and paste (user clipboard saved and restored) | pass | 0.5 s | clipboard restored |
| dialogs: alert, confirm, prompt, policy | pass | 0.7 s |  |
| drag: HTML5 and pointer | pass | 0.5 s | Dragged #dragme to #drop (HTML5 drag and drop). |
| refs survive a re-render | pass | 0.3 s | ref e403 kept |
| frames: same-origin and cross-origin (OOPIF) | pass | 0.3 s |  |
| shadow DOM, open and closed | pass | 0.3 s |  |
| scroll | pass | 0.9 s |  |
| snapshot diff | pass | 0.2 s | 4 changed lines: / +   - text: Clicks: 1 / +   - button "Increment" [focused] [ref=e529] |
| text, markdown, screenshots, PDF | pass | 2.6 s | Saved http://127.0.0.1:59198/article as a PDF: ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T14-16-10/article.pdf (61.2 KB, 1 pages). |
| navigation: back, forward, reload, wait_for | pass | 1.4 s |  |
| new tab from a link is reported | pass | 6.3 s | popup t3 |
| fill_form and submit | pass | 0.4 s |  |
| evaluate: expressions, functions, elements, worlds | pass | 0.1 s |  |
| init scripts | pass | 0.1 s |  |
| console logs | pass | 0.1 s |  |
| network log and bodies | pass | 0.1 s |  |
| network routes: block, fulfill, modify, rewrite headers | pass | 0.3 s |  |
| network conditions: headers, throttle, cache, auth, certs, CSP | pass | 0.2 s |  |
| emulation and permissions | pass | 0.3 s |  |
| cookies and storage | pass | 0.0 s |  |
| downloads | pass | 0.2 s | Finished: report.txt (1.7 KB) at ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T14-16-10/downloads/report.txt from 127.0.0.1:59198/download/report.txt. |
| tab management: focus, pin, mute, zoom, move, duplicate, group | pass | 3.6 s |  |
| windows: new, incognito, resize, close | pass | 0.3 s |  |
| prefs | pass | 3.2 s | 42 prefs starting with helium.: |
| helm look | pass | 0.2 s | Layout: vertical |
| search engines | pass | 0.3 s | 11 search engines (* = default): |
| history | pass | 0.0 s |  |
| bookmarks | pass | 0.0 s |  |
| extensions | pass | 5.7 s | service worker eval: undefined |
| clear browsing data | pass | 0.0 s |  |
| sessions: save and restore with storage | pass | 5.7 s | Saved session "helm-mcp-test": 2 tabs, 0 cookies, localStorage for 1 sites  |
| contexts: isolated cookies, proxy option | pass | 9.4 s | context tab t12 |
| logins: vault fill without revealing the password | pass | 12.0 s | Filled the sign-in form on 127.0.0.1 from the Helm MCP vault: username "testuser", password ••••••••••••. |
| webmcp: list and call a site tool | pass | 0.2 s | {  "content": [   {    "type": "text",    "text": "Added \"buy rope\"; 1 todos now."   }  ] } |
| second agent: isolated server on the same Helm | pass | 6.3 s |  |
| streamable HTTP transport | pass | 1.0 s | 29 core tools over HTTP |
| browser_connect: attach by port, then back to the launched profile | pass | 0.0 s |  |
| browser_close quits the Helm it launched | pass | 3.0 s |  |

## Tool coverage

| Tool | Calls | OK | Median ms |
|---|---|---|---|
| browser_status | 3 | 3 | 153 |
| browser_connect | 2 | 2 | 31 |
| browser_close | 1 | 1 | 2 |
| navigate | 43 | 41 | 48 |
| go_back | 1 | 1 | 31 |
| go_forward | 1 | 1 | 30 |
| reload | 4 | 4 | 8 |
| wait_for | 11 | 10 | 1 |
| tabs_list | 4 | 4 | 9 |
| tab_open | 8 | 8 | 4215 |
| tab_close | 4 | 4 | 107 |
| tab_focus | 1 | 1 | 34 |
| tab_update | 3 | 3 | 5 |
| tab_duplicate | 1 | 1 | 24 |
| tab_group | 2 | 2 | 19 |
| tab_ungroup | 1 | 1 | 7 |
| windows | 6 | 6 | 35 |
| snapshot | 23 | 23 | 18 |
| find | 4 | 4 | 28 |
| page_text | 8 | 8 | 5 |
| page_markdown | 1 | 1 | 17 |
| screenshot | 3 | 3 | 68 |
| pdf | 1 | 1 | 2259 |
| click | 34 | 29 | 81 |
| hover | 1 | 1 | 244 |
| fill | 8 | 8 | 59 |
| type | 2 | 2 | 85 |
| press_key | 4 | 4 | 84 |
| select_option | 3 | 2 | 55 |
| check | 4 | 4 | 118 |
| fill_form | 1 | 1 | 287 |
| scroll | 5 | 5 | 154 |
| drag | 2 | 2 | 352 |
| upload_files | 2 | 2 | 85 |
| dialog | 5 | 5 | 101 |
| evaluate | 41 | 36 | 1 |
| init_scripts | 3 | 3 | 3 |
| console_logs | 2 | 2 | 1 |
| network_requests | 5 | 5 | 1 |
| network_route | 4 | 4 | 2 |
| network_routes | 3 | 3 | 1 |
| network_conditions | 6 | 6 | 1 |
| emulate | 2 | 2 | 10 |
| permissions | 2 | 2 | 1 |
| cookies | 10 | 10 | 3 |
| storage | 10 | 9 | 1 |
| downloads | 4 | 4 | 4 |
| prefs | 5 | 4 | 8 |
| helm_look | 5 | 5 | 11 |
| search_engines | 4 | 4 | 36 |
| history | 4 | 4 | 3 |
| bookmarks | 8 | 8 | 1 |
| extensions | 9 | 9 | 10 |
| clear_browsing_data | 1 | 1 | 32 |
| sessions | 4 | 4 | 8 |
| contexts | 5 | 5 | 7 |
| logins | 6 | 4 | 2 |
| webmcp | 2 | 2 | 155 |

Every tool was called successfully at least once.
