# Regular jobs: step by step vs fast

Run 2026-11-28T19-53-48 on the dev Helm. "Step by step" is how browser agents usually work: look at the page, act by ref, look again, one tool call each. "Fast" uses plain-words targets, the change report every action returns, and batch.

Every tool call is one model turn. The estimate adds 4 s per turn (a typical Claude Code turn for short outputs; set HELM_MCP_TURN_SECONDS to change it) to the measured server time.

| Job | Tool calls | Server time | Tokens returned (≈) | Estimated total | Done right |
|---|---|---|---|---|---|
| Fill and submit a sign-up form (5 fields) | 9 → **1** | 0.70 s → 1.08 s | 342 → 180 | 37 s → **5 s** (7.2×) | yes |
| Sign in (username, password, button) | 6 → **1** | 0.41 s → 0.49 s | 157 → 93 | 24 s → **4 s** (5.4×) | yes |
| Add to cart and check the cart count | 4 → **2** | 0.18 s → 0.29 s | 313 → 78 | 16 s → **8 s** (2.0×) | yes |
| Read a price table into data | 2 → **1** | 0.07 s → 0.06 s | 160 → 77 | 8 s → **4 s** (2.0×) | yes |
| Open an article and read it | 3 → **1** | 0.13 s → 0.05 s | 326 → 141 | 12 s → **4 s** (3.0×) | yes |

All jobs: 24 → 6 tool calls, about 97 s → 26 s (3.8× faster).
