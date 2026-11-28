---
title: Crash reports
synonyms: crash reporting, send crash reports, stop crash reports, crash dialog, would you like to send a crash report, helm crashed, helm closed unexpectedly, crash logs, telemetry, diagnostics, usage statistics, helm://crashes
origin: helium
status: shipped
path: helm://settings/privacy/services
menu: Settings > Privacy and security > Helm services > Crash reporting
default: Disabled
helm: Helm sets crash reporting to Disabled. Helium asks after a crash. Helm also has no crash server yet, so no option sends a report anywhere.
pref: helium.crash_reporting.mode | integer | -1 | -1 = Disabled, 0 = Ask after a crash, 1 = Send automatically | local
related: helium-services
order: 61
source: chrome/browser/resources/settings/privacy_page/services_page.html:162
source: chrome/browser/resources/settings/privacy_page/services_page.ts
source: chrome/browser/crash_upload_list/helium_crash_reporting.h:10
source: chrome/browser/crash_upload_list/helium_crash_reporting.cc
source: chrome/browser/prefs/browser_prefs.cc:1731
source: patches/helm/privacy/crash-reports-off-by-default.patch
source: components/crash/core/app/crash_reporter_client.cc:156
source: chrome/browser/ui/startup/helium_crash_dialog_controller.cc:136
---

Chooses whether Helm keeps crash reports and asks to send them. Helm ships with it set to **Disabled**, and it has no crash server yet, so reports never leave your Mac.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Helm services**.
4. Next to **Crash reporting**, pick **Disabled**, **Ask after a crash** or **Send automatically**.

## Good to know

- **Disabled** deletes any reports that are waiting to be sent.
- With **Ask after a crash**, the next launch after a crash shows "Would you like to send a crash report?" with **Send Report**, **No Thanks** and **Don't Ask Again**. **Don't Ask Again** switches the setting to **Disabled**.
- Helm's crash upload address is empty for now. Neither **Send automatically** nor the box's **Send Report** button uploads anything. Reports that Helm keeps stay on your Mac and are listed at `helm://crashes`.
- This menu works even before you finish setting up [[helium-services]].
- On a managed Mac, your administrator's policy can turn crash uploads off and lock the menu.
