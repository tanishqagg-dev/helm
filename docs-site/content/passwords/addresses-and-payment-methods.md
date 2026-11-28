---
title: Addresses and payment methods
kind: reference
synonyms: autofill, autofill addresses, saved addresses, fill in forms, form autofill, contact info, phone number autofill, credit card, save card, saved cards, payment methods, autofill settings missing, Autofill and passwords, payment handlers
origin: helium
status: shipped
default: Off, with no setting to turn them on
helm: Helm keeps Helium's choice. Settings has no Autofill and passwords page.
pref: autofill.profile_enabled | boolean | false | addresses and contact info
pref: autofill.credit_card_enabled | boolean | false | payment cards
pref: payments.can_make_payment_enabled | boolean | false | false = sites can't ask whether you have a saved payment method
related: passwords, import-data
order: 20
source: helium-chromium/patches/inox-patchset/modify-default-prefs.patch
source: helium-chromium/patches/helium/settings/remove-autofill.patch
source: components/autofill/core/common/autofill_prefs.cc:44
source: components/autofill/core/common/autofill_prefs.cc:75
source: components/payments/core/payment_prefs.cc:13
source: chrome/browser/resources/settings/settings_main/settings_main.html:33
---

Helm doesn't save or fill addresses, phone numbers or payment cards. Both start off, and Helium removed the **Autofill and passwords** page from Settings, so there's no switch to turn them on.

## Good to know

- Sites can't ask Helm whether you have a saved payment method, because that is off too.
- Importing from another browser skips autofill data. See [[import-data]].
- For saved logins, see [[passwords]].
