---
title: Third-party sign-in
synonyms: sign in with google, sign in with, fedcm, federated sign-in, identity provider prompts, one tap sign in, block sign-in prompts, sign-in popup, login with another account, third party login
origin: chromium
status: shipped
path: helm://settings/content/federatedIdentityApi
menu: Settings > Privacy and security > Site settings > Additional content settings > Third-party sign-in
default: Sites can show sign-in prompts from identity services
helm: Helm, like Helium, never shows the sign-in bubble that sites open by themselves. Chrome does. Sign-in you start with a site's button still opens its window.
related: third-party-cookies, site-settings
order: 92
source: chrome/browser/resources/settings/site_settings/federated_identity_api_page.html
source: chrome/browser/resources/settings/route.ts:111
source: components/content_settings/core/browser/content_settings_registry.cc:614
source: content/public/common/content_features.cc:425
source: helium-chromium/patches/helium/core/disable-fedcm-bubble.patch
source: chrome/browser/ui/views/webid/fedcm_account_selection_view_desktop.cc:1375
---

Controls whether sites can show sign-in prompts from identity services, letting you sign in to a site with an account you have elsewhere. It's allowed by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **Third-party sign-in**.
6. Under **Default behavior**, pick **Sites can show sign-in prompts from identity services** or **Block sign-in prompts from identity services**.

## Allow or block one site

1. On the **Third-party sign-in** page, under **Customized behaviors**, click **Add** next to **Allowed to show third-party sign-in prompts** or **Not allowed to show third-party sign-in prompts**.
2. Type the site and click **Add**.

## Good to know

- Some sites offer to sign you in as soon as the page loads. Helm hides that offer. Click the site's sign-in button instead, and the sign-in window opens as usual.
