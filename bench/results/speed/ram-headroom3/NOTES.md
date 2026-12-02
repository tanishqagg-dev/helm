# ram-headroom3 (2026-12-03 00:56-01:16): no usable "model fits" result

Every arm, no browser included, "fit 0 GiB": at 1 GiB only 1-2% of the model stayed resident 2 s after
it was written (pass 1 ran 3-4x slower than pass 2, so the pages really had been taken). The free-memory
gate was the wrong signal: kern.memorystatus_level said 51-54%, but before each arm physical free was
126-712 MB, the compressor held 12-13 GB (no browser) to 17-18 GB (browser arms) and swap was 6.1-6.6 GB.
The Mac's ordinary load (other chats' dev servers and builds, apps, the owner's own Helium) leaves no
spare RAM, so there is nothing to measure a model's headroom in. A Hitch chat's dev processes (~1.5-2 GB)
also overlapped helm-share+aimode #0 (00:53-00:58); it doesn't change the verdict.
The browsers' footprints with 30 tabs before the model are still valid: Helium 3,925 / 3,982 MB,
helm-share 3,882 / 3,865 MB, helm-share + AI mode 3,850 / 3,909 MB.
Headroom now also requires the compressor to fall below --max-compressor-gb (3) and skips the arm
otherwise.
