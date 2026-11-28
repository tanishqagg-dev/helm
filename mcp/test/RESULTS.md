# Helm MCP test results

Run 2026-11-28T20-53-36 against 65 tools on the dev Helm (fresh profile, own port). 58/58 scenarios passed.

| Scenario | Result | Time | Notes |
|---|---|---|---|
| launch and status | pass | 28.6 s | Helm pid 9538, port 51004 |
| tabs: open, list | pass | 11.7 s |  |
| snapshot: structure, frames, shadow DOM | pass | 0.5 s | full 2413 chars, interactive 2046, viewport 2384 |
| find | pass | 18.1 s | - button "Increment" [ref=e110] |
| click by ref, selector, point; double and right click | pass | 1.4 s |  |
| click errors: disabled, covered, force | pass | 2.1 s | button "Under the overlay" is covered by span#overlay, so a click would land there instead. |
| hover reveals a menu | pass | 1.0 s |  |
| fill, type, contenteditable, date, range | pass | 3.9 s |  |
| select, check, radio, switch | pass | 2.4 s |  |
| upload files through a file chooser button | pass | 0.9 s | Attached 2 files via file chooser (#pick). |
| press keys and shortcuts | pass | 2.3 s |  |
| clipboard copy and paste (user clipboard saved and restored) | pass | 31.7 s | clipboard restored |
| dialogs: alert, confirm, prompt, policy | pass | 1.8 s |  |
| drag: HTML5 and pointer | pass | 1.1 s | Dragged #dragme to #drop (HTML5 drag and drop). |
| refs survive a re-render | pass | 0.7 s | ref e715 kept |
| frames: same-origin and cross-origin (OOPIF) | pass | 1.1 s |  |
| shadow DOM, open and closed | pass | 1.0 s |  |
| scroll | pass | 1.4 s |  |
| snapshot diff | pass | 3.4 s | 4 changed lines: / +   - text: Clicks: 1 / +   - button "Increment" [focused] [ref=e893] |
| text, markdown, screenshots, PDF | pass | 13.8 s | Saved http://127.0.0.1:50864/article as a PDF: ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T20-53-36/article.pdf (61.2 KB, 1 pages). |
| navigation: back, forward, reload, wait_for | pass | 15.9 s |  |
| new tab from a link is reported | pass | 28.1 s | popup t3 |
| fill_form and submit | pass | 0.9 s |  |
| evaluate: expressions, functions, elements, worlds | pass | 16.1 s |  |
| init scripts | pass | 0.9 s |  |
| console logs | pass | 0.4 s |  |
| network log and bodies | pass | 0.6 s |  |
| network routes: block, fulfill, modify, rewrite headers | pass | 1.3 s |  |
| network conditions: headers, throttle, cache, auth, certs, CSP | pass | 1.2 s |  |
| emulation and permissions | pass | 1.0 s |  |
| cookies and storage | pass | 0.2 s |  |
| downloads | pass | 0.6 s | Finished: report.txt (1.7 KB) at ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T20-53-36/downloads/report.txt from 127.0.0.1:50864/download/report.txt. |
| tab management: focus, pin, mute, zoom, move, duplicate, group | pass | 28.7 s |  |
| windows: new, incognito, resize, close | pass | 2.7 s |  |
| prefs | pass | 29.2 s | 49 prefs starting with helium.: |
| helm look | pass | 0.3 s | Layout: vertical |
| search engines | pass | 0.0 s | 8 search engines (* = default): |
| history | pass | 0.0 s |  |
| bookmarks | pass | 0.0 s |  |
| extensions | pass | 30.1 s | service worker eval: undefined |
| clear browsing data | pass | 0.2 s |  |
| sessions: save and restore with storage | pass | 24.1 s | Saved session "helm-mcp-test": 2 tabs, 0 cookies, localStorage for 1 sites  |
| contexts: isolated cookies, proxy option | pass | 34.3 s | context tab t12 |
| logins: vault fill without revealing the password | pass | 16.6 s | Filled the sign-in form on 127.0.0.1 from the Helm MCP vault: username "testuser", password ••••••••••••. |
| webmcp: list and call a site tool | pass | 0.3 s | {  "content": [   {    "type": "text",    "text": "Added \"buy rope\"; 1 todos now."   }  ] } |
| fast path: plain-words targets, change reports, batch | pass | 5.0 s | 1. fill: Filled textbox "Bio" [e1971]. |
| find ranks plain words | pass | 0.5 s |  |
| extract: tables, lists, forms, meta | pass | 0.7 s |  |
| handoff waits for the person (simulated) | pass | 3.7 s |  |
| media: play, pause, mute, speed | pass | 0.9 s |  |
| clipboard read and write (user clipboard saved and restored) | pass | 0.8 s |  |
| recently closed tabs reopen | pass | 0.9 s |  |
| record a video with click markers | pass | 6.7 s | Recorded 2.0 s (117 frames) of t2: |
| pages that try to steer the agent are flagged | pass | 0.1 s |  |
| second agent: isolated server on the same Helm | pass | 13.8 s |  |
| streamable HTTP transport | pass | 1.1 s | 32 core tools over HTTP |
| browser_connect: attach by port, then back to the launched profile | pass | 0.1 s |  |
| browser_close quits the Helm it launched | pass | 1.4 s |  |

## Tool coverage

| Tool | Calls | OK | Median ms |
|---|---|---|---|
| browser_status | 5 | 5 | 186 |
| browser_connect | 2 | 2 | 69 |
| browser_close | 1 | 1 | 407 |
| navigate | 53 | 51 | 339 |
| go_back | 1 | 1 | 13078 |
| go_forward | 1 | 1 | 169 |
| reload | 4 | 4 | 267 |
| wait_for | 11 | 10 | 4 |
| tabs_list | 4 | 4 | 10 |
| tab_open | 9 | 9 | 11640 |
| tab_close | 6 | 6 | 120 |
| tab_focus | 2 | 2 | 115 |
| tab_update | 3 | 3 | 65 |
| tab_duplicate | 1 | 1 | 83 |
| tab_group | 2 | 2 | 122 |
| tab_ungroup | 1 | 1 | 14 |
| windows | 6 | 6 | 81 |
| snapshot | 23 | 23 | 33 |
| find | 6 | 6 | 28 |
| page_text | 9 | 9 | 5 |
| page_markdown | 1 | 1 | 15 |
| screenshot | 3 | 3 | 129 |
| pdf | 1 | 1 | 12823 |
| record | 2 | 2 | 4311 |
| click | 41 | 34 | 219 |
| hover | 1 | 1 | 387 |
| fill | 9 | 9 | 218 |
| type | 2 | 2 | 394 |
| press_key | 4 | 4 | 416 |
| select_option | 3 | 2 | 207 |
| check | 4 | 4 | 297 |
| fill_form | 1 | 1 | 638 |
| scroll | 5 | 5 | 181 |
| drag | 2 | 2 | 514 |
| upload_files | 2 | 2 | 270 |
| dialog | 5 | 5 | 252 |
| evaluate | 43 | 38 | 3 |
| init_scripts | 3 | 3 | 3 |
| console_logs | 2 | 2 | 6 |
| network_requests | 5 | 5 | 2 |
| network_route | 4 | 4 | 9 |
| network_routes | 3 | 3 | 6 |
| network_conditions | 6 | 6 | 5 |
| emulate | 2 | 2 | 46 |
| permissions | 2 | 2 | 4 |
| cookies | 10 | 10 | 2 |
| storage | 10 | 9 | 2 |
| downloads | 4 | 4 | 4 |
| prefs | 5 | 4 | 28 |
| helm_look | 5 | 5 | 35 |
| search_engines | 4 | 4 | 14 |
| history | 4 | 4 | 9 |
| bookmarks | 8 | 8 | 4 |
| extensions | 9 | 9 | 23 |
| clear_browsing_data | 1 | 1 | 237 |
| sessions | 4 | 4 | 22 |
| contexts | 5 | 5 | 33 |
| logins | 6 | 4 | 10 |
| webmcp | 2 | 2 | 153 |
| batch | 2 | 1 | 524 |
| extract | 4 | 4 | 16 |
| handoff | 2 | 1 | 1635 |
| media | 4 | 4 | 159 |
| clipboard | 2 | 2 | 42 |
| recently_closed | 2 | 2 | 564 |

Every tool was called successfully at least once.
