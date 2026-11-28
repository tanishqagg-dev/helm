#!/usr/bin/env python3
"""Chrome's field-trial performance work that Helium never receives.

Helium builds with disable_fieldtrial_testing_config=true and has no variations
seed, so every feature Google ships to Chrome-on-Mac through Finch stays at its
code default (usually off). This picks the performance and resource studies out
of Chromium 158's testing/variations/fieldtrial_testing_config.json, using each
study's first Mac experiment *with its params*, and writes them into
variants.json as `helium+<bundle>` (and `helm+<bundle>`) so each bundle can be
A/B tested on the real release binaries before it becomes a Helm default.

Studies were picked by hand. Left out on purpose: anything that talks to a
Google service (Glic, Lens, Compose, Optimization Guide, Safe Browsing, sync,
sign-in, DSE/search prefetch), UI swaps that another chat owns (WebUI toolbar
buttons, NTP), and speculative preloading of pages the user hasn't opened
(Helium turns preloading off for privacy).
"""
import json
from pathlib import Path
from urllib.parse import quote

CONFIG = Path.home() / "Developer/helm/build/src/testing/variations/fieldtrial_testing_config.json"
VARIANTS = Path(__file__).resolve().parent / "variants.json"

# bundle -> [(study, only_these_features or None)]
BUNDLES = {
    "startup": [
        ("AsyncThreadPoolInit", None), ("ImprovedStartupBestEffortDelay", None),
        ("CreateNetworkContextNonBlocking", None), ("DeferredDownloadHistoryLoading", None),
        ("OnDemandSpellcheckInitialization", None), ("GpuInitOptimization", None),
        ("PassHistogramSharedMemoryOnLaunch", None), ("EnableBestEffortTaskInhibitingPolicy", None),
        ("BrowserThreadPoolAdjustmentForDesktop", None), ("LazyBlinkTimezoneInit", None),
        ("StreamlineRendererInit", None), ("PrecomputeSiteInfo", None),
        ("PreferWarmRendererProcess", None), ("SkipIPCChannelPausingForNonGuests", None),
        ("WebUIInProcessResourceLoading", None),
        # Only the startup-deferral and WebUI-loading parts of this study, not its
        # WebUI toolbar buttons.
        ("WebUIReloadButtonStudy", ["DeferHistoryBackendInit", "DeferLayoutDuringBrowserStartup",
                                    "DeferSessionStorageScavengingOnStartup",
                                    "DeferSpellcheckInitialization", "PrioritizeResizeTaskRunnerOnStartup",
                                    "SendGPUChannelEarly", "LazyKeyedServiceInstantiation",
                                    "WebUIBundledCodeCache", "WebUIBypassMojoConnections",
                                    "BypassOutdatedSurfaceActivation", "PerDependencyDeadlines"]),
    ],
    "renderer": [
        ("V8Turbolev", None), ("V8SparkplugPlus", None), ("V8HomomorphicIC", None),
        ("V8SideStepTransitions", None), ("V8MaxValidPolymorphicMapCount", None),
        ("V8PreconfigureOldGen", None), ("V8SqrtAllocationLimits", None),
        ("LazyParseInlineStyleSheets", None), ("Path2DPaintCache", None),
        ("ThemeChangeOptimization", None), ("SimdutfBase64Encode", None),
        ("HarfBuzzZeroCopyFontTable", None), ("SpeculativeImageDecodes", None),
        ("ProcessHtmlDataImmediately", None), ("CacheGurlSchemeIsHttpOrHttpsResult", None),
        ("BaseLockTrySpin", None), ("RestrictPendingInputEventTypeToBlockMainThread", None),
        ("ReduceMojoURLLoaderFactoryCloning", None), ("OffloadAcceptCHFrameCheck", None),
        ("PrioritizeMainFrameNavigationNetworkResponse", None), ("PaintHoldingOOPIF", None),
        ("UsePersistentCacheForCodeCache", None), ("IndexedDBConnectionDeduplication", None),
    ],
    "gpu": [
        ("IncreasedCmdBufferParseSlice", None), ("CADisplayLinkInGpu", None),
        ("OcclusionCullingQuadSplitLimit", None), ("ResourcePoolResize", None),
        ("SkiaGraphiteDrawListLayer", None), ("SkiaGraphiteSmallPathAtlas", None),
        ("SkipPostTaskForCallbacks", None), ("OnlyUseWindowResizeHelperOnResize", None),
        ("GpuPersistentCacheMetadata", None),
    ],
    "memory": [
        ("ANGLEPurgeableBufferPool", None), ("DiscardCompositionBackBuffersMac", None),
        ("WebGLMemoryExperiments", None), ("MemoryConsumerForNGShapeCache", None),
        ("LRUCacheMemoryConsumer", None), ("PartitionAllocTighterAlignedAllocBound", None),
        ("V8LimitBasedMemoryReducer", None), ("GrCacheLimits", None),
        ("PartitionAllocMemoryReclaimer", None),
    ],
    "power": [
        ("InhibitMessagePumpWakeupCounter", None), ("BatterySaverModeAlignWakeUps", None),
        ("ThrottleConsecutiveNoDamageMainFrames", None), ("SingleVideoFrameRateThrottling", None),
        ("PMLoadingPageVoterV2", None), ("PMWithheldFromViewVoter", None),
        ("PMProcessPriorityPolicy", None), ("BoostClosingTabs", None),
        ("ThrottleMainFrameTo60HzMacV3", None),
    ],
    "net": [
        ("OptimisticDnsForTcp", None), ("OptimisticDnsForQuic", None), ("AsyncDnsQuicJob", None),
        ("QuicSocketSendBufferSize", None), ("BrokenAlternativeServiceDelays", None),
        ("AvoidEntryCreationForNoStore", None), ("NoVarySearchCacheLoadOnSeparateTaskRunner", None),
        ("PreconnectManagerDirectFastPath", None), ("EarlyCookieLoadOnPreconnect", None),
        ("NetworkQualityEstimatorAsyncNotifyHeadersReceived", None),
        ("CookieMonsterPerKeyDelete", None), ("AsyncProxyResolverApple", None),
    ],
}


def mac_experiment(config, study):
    for entry in config.get(study, []):
        if "mac" in entry.get("platforms", []):
            return entry["experiments"][0]
    return None


def feature_arg(name, params):
    if not params:
        return name
    # base::FeatureList syntax: Feature:key1/value1/key2/value2, values URL-escaped.
    kv = "/".join(f"{quote(k, safe='')}/{quote(str(v), safe='')}" for k, v in sorted(params.items()))
    return f"{name}:{kv}"


def bundle_switches(config, studies):
    enable, disable, notes = [], [], []
    for study, only in studies:
        ex = mac_experiment(config, study)
        if ex is None:
            notes.append(f"{study}: no mac experiment in this config")
            continue
        feats = ex.get("enable_features", [])
        if only:
            feats = [f for f in feats if f in only]
        params = ex.get("params", {})
        # Params belong to the study's trial; attach them to its first feature only.
        for i, f in enumerate(feats):
            enable.append(feature_arg(f, params if i == 0 else None))
        if not only:
            disable += ex.get("disable_features", [])
    out = []
    if enable:
        out.append("--enable-features=" + ",".join(enable))
    if disable:
        out.append("--disable-features=" + ",".join(disable))
    return out, notes


def main():
    config = json.loads(CONFIG.read_text())
    variants = json.loads(VARIANTS.read_text())
    all_studies = []
    for name, studies in BUNDLES.items():
        sw, notes = bundle_switches(config, studies)
        all_studies += studies
        for base in ("helium", "helm"):
            variants[f"{base}+{name}"] = {"browser": base, "switches": sw,
                                          "note": f"Chrome field-trial bundle '{name}'"}
        print(name, len(sw[0].split(",")) if sw else 0, "features", *notes, sep="  ")
    sw, _ = bundle_switches(config, all_studies)
    for base in ("helium", "helm"):
        variants[f"{base}+finch"] = {"browser": base, "switches": sw, "note": "every bundle"}
    VARIANTS.write_text(json.dumps(variants, indent=1) + "\n")
    for s in sw:
        print(s[:400], "...")


if __name__ == "__main__":
    main()
