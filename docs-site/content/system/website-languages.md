---
title: Languages for websites
synonyms: change language, languages, preferred languages, website language, Accept-Language, add a language, remove a language, show sites in Spanish, sites open in the wrong language, language order, display language, change Helm's language, menus in another language, translate pages
origin: chromium
status: shipped
path: helm://settings/languages
menu: Settings > Languages > Preferred languages > Add languages
default: English (United States), then English
pref: intl.accept_languages | string | "en-US,en" | comma-separated language codes, most preferred first
related: spell-check, translate-pages
order: 40
source: chrome/browser/resources/settings/languages_page/languages_page.html.ts:13
source: chrome/browser/resources/settings/languages_page/add_languages_dialog.html.ts
source: components/language/core/browser/language_prefs.cc:32
source: components/components_locale_settings.grd:387
source: chrome/browser/resources/settings/languages_page/translate_page.html.ts:13
source: components/translate/core/common/translate_features.cc:44
source: helm_locales.txt
---

Tell websites which languages you read. Sites that offer several languages pick the first one on your list that they have.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Languages** in the sidebar.
3. Next to **Websites in your languages**, click **Add languages**.
4. Tick the languages you want. **Search languages** finds one quickly.
5. Click **Add**.

## Reorder or remove a language

1. Click the **More actions** button (⋮) next to the language.
2. Choose **Move to the top**, **Move up**, **Move down** or **Remove**.

## Good to know

- Helm's own menus and settings are in English. Helm ships only US and UK English, so this list doesn't change Helm's language. Pages in any language still display.
- The **Translate** section on the same page sets which languages Helm offers to translate. Translation happens on this Mac: see [[translate-pages]].
- Spell check is on the same page: see [[spell-check]].
