# ram-headroom2 (2026-12-02 03:41-04:01): no usable result

Every arm, including no browser, reports "model fits 0 GiB": at the 4 GiB starting size only
10-21% (browsers) or 48-64% (no browser) of the model stayed resident. The Mac was out of memory
before each arm started: 5 GB already in swap, the compressor holding 7.5-15 GB, 120 MB free with
a browser open and 2.8 GB without. That was left over from the 30-tab memory runs just before
(flag step 3x ended 34 s earlier), not from the browsers under test. Rerun with a gate that waits
for free memory to recover before each arm, starting at 1 GiB.
