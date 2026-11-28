# Helm MCP latency

Run 2026-11-28T14-18-30 on the local dev Helm (component build with DCHECKs, so a release build is faster). Times are end to end through the MCP stdio transport: client → server → CDP → Helm and back. First connect, including launching Helm: 8.9 s.

| Fixture page (frames, shadow DOM, ~60 controls) | runs | median ms | p95 ms | min ms | output |
|---|---|---|---|---|---|
| snapshot (full) | 15 | 23 | 34 | 17 | 2,376 chars ≈ 594 tokens |
| snapshot (interactive) | 15 | 18 | 78 | 16 | 2,035 chars ≈ 509 tokens |
| snapshot (viewport) | 15 | 16 | 18 | 15 | 2,347 chars ≈ 587 tokens |
| snapshot diff | 15 | 17 | 26 | 15 | 89 chars ≈ 22 tokens |
| find text | 15 | 16 | 18 | 15 |  |
| click (ref) | 20 | 70 | 73 | 64 |  |
| click (selector) | 20 | 84 | 94 | 67 |  |
| fill | 20 | 60 | 62 | 58 |  |
| type 20 chars | 10 | 77 | 79 | 73 |  |
| press_key | 20 | 66 | 76 | 64 |  |
| select_option | 20 | 55 | 138 | 54 |  |
| evaluate | 20 | 1 | 31 | 1 |  |
| screenshot (viewport) | 10 | 61 | 71 | 47 |  |
| page_text | 10 | 1 | 1 | 1 |  |
| tabs_list | 10 | 1 | 2 | 1 |  |

| Real sites | runs | median ms | p95 ms | min ms | output |
|---|---|---|---|---|---|
| navigate https://news.ycombinator.com/ | 1 | 4838 | | | |
| snapshot news.ycombinator.com | 5 | 44 | 46 | 43 | 22,696 chars ≈ 5,674 tokens |
| snapshot interactive news.ycombinator.com | 5 | 45 | 48 | 45 | 13,956 chars ≈ 3,489 tokens |
| page_markdown news.ycombinator.com | 3 | 6 | 6 | 6 | 14,309 chars ≈ 3,577 tokens |
| navigate https://en.wikipedia.org/wiki/Sailing | 1 | 5128 | | | |
| snapshot en.wikipedia.org | 5 | 478 | 567 | 474 | 25,253 chars ≈ 6,313 tokens |
| snapshot interactive en.wikipedia.org | 5 | 468 | 475 | 466 | 25,207 chars ≈ 6,302 tokens |
| page_markdown en.wikipedia.org | 3 | 35 | 36 | 34 | 40,106 chars ≈ 10,027 tokens |
| navigate https://github.com/tanishqagg-dev/helm | 1 | 2464 | | | |
| snapshot github.com | 5 | 178 | 394 | 168 | 25,335 chars ≈ 6,334 tokens |
| snapshot interactive github.com | 5 | 160 | 175 | 120 | 17,564 chars ≈ 4,391 tokens |
| page_markdown github.com | 3 | 12 | 12 | 12 | 15,765 chars ≈ 3,941 tokens |

Token estimates use 4 characters per token.
