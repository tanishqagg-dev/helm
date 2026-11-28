# Helm MCP test results

Run 2026-11-28T19-54-55 against 65 tools on the dev Helm (fresh profile, own port). 56/58 scenarios passed.

| Scenario | Result | Time | Notes |
|---|---|---|---|
| launch and status | pass | 61.6 s | Helm pid 32584, port 63751 |
| tabs: open, list | **FAIL** | 34.8 s |  expected Helm MCP test bench in: |
| snapshot: structure, frames, shadow DOM | pass | 26.1 s | full 2411 chars, interactive 2044, viewport 2382 |
| find | pass | 3.2 s | - button "Increment" [ref=e108] |
| click by ref, selector, point; double and right click | pass | 21.7 s |  |
| click errors: disabled, covered, force | pass | 3.6 s | button "Under the overlay" is covered by span#overlay, so a click would land there instead. |
| hover reveals a menu | **FAIL** | 30.1 s | navigate home returned an error: Waiting for load timed out after 30000 ms |
| fill, type, contenteditable, date, range | pass | 15.1 s |  |
| select, check, radio, switch | pass | 22.9 s |  |
| upload files through a file chooser button | pass | 5.2 s | Attached 2 files via file chooser (#pick). |
| press keys and shortcuts | pass | 16.6 s |  |
| clipboard copy and paste (user clipboard saved and restored) | pass | 4.0 s | clipboard restored |
| dialogs: alert, confirm, prompt, policy | pass | 10.9 s |  |
| drag: HTML5 and pointer | pass | 4.5 s | Dragged #dragme to #drop (HTML5 drag and drop). |
| refs survive a re-render | pass | 11.8 s | ref e660 kept |
| frames: same-origin and cross-origin (OOPIF) | pass | 5.2 s |  |
| shadow DOM, open and closed | pass | 10.1 s |  |
| scroll | pass | 5.0 s |  |
| snapshot diff | pass | 8.1 s | 4 changed lines: / +   - text: Clicks: 1 / +   - button "Increment" [focused] [ref=e838] |
| text, markdown, screenshots, PDF | pass | 15.0 s | Saved http://127.0.0.1:63585/article as a PDF: ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T19-54-55/article.pdf (61.2 KB, 1 pages). |
| navigation: back, forward, reload, wait_for | pass | 21.8 s |  |
| new tab from a link is reported | pass | 30.6 s | popup t3 |
| fill_form and submit | pass | 1.1 s |  |
| evaluate: expressions, functions, elements, worlds | pass | 12.6 s |  |
| init scripts | pass | 22.1 s |  |
| console logs | pass | 10.9 s |  |
| network log and bodies | pass | 6.0 s |  |
| network routes: block, fulfill, modify, rewrite headers | pass | 5.7 s |  |
| network conditions: headers, throttle, cache, auth, certs, CSP | pass | 9.9 s |  |
| emulation and permissions | pass | 15.7 s |  |
| cookies and storage | pass | 0.4 s |  |
| downloads | pass | 5.8 s | Finished: report.txt (1.7 KB) at ~/Developer/helm-mcp.noindex/test-runs/2026-11-28T19-54-55/downloads/report.txt from 127.0.0.1:63585/download/report.txt. |
| tab management: focus, pin, mute, zoom, move, duplicate, group | pass | 13.0 s |  |
| windows: new, incognito, resize, close | pass | 5.1 s |  |
| prefs | pass | 10.4 s | 42 prefs starting with helium.: |
| helm look | pass | 0.2 s | Layout: vertical |
| search engines | pass | 0.9 s | 11 search engines (* = default): |
| history | pass | 0.0 s |  |
| bookmarks | pass | 0.1 s |  |
| extensions | pass | 21.3 s | service worker eval: undefined |
| clear browsing data | pass | 9.2 s |  |
| sessions: save and restore with storage | pass | 25.5 s | Saved session "helm-mcp-test": 2 tabs, 0 cookies, localStorage for 1 sites  |
| contexts: isolated cookies, proxy option | pass | 37.4 s | context tab t12 |
| logins: vault fill without revealing the password | pass | 24.6 s | Filled the sign-in form on 127.0.0.1 from the Helm MCP vault: username "testuser", password ••••••••••••. |
| webmcp: list and call a site tool | pass | 0.4 s | {  "content": [   {    "type": "text",    "text": "Added \"buy rope\"; 1 todos now."   }  ] } |
| fast path: plain-words targets, change reports, batch | pass | 5.7 s | 1. fill: Filled textbox "Bio" [e1912]. |
| find ranks plain words | pass | 0.7 s |  |
| extract: tables, lists, forms, meta | pass | 11.5 s |  |
| handoff waits for the person (simulated) | pass | 3.7 s |  |
| media: play, pause, mute, speed | pass | 8.4 s |  |
| clipboard read and write (user clipboard saved and restored) | pass | 0.7 s |  |
| recently closed tabs reopen | pass | 2.5 s |  |
| record a video with click markers | pass | 9.9 s | Recorded 1.8 s (89 frames) of t2: |
| pages that try to steer the agent are flagged | pass | 0.1 s |  |
| second agent: isolated server on the same Helm | pass | 10.5 s |  |
| streamable HTTP transport | pass | 1.1 s | 32 core tools over HTTP |
| browser_connect: attach by port, then back to the launched profile | pass | 0.1 s |  |
| browser_close quits the Helm it launched | pass | 1.4 s |  |

## Tool coverage

| Tool | Calls | OK | Median ms |
|---|---|---|---|
| browser_status | 4 | 4 | 198 |
| browser_connect | 2 | 2 | 65 |
| browser_close | 1 | 1 | 439 |
| navigate | 53 | 50 | 4063 |
| go_back | 1 | 1 | 18658 |
| go_forward | 1 | 1 | 241 |
| reload | 4 | 4 | 9485 |
| wait_for | 11 | 10 | 4 |
| tabs_list | 3 | 3 | 7 |
| tab_open | 9 | 9 | 9833 |
| tab_close | 6 | 6 | 127 |
| tab_focus | 2 | 2 | 166 |
| tab_update | 3 | 3 | 30 |
| tab_duplicate | 1 | 1 | 56 |
| tab_group | 2 | 2 | 40 |
| tab_ungroup | 1 | 1 | 13 |
| windows | 6 | 6 | 64 |
| snapshot | 21 | 21 | 55 |
| find | 5 | 5 | 59 |
| page_text | 9 | 9 | 7 |
| page_markdown | 1 | 1 | 11 |
| screenshot | 3 | 3 | 83 |
| pdf | 1 | 1 | 9728 |
| record | 2 | 2 | 1562 |
| click | 40 | 33 | 281 |
| hover | 0 | 0 | - |
| fill | 9 | 9 | 286 |
| type | 2 | 2 | 752 |
| press_key | 4 | 4 | 304 |
| select_option | 3 | 2 | 224 |
| check | 4 | 4 | 405 |
| fill_form | 1 | 1 | 692 |
| scroll | 5 | 5 | 159 |
| drag | 2 | 2 | 649 |
| upload_files | 2 | 2 | 296 |
| dialog | 5 | 5 | 288 |
| evaluate | 43 | 38 | 6 |
| init_scripts | 3 | 3 | 9 |
| console_logs | 2 | 2 | 5 |
| network_requests | 5 | 5 | 2 |
| network_route | 4 | 4 | 6 |
| network_routes | 3 | 3 | 7 |
| network_conditions | 6 | 6 | 4 |
| emulate | 2 | 2 | 49 |
| permissions | 2 | 2 | 8 |
| cookies | 10 | 10 | 9 |
| storage | 10 | 9 | 3 |
| downloads | 4 | 4 | 13 |
| prefs | 5 | 4 | 23 |
| helm_look | 5 | 5 | 28 |
| search_engines | 4 | 4 | 162 |
| history | 4 | 4 | 13 |
| bookmarks | 8 | 8 | 12 |
| extensions | 9 | 9 | 34 |
| clear_browsing_data | 1 | 1 | 9185 |
| sessions | 4 | 4 | 36 |
| contexts | 5 | 5 | 31 |
| logins | 6 | 4 | 12 |
| webmcp | 2 | 2 | 169 |
| batch | 2 | 1 | 692 |
| extract | 4 | 4 | 20 |
| handoff | 2 | 1 | 1642 |
| media | 4 | 4 | 157 |
| clipboard | 2 | 2 | 47 |
| recently_closed | 2 | 2 | 562 |

Not exercised successfully: hover
