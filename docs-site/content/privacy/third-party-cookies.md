---
title: Third-party cookies
synonyms: block third-party cookies, allow third-party cookies, cross-site cookies, tracking cookies, 3p cookies, 3pc, cross-site tracking, prevent cross-site tracking, incognito cookies, cookies in incognito, embedded login not working, site not working cookies, allow cookies for one site, cookie exceptions, enhanced tracking protection, intelligent tracking prevention, tracking protection
origin: chromium
status: shipped
path: helm://settings/cookies
menu: Settings > Privacy and security > Site settings > Third-party cookies
default: Block third-party cookies
helm: Helm blocks third-party cookies from the start, as Helium does. Chrome allows them outside Incognito.
pref: profile.cookie_controls_mode | integer | 1 | 1 = Block third-party cookies, 2 = Allow third-party cookies (still blocked in Incognito), 0 = old value that now acts like 2
related: on-device-site-data, site-settings-one-site, block-cookie-banners
order: 30
source: chrome/browser/resources/settings/privacy_page/cookies_page.html
source: chrome/browser/resources/settings/route.ts:39
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:547
source: components/content_settings/core/browser/cookie_settings.cc:79
source: components/content_settings/core/browser/cookie_settings.h:41
source: helium-chromium/patches/inox-patchset/modify-default-prefs.patch
source: chrome/browser/ui/views/page_info/page_info_cookies_content_view.cc:300
---

Third-party cookies are set by other sites whose content is embedded in the page you're on, such as ads, chat widgets and sign-in buttons. Helm blocks them by default, which stops those sites following you from one site to the next.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Under **Content**, click **Third-party cookies**.
5. Pick **Allow third-party cookies** or **Block third-party cookies**.

## Allow them for one site

If a site breaks while they're blocked, allow them just there.

1. Open the site.
2. Click the site information icon at the left end of the address bar. Its tooltip reads **View site information**.
3. Click **Cookies and site data**.
4. Turn on **Third-party cookies**.

Or from Settings:

1. On the **Third-party cookies** page, next to **Sites allowed to use third-party cookies**, click **Add**.
2. Type the site. `[*.]example.com` covers every subdomain.
3. Click **Add**.

## Good to know

- Incognito windows always block third-party cookies, whichever option you pick.
- Blocking them doesn't stop a site using its own cookies on its own pages. For those, see [[on-device-site-data]].
- Chrome has a **Third-party cookies** row on the Privacy and security page. Helium removed it, so in Helm it's only under **Site settings**.
- **See all site data and permissions** on the same page opens the list of every site that has stored data. See [[all-sites-data]].
- Cookie consent banners are a different thing. See [[block-cookie-banners]].
