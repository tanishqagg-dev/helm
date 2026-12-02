<script lang="ts">
    import { Toggle } from "@imput/helium-prism";
    import { preferences, prefsLoaded, setPref, type Preferences } from "../lib/browser";
    import { react } from "../lib/stage";

    type BooleanPreference = {
        [Key in keyof Preferences]-?: Preferences[Key] extends boolean ? Key : never
    }[keyof Preferences];

    type Props = {
        title: string;
        desc: string;
        prefName: BooleanPreference;
        disabled?: boolean;
    };

    const { title, desc, prefName, disabled }: Props = $props();
    const checked = $derived(!!$preferences[prefName]);

    // Show the pref's real value, never a guess that then flips: no state
    // until getPrefs answers, and no slide on that first value.
    let shown = $state(false);
    $effect(() => {
        if (!$prefsLoaded || shown) return;
        const frame = requestAnimationFrame(() => (shown = true));
        return () => cancelAnimationFrame(frame);
    });
</script>

<Toggle
    class={{ pending: !shown }}
    name={title}
    {desc}
    {checked}
    disabled={disabled || !$prefsLoaded}
    aria-busy={!$prefsLoaded}
    onchange={(enabled) => {
        setPref(prefName, enabled);
        react(enabled ? "services-on" : "services-off");
    }}
/>
