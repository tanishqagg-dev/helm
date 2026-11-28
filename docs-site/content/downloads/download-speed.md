---
title: Faster downloads (parallel downloading)
kind: feature
synonyms: download speed, slow downloads, speed up downloads, faster downloads, parallel downloads, parallel downloading, multiple connections, multi-connection download, segmented download, download accelerator, download manager
origin: helm
status: shipped
default: On, with up to 6 connections per file
helm: Helm splits large downloads over up to 6 connections. Chromium uses 3 and leaves it off on the Mac.
related: download-location, show-downloads-when-done
order: 50
source: patches/helm/downloads/parallel-downloading.patch
source: components/download/public/common/download_features.cc:14
source: components/download/internal/common/parallel_download_utils.cc:19
source: components/download/internal/common/parallel_download_utils.cc:23
source: components/download/internal/common/parallel_download_utils.cc:27
source: components/download/internal/common/download_job_factory.cc:63
source: chrome/browser/about_flags.cc:7866
---

Helm downloads a large file over several connections at once, up to 6, which is often faster than one. It's on by default and Settings has no switch for it.

## Good to know

- Helm only splits a download when the server allows it. The server has to accept range requests and send the file's size and a version tag (an `ETag` or `Last-Modified` header).
- Small files use one connection. A file needs to be at least about 1.3 MB to be split.
- Helm adds connections only while the download still has more than about 2 seconds to go.
- Downloads from forms (POST requests) and from non-web addresses always use one connection.
- To test without it, set helm://flags/#enable-parallel-downloading to **Disabled** and relaunch Helm. Set it back to **Default** to turn it on again.
