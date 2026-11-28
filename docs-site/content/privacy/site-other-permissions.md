---
title: Other site permissions
kind: reference
synonyms: usb permission, webusb, serial port, web serial, hid devices, webhid, midi, web midi, motion sensors, accelerometer, background sync, protocol handlers, mailto handler, file editing, file system access, payment handlers, augmented reality, virtual reality, webxr, idle detection, your device use, window management, multi-screen, local fonts, fonts permission, screen sharing scroll and zoom, web app installation, local network access, apps on device, zoom levels, automatic full screen, auto-verify, private state tokens
origin: chromium
status: shipped
path: helm://settings/content
menu: Settings > Privacy and security > Site settings > Additional permissions
default: -
related: site-settings, site-settings-one-site, auto-picture-in-picture
order: 99
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:516
source: chrome/browser/resources/settings/site_settings/site_settings_page.ts:553
source: chrome/browser/resources/settings/route.ts:53
source: components/content_settings/core/browser/content_settings_registry.cc
source: chrome/browser/ui/webui/settings/settings_ui.cc:411
source: chrome/browser/ui/webui/settings/settings_localized_strings_provider.cc:4322
---

Lists Helm's less common site permissions with each one's label, address and default. Most work like camera or location. Sites have to ask first, and you can block them for all sites.

## Steps

1. Press <kbd>⌘,</kbd> to open **Settings**.
2. Click **Privacy and security** in the sidebar.
3. Click **Site settings**.
4. Click **Additional permissions** or **Additional content settings** to expand the list.
5. Click the item and pick a **Default behavior**.

## Additional permissions

| Label | Address | Default |
|---|---|---|
| **Background sync** | `helm://settings/content/backgroundSync` | Recently closed sites can finish sending and receiving data |
| **Motion sensors** | `helm://settings/content/sensors` | Sites can use motion sensors |
| **Protocol handlers** | `helm://settings/handlers` | Sites can ask to handle protocols |
| **MIDI device control & reprogram** | `helm://settings/content/midiDevices` | Sites can ask to control and reprogram your MIDI devices |
| **USB devices** | `helm://settings/content/usbDevices` | Sites can ask to connect to USB devices |
| **Serial ports** | `helm://settings/content/serialPorts` | Sites can ask to connect to serial ports |
| **File editing** | `helm://settings/content/filesystem` | Sites can ask to edit files and folders on your device |
| **HID devices** | `helm://settings/content/hidDevices` | Sites can ask to connect to HID devices |
| **Payment handlers** | `helm://settings/content/paymentHandler` | Sites can install payment handlers |
| **Augmented reality** | `helm://settings/content/ar` | Ask when a site wants to create a 3D map of your surroundings or track camera position |
| **Virtual reality** | `helm://settings/content/vr` | Sites can ask to use virtual reality devices and data |
| **Your device use** | `helm://settings/content/idleDetection` | Sites can ask to know when you're actively using your device |
| **Window management** | `helm://settings/content/windowManagement` | Sites can ask to manage windows on all your displays |
| **Fonts** | `helm://settings/content/localFonts` | Sites can ask to use fonts installed on your device |
| **Automatic picture-in-picture** | `helm://settings/content/autoPictureInPicture` | Sites can enter picture-in-picture automatically. See [[auto-picture-in-picture]] |
| **Scrolling and zooming shared tabs** | `helm://settings/content/capturedSurfaceControl` | Sites can ask to scroll and zoom shared tabs |
| **Web app installations** | `helm://settings/content/webAppInstallations` | Sites can ask to install web apps on your device |
| **Local network** | `helm://settings/content/localNetwork` | Sites can ask to access other devices on your local network |
| **Apps on device** | `helm://settings/content/loopbackNetwork` | Sites can ask to access other apps and services on this device |

## From Additional content settings

| Label | Address | Default |
|---|---|---|
| **Zoom levels** | `helm://settings/content/zoomLevels` | A list of sites you've zoomed in or out on. Click the delete button to reset one |
| **Auto-verify** | `helm://settings/content/autoVerify` | On. Sites can help verify you're not a bot |
| **Automatic full screen** | `helm://settings/content/automaticFullScreen` | Off. Sites need you to click before going full screen, except any listed as allowed |
| **Performance** | `helm://settings/performance` | Opens the Performance page |

## Good to know

- Each permission page has a **Customized behaviors** list for single sites. **USB devices**, **Serial ports** and **HID devices** also list the devices you've allowed each site to use.
- A few of Chrome's items don't appear in Helm on the Mac. **Bluetooth devices**, **Bluetooth scanning**, **Hand tracking** and **Keyboard override** are turned off, and Helium hides **Intrusive ads**. uBlock Origin blocks ads instead (see [[block-ads]]).
- To change any of these for one site, see [[site-settings-one-site]].
