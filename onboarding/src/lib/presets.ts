// The four "Work like…" presets setup offers, copied verbatim from Settings'
// BUILTIN_PRESETS (chrome/browser/resources/settings/appearance_page/
// helm_look_page.ts, track 6) with every constant they use. KEEP IN STEP with
// that file: when Settings changes a built-in preset, copy it here too.
//
// Settings runs these values through groupValues(), which keeps only prefs a
// preset group covers; every pref below is covered, so `values` is exactly
// what Settings applies. Two differences, both on purpose:
// - Arc's optIns (archive tabs after 12 hours) is left out. Setup doesn't
//   offer it; it stays an opt-in in Settings.
// - `about` and `lines` are kept for reference. Setup shows the same words
//   through helium_onboarding_strings.grdp (LOOK_*), so they can be
//   translated; keep those in step too.

export type PresetValues = Record<string, unknown>;

export type Preset = {
    id: "helm" | "chrome" | "arc" | "safari";
    name: string;
    values: PresetValues;
    about?: string;
    lines?: string[];
    lacks?: string;
};

// helm_look_page.ts
const GRAPHITE = (0xff000000 | 0x5b6270) | 0;

const OCEAN = (0xff000000 | 0x1c8ef2) | 0;

// The keyboard's shortcut sets, as Settings > Keyboard writes them
// (browser_shortcuts_page.ts, SHORTCUT_SETS).
const KEYS_HELM = {};
const KEYS_CHROME = {'40710': {removed: ['Meta+KeyE']}};
const KEYS_SAFARI = {
  '40303': {added: ['Shift+Meta+KeyR']},
  '33007': {removed: ['Shift+Meta+KeyR']},
};
const KEYS_ARC = {
  '35013': {added: ['Meta+KeyD']},
  '35000': {removed: ['Meta+KeyD']},
};

function builtin(
    id: Preset['id'], name: string, values: PresetValues,
    card: Pick<Preset, 'about'|'lines'|'lacks'> = {}): Preset {
  return {id, name, values, ...card};
}

export const PRESETS: Preset[] = [
  builtin('helm', 'Helm', {
    'helium.browser.layout': 2, 'helium.helm.look.compact': true,
    'helium.browser.vertical_right_aligned': false,
    'vertical_tabs.expand_on_hover': false,
    'helium.helm.look.fullscreen_sidebar': 0, 'helium.browser.zen_mode': false,
    'helium.browser.rounded_frame': true,
    'helium.helm.look.new_tab_card': true,
    'helium.helm.tabs.new_tab_position': 0,
    'helium.helm.look.new_tab_row': true,
    'helium.helm.ntp.settings': {
      bg: 'auto', layout: 'centred', mode: 'most', rows: 1, closed: false,
      reading: false,
    },
    'helium.helm.tabs.select_after_close': 0,
    'helium.helm.tabs.auto_archive_hours': 0,
    'helium.helm.look.favourites': 0, 'helium.helm.look.swipe_action': 0,
    'helium.helm.look.close_buttons': 0, 'helium.helm.look.title_lines': 1,
    'helium.browser.mru_tab_cycling': false,
    // Arc's behaviours, so a preset applied over Arc doesn't keep them.
    'helium.helm.spaces.enabled': false,
    'helium.helm.tabs.peek_offsite': false,
    'helium.helm.tabs.quick_window': false,
    'helium.helm.look.address_display': 0, 'helium.helm.look.address_ring': 0,
    'helium.helm.look.toolbar_order': [],
    'helium.browser.show_back_button': true,
    'browser.show_forward_button': true,
    'helium.browser.show_reload_button': true,
    'browser.show_home_button': false,
    'helium.browser.show_extensions_button': true,
    'helium.browser.show_media_button': true,
    'helium.browser.show_avatar_button': false,
    'helium.browser.show_menu_button': true,
    'helium.helm.look.share_button': false, 'helium.helm.look.button_labels': 0,
    'bookmark_bar.visibility_state': 1,
    'helium.helm.features.command_bar': true,
    'helium.browser.custom_accelerators': KEYS_HELM,
    'helium.helm.look.mac_menus': false,
    'browser.theme.user_color2': GRAPHITE, 'browser.theme.color_variant2': 1,
    'browser.theme.is_grayscale2': false, 'helium.helm.look.tint': 1,
    'helium.helm.look.accent': 0, 'helium.helm.look.accent_from_page': false,
    'helium.helm.look.material': 0,
    'helium.browser.native_frame_materials': false,
    'helium.helm.look.corner_radius': 12, 'helium.helm.look.ui_size': 100,
    'helium.helm.look.density': 1, 'helium.helm.look.icons': 0,
    'helium.helm.look.style': 0,
    'helium.helm.look.motion': 0, 'helium.helm.look.motion_character': 1,
    'helium.helm.look.effects': 0x7F, 'helium.helm.look.collapse_style': 0,
  }, {
    about: 'Sidebar with the toolbar inside, search card, Helm shortcuts',
    lines: [
      '⌘T opens a search card over the page.',
      'Tabs live in the sidebar, with favourites on top.',
      '⌘E finds any tab or command.',
    ],
  }),
  builtin('chrome', 'Chrome', {
    'helium.browser.layout': 0, 'helium.helm.look.compact': false,
    'helium.browser.vertical_right_aligned': false,
    'vertical_tabs.expand_on_hover': false, 'helium.browser.zen_mode': false,
    'helium.browser.rounded_frame': false,
    'helium.helm.look.new_tab_card': false,
    'helium.helm.tabs.new_tab_position': 0,
    'helium.helm.look.new_tab_row': false,
    'helium.helm.ntp.settings': {
      bg: 'plain', layout: 'centred', mode: 'most', rows: 2, labels: true,
      closed: false, reading: false,
    },
    'helium.helm.tabs.select_after_close': 1,
    'helium.helm.tabs.auto_archive_hours': 0,
    'helium.helm.look.favourites': 2, 'helium.helm.look.close_buttons': 2,
    'helium.helm.look.title_lines': 1, 'helium.helm.look.tab_min_width': 0,
    'helium.helm.look.tab_max_width': 0,
    'helium.browser.mru_tab_cycling': false,
    // Arc's behaviours, so a preset applied over Arc doesn't keep them.
    'helium.helm.spaces.enabled': false,
    'helium.helm.tabs.peek_offsite': false,
    'helium.helm.tabs.quick_window': false,
    'helium.helm.look.address_display': 1, 'helium.helm.look.address_ring': 1,
    'helium.helm.look.toolbar_order': [],
    'helium.browser.show_back_button': true,
    'browser.show_forward_button': true,
    'helium.browser.show_reload_button': true,
    'browser.show_home_button': false,
    'helium.browser.show_extensions_button': true,
    'helium.browser.show_media_button': true,
    'helium.browser.show_avatar_button': true,
    'helium.browser.show_menu_button': true,
    'helium.helm.look.share_button': false, 'helium.helm.look.button_labels': 0,
    'bookmark_bar.visibility_state': 1,
    'helium.helm.bookmarks.icons_only': false,
    'helium.helm.features.command_bar': false,
    'helium.browser.custom_accelerators': KEYS_CHROME,
    'helium.helm.look.mac_menus': false,
    'browser.theme.user_color2': GRAPHITE, 'browser.theme.is_grayscale2': false,
    'helium.helm.look.tint': 0, 'helium.helm.look.accent': 0,
    'helium.helm.look.accent_from_page': false,
    'helium.helm.look.material': 1,
    'helium.browser.native_frame_materials': false,
    'helium.helm.look.corner_radius': 8, 'helium.helm.look.ui_size': 100,
    'helium.helm.look.density': 1, 'helium.helm.look.icons': 0,
    'helium.helm.look.motion': 0, 'helium.helm.look.motion_character': 1,
    'helium.helm.look.effects': 0x67, 'helium.helm.look.collapse_style': 2,
  }, {
    about: 'Top tabs, new tab page, Chrome shortcuts',
    lines: [
      '⌘T opens a new tab page.',
      'Tabs move to the top.',
      'Closing a tab selects the one to its right.',
      '⌘E is free; the command bar is off.',
    ],
    lacks: 'Not in Helm yet: Chrome\'s side panel for the reading list, ' +
        'bookmarks and history.',
  }),
  builtin('arc', 'Arc', {
    'helium.browser.layout': 2, 'helium.helm.look.compact': true,
    'helium.browser.vertical_right_aligned': false,
    'vertical_tabs.expand_on_hover': true,
    'helium.helm.look.fullscreen_sidebar': 1, 'helium.browser.zen_mode': false,
    'helium.browser.rounded_frame': true,
    'helium.helm.look.new_tab_card': true,
    'helium.helm.tabs.new_tab_position': 1,
    'helium.helm.look.new_tab_row': true,
    'helium.helm.tabs.select_after_close': 0,
    'helium.helm.look.favourites': 0, 'helium.helm.look.close_buttons': 0,
    'helium.helm.look.title_lines': 1,
    'helium.browser.mru_tab_cycling': true,
    'helium.helm.tabs.peek_offsite': true,
    'helium.helm.tabs.quick_window': true,
    'helium.helm.spaces.enabled': true,
    'helium.helm.look.address_display': 0, 'helium.helm.look.address_ring': 1,
    'helium.helm.look.toolbar_order': [],
    'helium.browser.show_back_button': true,
    'browser.show_forward_button': true,
    'helium.browser.show_reload_button': true,
    'browser.show_home_button': false,
    'helium.browser.show_extensions_button': true,
    'helium.browser.show_media_button': true,
    'helium.browser.show_avatar_button': false,
    'helium.browser.show_menu_button': true,
    'helium.helm.look.share_button': false, 'helium.helm.look.button_labels': 0,
    'bookmark_bar.visibility_state': 2,
    'helium.helm.features.command_bar': true,
    'helium.browser.custom_accelerators': KEYS_ARC,
    'helium.helm.look.mac_menus': false,
    'browser.theme.user_color2': OCEAN, 'browser.theme.color_variant2': 3,
    'browser.theme.is_grayscale2': false, 'helium.helm.look.tint': 2,
    'helium.helm.look.accent': 0, 'helium.helm.look.accent_from_page': false,
    'helium.helm.look.material': 0,
    'helium.browser.native_frame_materials': false,
    'helium.helm.look.corner_radius': 12, 'helium.helm.look.ui_size': 100,
    'helium.helm.look.density': 1, 'helium.helm.look.icons': 0,
    'helium.helm.look.motion': 0, 'helium.helm.look.motion_character': 2,
    'helium.helm.look.effects': 0x7F, 'helium.helm.look.collapse_style': 0,
  }, {
    about: 'Sidebar with favourites, search card, Arc shortcuts',
    lines: [
      '⌘T opens a search card over the page.',
      'Your folders become spaces; ⌃1 to ⌃9 switch between them.',
      'Links from other apps open in a quick window.',
      '⌘D pins the tab.',
    ],
  }),
  builtin('safari', 'Safari', {
    'helium.browser.layout': 1, 'helium.helm.look.compact': false,
    'helium.browser.vertical_right_aligned': false,
    'vertical_tabs.expand_on_hover': false, 'helium.browser.zen_mode': false,
    'helium.browser.rounded_frame': false,
    'helium.helm.look.new_tab_card': false,
    'helium.helm.tabs.new_tab_position': 0,
    'helium.helm.look.new_tab_row': false,
    // Shortcuts from the Favourites folder (G5, council 2/3): a switcher's
    // imported Favourites show with no setup.
    'helium.helm.ntp.settings': {
      bg: 'plain', layout: 'centred', mode: 'folder', folder: '', labels: true,
      closed: false, reading: false,
    },
    'helium.helm.tabs.select_after_close': 1,
    'helium.helm.tabs.auto_archive_hours': 0,
    'helium.helm.look.favourites': 2, 'helium.helm.look.close_buttons': 0,
    'helium.helm.look.title_lines': 1,
    'helium.browser.mru_tab_cycling': false,
    // Arc's behaviours, so a preset applied over Arc doesn't keep them.
    'helium.helm.spaces.enabled': false,
    'helium.helm.tabs.peek_offsite': false,
    'helium.helm.tabs.quick_window': false,
    'helium.helm.look.address_display': 0, 'helium.helm.look.address_ring': 2,
    'helium.helm.look.address_in_tab': true,
    'helium.helm.look.toolbar_order':
        ['back', 'forward', 'address', 'reload', 'share', 'extensions'],
    'helium.browser.show_back_button': true,
    'browser.show_forward_button': true,
    'helium.browser.show_reload_button': true,
    'browser.show_home_button': false,
    'helium.browser.show_extensions_button': true,
    'helium.browser.show_media_button': false,
    'helium.browser.show_avatar_button': false,
    'helium.browser.show_menu_button': false,
    'helium.helm.look.share_button': true, 'helium.helm.look.button_labels': 0,
    'bookmark_bar.visibility_state': 2,
    'helium.helm.features.command_bar': false,
    'helium.browser.custom_accelerators': KEYS_SAFARI,
    'helium.helm.look.mac_menus': true,
    'helium.helm.look.accent': 1, 'helium.helm.look.accent_from_page': false,
    'browser.theme.is_grayscale2': false,
    // LG7: Liquid Glass; before macOS 26 the window shows System material
    // and the pref stays Liquid Glass.
    'helium.helm.look.material': 3,
    'helium.browser.native_frame_materials': true,
    'helium.helm.look.glass_style': 0, 'helium.helm.look.glass_tint': 0,
    'helium.helm.look.glass_legibility': 0,
    'helium.helm.look.corner_radius': -1, 'helium.helm.look.ui_size': 100,
    'helium.helm.look.density': 3, 'helium.helm.look.icons': 1,
    'helium.helm.look.style': 1,
    'helium.helm.look.motion': 0, 'helium.helm.look.motion_character': 3,
    'helium.helm.look.effects': 0x73, 'helium.helm.look.collapse_style': 0,
  }, {
    about: 'One row of tabs, Liquid Glass, Safari shortcuts',
    lines: [
      '⌘T opens your start page, with your Favourites.',
      'Tabs and the address field share one row.',
      '⇧⌘\\ shows all your tabs.',
      'Share sits in the toolbar.',
    ],
    lacks: 'Helm only approximates Safari\'s compact tab bar, and has no tab ' +
        'overview yet.',
  }),

];

/** The preset that matches the browser someone imported from (track 9, O1). */
export const presetForBrowser = (browser: string | null | undefined): Preset['id'] => {
    const name = (browser ?? "").toLowerCase();
    if (!name) return "helm";
    if (name.includes("arc")) return "arc";
    if (name.includes("safari")) return "safari";
    if (/chrome|chromium|brave|edge|vivaldi|opera/.test(name)) return "chrome";
    return "helm";
};
