# ram-headroom (2026-12-02 00:35-01:02): INVALID as a headroom test

The stand-in model (ballast.c before 58dc5c8) wrote 8 random bytes per 512 and left the rest zero;
macOS compressed it ~60:1, so the "14 GiB" model stayed 19-31% resident and memory pressure never
rose above normal in any arm. Still valid from these runs: AI mode was applied and read back
(helium.helm.ai_mode = true), and the browsers' footprint with 30 tabs before the model
(Helium 4,046 MB, helm-ram 3,924 MB, helm-ram + AI mode 3,834 MB, n = 2). Superseded by
`headroom --grow` (campaign ram-headroom2).
