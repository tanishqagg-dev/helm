---
title: Site notifications
synonyms: notifications, block notifications, stop notifications, turn off notifications, stop sites asking to send notifications, notification requests, notification popups, push notifications, web notifications, allow notifications for one site, unblock notifications, quiet notification requests, notification spam, show notifications permission, notification permission prompt, websites asking for notifications
origin: chromium
status: shipped
path: helm://settings/content/notifications
menu: Settings > Privacy and security > Site settings > Notifications
default: Sites can ask to send notifications, with Collapse unwanted requests (recommended)
pref: profile.content_settings.enable_quiet_permission_ui.notifications | boolean | false | true = Collapse all requests in the address bar
related: site-settings, site-settings-one-site, auto-remove-unused-permissions
order: 80
source: chrome/browser/resources/settings/site_settings/notifications_page.html
source: chrome/browser/resources/settings/route.ts:92
source: components/content_settings/core/browser/content_settings_registry.cc:158
source: chrome/browser/content_settings/generated_permission_prompting_behavior_pref.cc:112
source: chrome/browser/permissions/quiet_notification_permission_ui_state.cc:17
source: chrome/browser/notifications/mac/notification_platform_bridge_mac.cc
---

Controls whether websites can ask to show you notifications, such as new messages or breaking news. By default sites can ask, and Helm decides how loudly to show each request.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Notifications**.
5. Under **Default behavior**, pick **Sites can ask to send notifications** or **Don't allow sites to send notifications**.
6. If sites can ask, pick how requests appear under **How to show requests**:
   - **Collapse all requests in the address bar**
   - **Collapse unwanted requests (recommended)**
   - **Expand all requests**

## Allow or block one site

1. On the **Notifications** page, under **Customized behaviors**, click **Add** next to **Allowed to send notifications** or **Not allowed to send notifications**.
2. Type the site, such as `https://example.com`.
3. Click **Add**.

Or open the site, click the site information icon at the left of the address bar, and turn **Notifications** on or off. See [[site-settings-one-site]].

## Good to know

- To change a site already in a list, click the three-dot button next to it and pick **Allow**, **Block**, **Edit** or **Remove**.
- Helm hands notifications to macOS, so macOS must allow them too. If allowed sites stay silent, check **System Settings** > **Notifications** > **Helm**.
