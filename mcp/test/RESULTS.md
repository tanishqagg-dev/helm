# Helm MCP test results

Run 2026-11-29T09-35-09 against 65 tools on the dev Helm (fresh profile, own port). 61/61 scenarios passed.

| Scenario | Result | Time | Notes |
|---|---|---|---|
| launch and status | pass | 9.1 s | Helm pid 79818, port 62198, navigator.webdriver false |
| tabs: open, list | pass | 4.9 s |  |
| snapshot: structure, frames, shadow DOM | pass | 5.0 s | full 2413 chars, interactive 2046, viewport 2384 |
| find | pass | 0.3 s | - button "Increment" [ref=e110] |
| click by ref, selector, point; double and right click | pass | 1.4 s |  |
| click errors: disabled, covered, force | pass | 2.0 s | button "Under the overlay" is covered by span#overlay, so a click would land there instead. |
| hover reveals a menu | pass | 0.9 s |  |
| fill, type, contenteditable, date, range | pass | 1.6 s |  |
| select, check, radio, switch | pass | 1.7 s |  |
| upload files through a file chooser button | pass | 0.8 s | Attached 2 files via file chooser (#pick). |
| press keys and shortcuts | pass | 0.9 s |  |
| clipboard copy and paste (user clipboard saved and restored) | pass | 1.5 s | clipboard restored |
| dialogs: alert, confirm, prompt, policy | pass | 1.4 s |  |
| drag: HTML5 and pointer | pass | 1.1 s | Dragged #dragme to #drop (HTML5 drag and drop). |
| refs survive a re-render | pass | 0.6 s | ref e715 kept |
| frames: same-origin and cross-origin (OOPIF) | pass | 1.5 s |  |
| shadow DOM, open and closed | pass | 0.7 s |  |
| scroll | pass | 1.1 s |  |
| snapshot diff | pass | 0.4 s | 4 changed lines: / +   - text: Clicks: 1 / +   - button "Increment" [focused] [ref=e893] |
| text, markdown, screenshots, PDF | pass | 4.4 s | Saved http://127.0.0.1:62196/article as a PDF: ~/Developer/helm-mcp.noindex/test-runs/2026-11-29T09-35-09/article.pdf (61.2 KB, 1 pages). |
| navigation: back, forward, reload, wait_for | pass | 2.5 s |  |
| new tab from a link is reported | pass | 8.6 s | popup t4 |
| fill_form and submit | pass | 0.5 s |  |
| evaluate: expressions, functions, elements, worlds | pass | 2.5 s |  |
| init scripts | pass | 0.6 s |  |
| console logs | pass | 0.3 s |  |
| network log and bodies | pass | 0.5 s |  |
| network routes: block, fulfill, modify, rewrite headers | pass | 1.0 s |  |
| network conditions: headers, throttle, cache, auth, certs, CSP | pass | 0.8 s |  |
| emulation and permissions | pass | 0.7 s |  |
| cookies and storage | pass | 0.1 s |  |
| downloads | pass | 0.5 s | Finished: report.txt (1.7 KB) at ~/Developer/helm-mcp.noindex/test-runs/2026-11-29T09-35-09/downloads/report.txt from 127.0.0.1:62196/download/report.txt. |
| tab management: focus, pin, mute, zoom, move, duplicate, group | pass | 4.3 s |  |
| windows: new, incognito, resize, close | pass | 0.3 s |  |
| prefs | pass | 3.7 s | 100 prefs starting with helium.: |
| helm look | pass | 0.3 s | Layout: vertical (compact sidebar) |
| search engines | pass | 0.0 s | 8 search engines (* = default): |
| history | pass | 0.0 s |  |
| bookmarks | pass | 0.0 s |  |
| extensions | pass | 3.9 s | service worker eval: undefined |
| clear browsing data | pass | 0.0 s |  |
| sessions: save and restore with storage | pass | 14.8 s | Saved session "helm-mcp-test": 3 tabs, 0 cookies, localStorage for 1 sites  |
| contexts: isolated cookies, proxy option | pass | 9.1 s | context tab t14 |
| logins: vault fill without revealing the password | pass | 8.9 s | Filled the sign-in form on 127.0.0.1 from the Helm MCP vault: username "testuser", password ••••••••••••. |
| logins: two-step sign-in with a 2FA code from the vault | pass | 1.3 s | Signed in to 127.0.0.1 from the Helm MCP vault: username "stepuser", password ••••••••••••, 2FA code from the vault. |
| logins: hands "tap Yes on your phone" to the person | pass | 3.8 s | Signed in to 127.0.0.1 from the Helm MCP vault: username "phoneuser", password ••••••••••••, you finished the "check your phone" step. |
| FedCM: browser sign-in prompts can be answered | pass | 3.9 s | account chosen through FedCm.selectAccount |
| webmcp: list and call a site tool | pass | 0.3 s | {  "content": [   {    "type": "text",    "text": "Added \"buy rope\"; 1 todos now."   }  ] } |
| fast path: plain-words targets, change reports, batch | pass | 4.6 s | 1. fill: Filled textbox "Bio" [e1974]. |
| find ranks plain words | pass | 0.3 s |  |
| extract: tables, lists, forms, meta | pass | 0.3 s |  |
| handoff waits for the person (simulated) | pass | 3.3 s |  |
| media: play, pause, mute, speed | pass | 0.7 s |  |
| clipboard read and write (user clipboard saved and restored) | pass | 0.2 s |  |
| recently closed tabs reopen | pass | 0.8 s |  |
| record a video with click markers | pass | 2.6 s | Recorded 1.7 s (102 frames) of t3: |
| pages that try to steer the agent are flagged | pass | 0.0 s |  |
| second agent: isolated server on the same Helm | pass | 4.1 s |  |
| streamable HTTP transport | pass | 0.9 s | 32 core tools over HTTP |
| browser_connect: attach by port, then back to the launched profile | pass | 0.0 s |  |
| browser_close quits the Helm it launched | pass | 1.2 s |  |

## Tool coverage

| Tool | Calls | OK | Median ms |
|---|---|---|---|
| browser_status | 5 | 5 | 83 |
| browser_connect | 2 | 2 | 24 |
| browser_close | 1 | 1 | 203 |
| navigate | 57 | 55 | 248 |
| go_back | 1 | 1 | 249 |
| go_forward | 1 | 1 | 137 |
| reload | 4 | 4 | 172 |
| wait_for | 12 | 11 | 2 |
| tabs_list | 4 | 4 | 9 |
| tab_open | 10 | 10 | 3871 |
| tab_close | 6 | 6 | 103 |
| tab_focus | 2 | 2 | 30 |
| tab_update | 3 | 3 | 12 |
| tab_duplicate | 1 | 1 | 29 |
| tab_group | 2 | 2 | 23 |
| tab_ungroup | 1 | 1 | 7 |
| windows | 6 | 6 | 32 |
| snapshot | 23 | 23 | 14 |
| find | 6 | 6 | 14 |
| page_text | 9 | 9 | 3 |
| page_markdown | 1 | 1 | 6 |
| screenshot | 3 | 3 | 53 |
| pdf | 1 | 1 | 3843 |
| record | 2 | 2 | 673 |
| click | 42 | 35 | 192 |
| hover | 1 | 1 | 366 |
| fill | 9 | 9 | 180 |
| type | 2 | 2 | 250 |
| press_key | 4 | 4 | 264 |
| select_option | 3 | 2 | 185 |
| check | 4 | 4 | 247 |
| fill_form | 1 | 1 | 375 |
| scroll | 5 | 5 | 155 |
| drag | 2 | 2 | 575 |
| upload_files | 2 | 2 | 307 |
| dialog | 7 | 7 | 228 |
| evaluate | 44 | 39 | 2 |
| init_scripts | 3 | 3 | 1 |
| console_logs | 2 | 2 | 1 |
| network_requests | 5 | 5 | 1 |
| network_route | 4 | 4 | 2 |
| network_routes | 3 | 3 | 2 |
| network_conditions | 6 | 6 | 1 |
| emulate | 2 | 2 | 11 |
| permissions | 2 | 2 | 1 |
| cookies | 10 | 10 | 1 |
| storage | 10 | 9 | 1 |
| downloads | 4 | 4 | 1 |
| prefs | 5 | 4 | 2 |
| helm_look | 5 | 5 | 11 |
| search_engines | 4 | 4 | 6 |
| history | 4 | 4 | 4 |
| bookmarks | 8 | 8 | 2 |
| extensions | 9 | 9 | 7 |
| clear_browsing_data | 1 | 1 | 37 |
| sessions | 4 | 4 | 9 |
| contexts | 5 | 5 | 6 |
| handoff | 2 | 1 | 1532 |
| media | 4 | 4 | 153 |
| clipboard | 2 | 2 | 10 |
| recently_closed | 2 | 2 | 518 |
| logins | 9 | 7 | 3 |
| webmcp | 2 | 2 | 153 |
| batch | 2 | 1 | 463 |
| extract | 4 | 4 | 5 |

Every tool was called successfully at least once.
