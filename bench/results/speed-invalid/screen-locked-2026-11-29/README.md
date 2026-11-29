Runs taken after the Mac locked its screen at about 05:24 IST on 2026-11-29 (display sleep after
120 min idle, IOConsoleLocked = true). macOS stops compositing app windows then, so pages don't
paint: every Speedometer run hung (Helium too) and GPU work dropped for reasons unrelated to the
browser. Kept for the record; not used in any table. The harness now waits for an unlocked,
awake screen before every run (suite.py gate, hb.screen_state).
