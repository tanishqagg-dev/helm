---
title: PDF documents
synonyms: pdf, open pdf in browser, download pdf instead, pdf viewer, pdfs download automatically, stop opening pdfs in helm, open pdfs in preview, always download pdfs, built-in pdf reader
origin: chromium
status: shipped
path: helm://settings/content/pdfDocuments
menu: Settings > Privacy and security > Site settings > Additional content settings > PDF documents
default: Open PDFs in Helm
pref: plugins.always_open_pdf_externally | boolean | false | false = Open PDFs in Helm, true = Download PDFs
related: site-settings
order: 88
source: chrome/browser/resources/settings/site_settings/pdf_documents_page.html
source: chrome/browser/resources/settings/route.ts:103
source: chrome/browser/plugins/plugin_prefs_factory.cc:64
---

Chooses whether Helm opens PDFs in its own viewer or downloads them. Helm opens them by default.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional content settings** to expand the list.
5. Click **PDF documents**.
6. Under **Default behavior**, pick **Download PDFs** or **Open PDFs in Helm**.

## Good to know

- This applies to every site. There's no per-site list.
- With **Download PDFs**, files land in your downloads folder. Open them from there in Preview or another app.
