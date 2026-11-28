---
title: Crash reports
synonyms: crash reporting, send crash reports, stop crash reports, crash dialog, would you like to send a crash report, helm crashed, helm closed unexpectedly, crash logs, telemetry, diagnostics, usage statistics, helm://crashes
origin: helium
status: shipped
default: Off, with no setting to change it
helm: Helium asks after a crash whether to send a report. Helm has no crash server yet, so it turns reporting off and hides the setting.
pref: helium.crash_reporting.mode | integer | -1 | -1 = Disabled, 0 = Ask after a crash, 1 = Send automatically | local
related: helium-services
order: 61
source: patches/helm/core/settings-without-google.patch
source: chrome/browser/resources/settings/privacy_page/services_page.html:162
source: chrome/browser/resources/settings/privacy_page/services_page.ts
source: chrome/browser/crash_upload_list/helium_crash_reporting.h:10
source: chrome/browser/crash_upload_list/helium_crash_reporting.cc
source: chrome/browser/prefs/browser_prefs.cc:1731
source: patches/helm/privacy/crash-reports-off-by-default.patch
source: components/crash/core/app/crash_reporter_client.cc:156
source: chrome/browser/ui/startup/helium_crash_dialog_controller.cc:136
---

Helm doesn't keep or send crash reports, and it never asks you to. It has no crash server yet, so the **Crash reporting** row Helium shows under **Helm services** is hidden.

## Good to know

- If Helm crashes, it starts again normally, with no "Would you like to send a crash report?" box.
- The setting is still stored as `helium.crash_reporting.mode`, set to Disabled. Settings can't change it, and neither can agents.
- On a managed Mac, your administrator's policy can also turn crash uploads off.
