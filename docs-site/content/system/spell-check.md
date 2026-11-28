---
title: Spell check
synonyms: spellcheck, spell checker, spelling, turn off spell check, red underline, red squiggly lines, check spelling while typing, grammar check, add word to dictionary, spell check language, autocorrect
origin: chromium
status: shipped
path: helm://settings/languages
menu: Settings > Languages > Spell check
default: On
pref: browser.enable_spellchecking | boolean | true | false = no spell check in text fields on web pages
related: website-languages
order: 50
source: chrome/browser/resources/settings/languages_page/spell_check_page.html.ts:12
source: chrome/browser/resources/settings/languages_page/languages_page_index.html.ts:23
source: chrome/browser/spellchecker/spellcheck_factory.cc:75
source: components/spellcheck/spellcheck_build_features.gni
source: chrome/browser/ui/cocoa/main_menu_builder.mm:237
---

Helm underlines misspelled words as you type in text fields on web pages. On a Mac it uses the macOS spell checker, so it knows the same languages and words as your other apps.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Languages** in the sidebar.
3. Under **Spell check**, turn **Check for spelling errors when you type text on web pages** off or on.

## From the menu bar

Choose **Edit** > **Spelling and Grammar**:

```shortcuts
⌘: | Show the spelling and grammar panel | Edit > Spelling and Grammar > Show Spelling and Grammar
⌘; | Check the text field you're in now | Edit > Spelling and Grammar > Check Document Now
- | Turn underlining on or off while you type | Edit > Spelling and Grammar > Check Spelling While Typing
- | Check grammar too | Edit > Spelling and Grammar > Check Grammar With Spelling
```

## Good to know

- To fix a word, right-click it and pick a suggestion. **Add to Dictionary** stops Helm flagging it.
- On a Mac, Helm has no spell-check language list or custom dictionary page. Spelling languages come from macOS: **System Settings** > **Keyboard** > **Text Input**.
