# ram-flags campaign notes

- 2026-12-01 21:05-21:06: the browser chat ran a small out/Default build (6 steps, ~23 s compile, then a link)
  just after flag2 (longmem 30 tabs, helm vs helm+mczl) started at 21:04:48. Run #0 sat in the load
  gate until 21:09:52 and only then loaded its tabs, so the build overlapped no sample.
- share12-repeat (flag run #4, threshold 2 vs 5): no sharing happened in either arm, because
  ProcessPerSiteForDSE (on by default on desktop) limits ProcessPerSiteUpToMainFrameThreshold to the
  default search engine. Rerun as step 4b (share-all) with that feature disabled.
