70-minute memory run (10 tabs, Helium and the 2026-11-29 Helm build side by side) taken while the
harness still had a DevTools session attached to every tab. Chrome never discards such a tab
(chrome://discards: "Tab is currently using DevTools"), so Helm's 1-hour Memory Saver could not
fire, and neither browser discarded anything. Not used. `longmem` now detaches from every tab
after the visits (suite.detach_all).
