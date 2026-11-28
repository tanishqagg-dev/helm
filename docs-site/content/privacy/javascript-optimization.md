---
title: JavaScript optimization (V8 JIT)
synonyms: JIT, V8 optimizer, javascript jit, disable jit, turn off javascript optimizer, javascript optimization and security, harden helm, lockdown mode, security over speed, block optimizer on unfamiliar sites
origin: chromium
status: shipped
path: helm://settings/content/v8
path: helm://settings/security
menu: Settings > Privacy and security > Network and security > Manage JavaScript optimization & security
default: Sites can use JavaScript optimization
pref: safebrowsing.javascript_optimizer_blocked_for_unfamiliar_sites | boolean | false | true = Automatically disable JavaScript optimizers on unfamiliar sites
related: site-javascript, always-use-secure-connections
order: 52
source: chrome/browser/resources/settings/site_settings/v8_page.html
source: chrome/browser/resources/settings/privacy_page/security/security_page.html:83
source: chrome/browser/resources/settings/route.ts:84
source: components/content_settings/core/browser/content_settings_registry.cc:572
source: components/content_settings/core/browser/content_settings_pref_provider.cc:105
source: helium-chromium/patches/ungoogled-chromium/move-js-optimizer-unfamiliar-sites.patch
---

Chooses whether sites can use the optimizing parts of Helm's V8 JavaScript engine. Turning them off makes pages slower but gives attackers less to work with. Sites can use them by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Network and security**.
4. Under **Security**, click **Manage JavaScript optimization & security**.
5. Under **Default behavior**, pick one:
   - **Sites can use JavaScript optimization**
   - **Automatically disable JavaScript optimizers on unfamiliar sites**
   - **Don't allow sites to use JavaScript optimization**

## Set it for one site

1. On the same page, under **Customized behaviors**, click **Add** next to **Always allowed to use JavaScript optimization** or **Not allowed to use JavaScript optimization**.
2. Type the site and click **Add**.

## Good to know

- This doesn't turn JavaScript off. Sites still run scripts, just without the optimizer. To block JavaScript, see [[site-javascript]].
- The same page is in **Site settings** > **Additional content settings** > **JavaScript optimization & security**.
