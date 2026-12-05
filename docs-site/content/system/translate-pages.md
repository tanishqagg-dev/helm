---
title: Translate pages
synonyms: translate, translation, translate page, translate this page, translate website, translate selection, translate text, google translate, on-device translation, private translation, show original, always translate, never translate, offline translation, foreign language page
origin: helm
status: shipped
path: helm://settings/languages
menu: Settings > Languages > Translate > Offer to translate pages
default: On (macOS 26 or later)
helm: Helm translates on this Mac with Apple's on-device Translation framework. Chrome sends page text to Google Translate; Helium had no translation.
pref: translate.enabled | boolean | true | true = show the translate icon on pages that aren't in your languages
pref: translate_allowlists | dictionary | {} | Always translate: source language code to target language code, e.g. {"de": "en"}
pref: translate_blocked_languages | list | ["en"] | Never offer to translate these languages. Starts with the language Helm's menus use
pref: translate_site_blocklist_with_time | dictionary | {} | Sites never offered translation, each with the time it was added
pref: translate_recent_target | string | "" | The language you last translated into
related: website-languages, right-click-menus, command-bar
order: 41
source: chrome/browser/translate/helm_apple_translation_mac.mm
source: chrome/browser/translate/helm_translate_helper.swift
source: chrome/browser/translate/chrome_translate_client.cc
source: chrome/browser/ui/cocoa/renderer_context_menu/helm_selection_translation_mac.mm
source: chrome/browser/ui/views/translate/translate_bubble_view.cc
source: chrome/browser/resources/settings/languages_page/translate_page.html.ts
source: components/translate/core/browser/translate_prefs.cc
source: components/translate/core/browser/resources/helium_translate.js
source: patches/helm/translate/on-device-provider.patch
---

Translate a page or a selection into your language. Translation happens on this Mac with Apple's Translation framework, and page text never leaves it.

## Steps

1. Open a page in a language you don't read. A translate icon appears at the right of the address field.
2. Click the icon.
3. Click your language, for example **English**. The text on screen changes first, then the rest of the page.

You can also right-click the page and choose **Translate to English**, or press <kbd>⌘E</kbd> and run **Translate page**.

## Show the original

1. Click the translate icon.
2. Click the page's language, for example **German**. The original text comes back without reloading the page.

## Translate a selection

1. Select some text.
2. Right-click it and choose **Translate selection**.
3. The translation appears in a small bubble. Click **Copy** to copy it.

## Always or never translate a language

1. Click the translate icon, then the **⋮** button.
2. Choose **Always translate German**, **Never translate German** or **Never translate this site**.

The same lists are in **Settings** > **Languages** > **Translate**: **Automatically translate these languages** and **Never offer to translate these languages**.

## Get more languages

Helm only uses languages that are already downloaded on your Mac. If one is missing, Helm says so and offers **Open System Settings**.

1. Open **System Settings** > **General** > **Language & Region**.
2. Click **Translation Languages**.
3. Download the language you need. The download comes from Apple, and Helm never starts it for you.

## Good to know

- Nothing you translate leaves the Mac. Helm hands the text to a small helper inside Helm, which uses macOS's own translation service. No page text goes over the network.
- Translation needs macOS 26 or later. On older versions the translate icon and menu items don't appear.
- It does about two or three sentences a second. On a long article the part you're reading comes first; scroll and the text there is next. Scrolling stays smooth while it works.
- Helm doesn't pop up a bar or bubble when a page is in another language. The icon in the address field is the only offer.
- Turn **Offer to translate pages** off to hide the icon. **Translate selection** stays in the right-click menu.
- Pages in your own languages aren't offered. The never list starts with the language Helm's menus use.
