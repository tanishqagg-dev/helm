# Helm MCP latency

Run 2026-11-28T21-00-17 on the local dev Helm (component build with DCHECKs, so a release build is faster). Times are end to end through the MCP stdio transport: client → server → CDP → Helm and back. First connect, including launching Helm: 47.0 s. The Mac's load average was about 45–68 during this run (Chromium builds in other chats); on a quiet Mac the same snapshots took 11 ms (test page), 29 ms (Hacker News) and 105 ms (GitHub).

| Fixture page (frames, shadow DOM, ~60 controls) | runs | median ms | p95 ms | min ms | output |
|---|---|---|---|---|---|
| snapshot (full) | 15 | 49 | 112 | 23 | 2,399 chars ≈ 600 tokens |
| snapshot (interactive) | 15 | 32 | 74 | 24 | 2,035 chars ≈ 509 tokens |
| snapshot (viewport) | 15 | 43 | 81 | 29 | 2,370 chars ≈ 593 tokens |
| snapshot diff | 15 | 29 | 74 | 24 | 85 chars ≈ 21 tokens |
| find text | 15 | 45 | 421 | 25 |  |
| click (ref, no report) | 20 | 125 | 184 | 84 |  |
| click (ref) + change report | 20 | 240 | 303 | 200 | 120 chars ≈ 30 tokens |
| click (plain-words target) + change report | 20 | 276 | 418 | 228 | 120 chars ≈ 30 tokens |
| click (selector, no report) | 20 | 107 | 281 | 82 |  |
| fill (no report) | 20 | 96 | 165 | 72 |  |
| type 20 chars (no report) | 10 | 318 | 400 | 198 |  |
| press_key (no report) | 20 | 82 | 152 | 71 |  |
| select_option (no report) | 20 | 58 | 93 | 56 |  |
| batch: 3 fills + click | 10 | 663 | 1067 | 488 | 231 chars ≈ 58 tokens |
| extract (auto) | 10 | 12 | 14 | 7 | 928 chars ≈ 232 tokens |
| evaluate | 20 | 3 | 33 | 2 |  |
| screenshot (viewport) | 10 | 161 | 184 | 149 |  |
| page_text | 10 | 7 | 16 | 4 |  |
| tabs_list | 10 | 10 | 17 | 5 |  |

| Real sites | runs | median ms | p95 ms | min ms | output |
|---|---|---|---|---|---|
| navigate https://news.ycombinator.com/ | 1 | 3230 | | | |
| snapshot news.ycombinator.com | 5 | 199 | 396 | 137 | 13,998 chars ≈ 3,500 tokens |
| snapshot interactive news.ycombinator.com | 5 | 104 | 197 | 89 | 13,841 chars ≈ 3,460 tokens |
| page_markdown news.ycombinator.com | 3 | 24 | 32 | 23 | 14,213 chars ≈ 3,553 tokens |
| navigate https://en.wikipedia.org/wiki/Sailing | 1 | 31558 | | | |
| snapshot en.wikipedia.org | 5 | 786 | 838 | 743 | 25,362 chars ≈ 6,341 tokens |
| snapshot interactive en.wikipedia.org | 5 | 759 | 779 | 730 | 25,196 chars ≈ 6,299 tokens |
| page_markdown en.wikipedia.org | 3 | 94 | 124 | 86 | 40,106 chars ≈ 10,027 tokens |
| navigate https://github.com/tanishqagg-dev/helm | 1 | 3287 | | | |
| snapshot github.com | 5 | 284 | 706 | 198 | 17,762 chars ≈ 4,441 tokens |
| snapshot interactive github.com | 5 | 190 | 217 | 165 | 17,366 chars ≈ 4,342 tokens |
| page_markdown github.com | 3 | 27 | 52 | 26 | 16,175 chars ≈ 4,044 tokens |

Token estimates use 4 characters per token.
