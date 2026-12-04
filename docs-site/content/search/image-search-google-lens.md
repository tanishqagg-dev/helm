---
title: Search with an image (Google Lens)
kind: feature
synonyms: google lens, lens, reverse image search, search by image, paste image in address bar, paste a screenshot to search, image search, what is this picture, visual search, drop an image, search this image with google lens, uploads the image to google, paste screenshot by accident
origin: helm
status: shipped
menu: Address bar > ⌘V with a picture copied
default: On. Pictures go to Google Lens unless your search engine has its own image search.
helm: Chrome only pastes text into the address bar. Helm offers a pasted picture to image search, and uploads it only when you click Search.
related: search-from-the-new-tab-page, default-search-engine, new-tab-page
order: 5
source: patches/helm/omnibox/paste-image-to-lens.patch
source: patches/helm/omnibox/paste-image-asks-first.patch
source: webui/pages/newtab.js
---

Copy a picture, click the address bar and press ⌘V. Helm asks before it searches with Google Lens, so a screenshot pasted by habit stays on your Mac. The new tab page takes pictures too: paste, drop, or click the camera.

## From the address bar

1. Copy a picture: a screenshot (<kbd>⌘⌃⇧4</kbd> copies one straight to the clipboard), an image from a web page, or a file in Finder.
2. Click the address bar, or press <kbd>⌘L</kbd>.
3. Press <kbd>⌘V</kbd>. A small box under the address bar asks "Search this image with Google Lens?" and says Helm uploads the image to Google.
4. Click **Search** (or press <kbd>⏎</kbd>). The results open in a new tab. On the new tab page they open in the same tab. **Cancel** or <kbd>esc</kbd> sends nothing.

## From the new tab page

1. Press <kbd>⌘T</kbd>.
2. Paste a picture anywhere on the page, drag one onto it, or click the camera button (**Search with an image**) in the search box.
3. Add words if you like, for example "where to buy", then press <kbd>⏎</kbd>.

## Good to know

- The address bar only does this when the clipboard holds a picture and no text.
- If your default search engine has an image search, the address bar uses it, and the box names that engine. If not, Helm uses Google Lens. The new tab page always uses Google Lens.
- Nothing is sent until you click **Search** in the address bar's box or press <kbd>⏎</kbd> on the new tab page. Large pictures are shrunk on your Mac before upload.
