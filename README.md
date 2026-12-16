# BetterTab V2.1.1

Version 2.1.1 fixes a recurring Gmail sign-in prompt in Brave. BetterTab no longer checks the Gmail inbox feed at startup, on tab changes or in the background. Click your Gmail shortcut to open the inbox as usual.

**BetterTab V2.1** is a privacy-focused, customizable browser New Tab extension built with Manifest V3. It combines live & 3D depth-layered wallpapers, a floating website file-transfer monitor, local 7-day screen time tracking, customizable widgets, built-in productivity tools, and separate **Chill** and **Work** modes.

This is a custom edition based on [BetterTab by Rahul Codes](https://github.com/rahul-codes-insta/better-tab).

![BetterTab New Tab Preview](assets/screenshot.jpg)

![Weather, screen time and widgets around the clock in a test profile](assets/widgets-preview.jpg)

---

## Key Features

- **Live & Depth-Layered Wallpapers**: Built-in animated scenes (**Aurora**, **Fireflies**, **Rainfall**, **First snow**), still mountain/landscape photos with clock-behind-foreground depth cutouts, custom **MP4 / WebM** video loops, and custom photos.
- **On-Device 3D Wallpaper Engine**: Uses ONNX Runtime Web + Depth Anything V2 Small (~27 MB optional download) directly in your browser to turn any photo into a depth-masked wallpaper where the clock tucks behind foreground elements.
- **Website File Transfer Monitor**: Floating corner overlay on regular websites and a **Transfer speeds** widget showing live upload/download rates, percentage, remaining bytes, and ETA.
- **Local Screen Time Tracker**: Opt-in per-website daily time tracking (last 7 days) with automatic idle detection—stored strictly on your device.
- **Rich Widget Grid**: Drag-and-drop, snap-to-grid or free-move widgets including **Weather**, **Rain outlook**, **Transfer speeds**, **Screen time**, **Daily habit**, **Countdown**, **To-do**, **World clock**, **App folder**, **Pomodoro**, **Notes**, **Calendar**, **Events**, **GitHub**, **GitLab**, **Jira**, **Gmail accounts**, **Pinterest**, and **Quick capture**.
- **Built-in Tools (`Alt + T`)**: Calculator, Unit Converter, QR Code Generator, Text Tools, Color Picker & Contrast Checker, Date Calculator, Stopwatch, and Ambient Sound Mixer.
- **Chill & Work Modes**: Up to 5 customizable modes, each with its own apps, wallpaper, clock styling, and widgets.
- **App Bar, Search & Keep Watching**: Unified app/web search bar across 15 engines, automatic icon lookup, and **Keep watching** progress cards for Prime Video, Netflix, and JioHotstar.
- **JSON Backup & Restore**: Export/import your apps, modes, widgets, notes, and settings anytime.

---

## How to Add the Extension (Step by Step)

BetterTab V2.1 works on **Google Chrome**, **Microsoft Edge**, **Brave**, **Arc**, and other Chromium-based browsers.

### Step 1: Get the Extension Files
**Option A — Download ZIP from GitHub**
1. Click the green **Code** button on the GitHub repository page and choose **Download ZIP**.
2. Extract the downloaded ZIP file to a permanent folder on your computer (for example, `Documents/BetterTab-V2.1`).
   > **Important:** Do not delete or move this folder after loading the extension—your browser reads the extension directly from this location.

**Option B — Clone with Git**
```bash
git clone https://github.com/s4sxam/BetterTab.git
```
Ensure the folder you select in Step 4 is the directory that directly contains `manifest.json`.

### Step 2: Open Your Browser's Extensions Page
Open a new tab and go to the extensions page for your browser:
- **Google Chrome**: `chrome://extensions`
- **Microsoft Edge**: `edge://extensions`
- **Brave**: `brave://extensions`

### Step 3: Enable Developer Mode
1. Look for the **Developer mode** toggle (top-right in Chrome/Brave, or bottom-left/top-right in Edge).
2. Switch **Developer mode** **ON**.

### Step 4: Load the Unpacked Extension
1. Click **Load unpacked**.
2. Browse to the extracted/cloned folder and select the folder containing `manifest.json`.
3. Confirm any permission prompts shown by the browser.
4. *(Recommended)* If you had an older version of BetterTab installed, disable or remove the old version first so only one extension controls your New Tab page.

### Step 5: Start Using BetterTab
1. Open a **New Tab** (`Ctrl + T` / `Cmd + T`). If the browser asks whether to keep BetterTab as your New Tab page, click **Keep it**.
2. Refresh any websites that were already open before installation so the transfer overlay and content scripts can attach.

---

## Updating from an Earlier Version

1. Open **Settings → Backup → Export** and save your JSON backup file. Keep any personal video/photo wallpaper files separately.
2. Close open BetterTab new-tab pages.
3. Extract or pull the latest files into the **exact same folder** your browser currently loads (so `manifest.json` replaces the previous `manifest.json` at the same path).
4. Go to `chrome://extensions` (or `edge://extensions`), find **BetterTab V2.1**, and click the **Reload** icon.
5. Refresh open websites so the updated overlay script loads.

*(A separate installation folder creates separate browser storage; if switching folders, import your JSON backup under **Settings → Backup → Import** and re-add personal media files.)*

---

## Running as a Local Web Preview (Optional)

You can also preview the New Tab UI and 3D Wallpaper Engine as a standalone web page using Node.js:

```bash
npm install
npm run dev
```

Then open `http://localhost:3000` in your browser.

> **Note:** Browser-extension APIs (cross-tab website upload/download overlay, background screen-time tracking, streaming site **Keep watching** observers, and `chrome.identity` Pinterest OAuth) only run when loaded as an unpacked browser extension. Everything else—clock, wallpapers, 3D Wallpaper Engine, Notes, Tools, widgets, and local storage—works in the web preview.

---

## Monitor File Transfers

The compact floating panel appears on regular HTTP/HTTPS web pages during supported uploads and downloads. Uploads appear in lilac and downloads in mint, showing progress percentage, remaining bytes, live transfer rate, and estimated time remaining.

![A test upload and download running at the same time](assets/transfers-preview.jpg)

- Press **−** to minimize, **+** to expand, or **×** to dismiss the panel on that page (transfers continue in the background).
- Configure placement (**Bottom left**, **Bottom right**, **Top right**) or toggle download/upload monitoring independently in **Settings → Transfers & screen time**.
- Add the **Transfer speeds** widget (**+ → Widgets → Transfer speeds**) to watch active transfers from your New Tab page.
- Browser-internal pages, restricted sites, and incognito/private windows are excluded.

---

## Widgets

Click **+** in the dock, switch to **Widgets**, and select or search for a card. Drag a widget by its top bar to move it, or right-click it for appearance (**Default**, **Glass**, **Dark**, **Clear**), size (`2×2`, `2×4`, `4×2`, `4×4`), and widget settings.

| Widget | Description |
| --- | --- |
| **Weather** | City or geolocation weather with resizable hourly/daily forecast, humidity, wind, and UV. |
| **Rain outlook** | Next 6 hourly precipitation chances, current temperature, and peak chance. |
| **Transfer speeds** | Live upload/download speeds, progress bars, and time remaining on your New Tab page. |
| **Screen time** | Daily site breakdown and 7-day history report (opt-in). |
| **Daily habit** | Track a daily habit across calendar days; add multiple cards for multiple habits. |
| **Countdown** | Count down calendar days to an event (and elapsed days afterward). |
| **To-do** | Lightweight checklist widget (add multiple lists). |
| **World clock** | Track up to 4 time zones at a glance. |
| **App folder** | Group shortcuts into a compact folder widget. |
| **Pomodoro** | Focus timer with work/break cycles. |
| **Notes** | Quick preview and access to your saved notes. |
| **Calendar / Events** | Month view and ICS calendar agenda feed. |
| **GitHub / GitLab / Jira** | Contribution graph, merge requests, and assigned issues. |
| **Gmail accounts** | Right-click the widget and choose **Settings → Account shortcuts** to set how many shortcuts to show. They follow Google's sign-in order. Turn off **Use saved labels** if an account name is out of date. |
| **Pinterest** | Display pins from public boards/profiles or connected account feeds. |

---

## Play a Live Wallpaper & 3D Engine

Click the scene pill in the lower-left corner or open **Settings → Wallpaper & motion**:

- **Built-in Live Scenes**: **Aurora**, **Fireflies**, **Rainfall**, and **First snow** render locally on canvas.
- **Built-in Depth Photos**: **Mountains**, **Dusk**, **Glen**, and **Mist** include foreground cutouts so the clock sits behind the landscape.
- **Custom Videos & Photos**: Upload **MP4** or **WebM** loops (saved locally in IndexedDB) or still images.
- **Playback Controls**: Play/pause, speed (**0.5× to 2×**), dimming (**0–70%**), and blur (**0–20**).
- **3D Wallpaper Engine**: Download the optional ~27 MB depth model to automatically separate foreground and background on your own photos, touch up edges with a brush, and customize clock height, fade, and palette colors.

---

## Tools & Keyboard Shortcuts

Open **Tools** in the top-right corner or press **`Alt + T`**:

| Tool | Capabilities |
| --- | --- |
| **Calculator** | Keyboard & keypad expressions like `(125+75)*15%` with instant history. |
| **Unit converter** | Length, mass, temperature, speed, area, volume, time, and data with one-click swap. |
| **QR code** | Generate QR codes for links or text and download as PNG. |
| **Text tools** | Word/character counts, case transforms, whitespace cleanup, duplicate line removal, and `.txt` export. |
| **Colors** | Convert HEX/RGB/HSL, check black/white contrast ratios, and sample wallpaper palette colors. |
| **Date calculator** | Days between dates and date offset arithmetic. |
| **Stopwatch** | Lap timer that keeps running while the panel is closed. |
| **Sound mixer** | Mix soft rain, ocean waves, and brown noise locally in the tab. |

### Keyboard Shortcuts
- **`Alt + T`**: Open or close **Tools**
- **`Alt + Z`**: Zen mode (wallpaper only; click or press **`Esc`** to return)
- **`/`** (or type anywhere): Focus the search bar
- **`Arrow Left` / `Arrow Right`**: Navigate dock tiles
- **`Esc`**: Close open menus, dialogs, or Zen mode

---

## Screen Time & Privacy

- **Tracking starts off** by default. Only the active website in the focused window counts; background tabs, minimized windows, incognito/private tabs, internal pages, and time after 1 minute of inactivity are excluded.
- History stores hostname totals for **today and the previous 6 local calendar days**—never URLs, paths, query strings, or page titles.
- Use **Settings → Transfers & screen time → View sites** to pause, resume, or clear saved history.

### Extension Permissions Explained

| Permission | Purpose |
| --- | --- |
| `storage` & `unlimitedStorage` | Save apps, widgets, settings, notes, custom icons, and local media wallpapers on your device. |
| `downloads` | Read browser download progress, speed, and remaining bytes for the transfer monitor. |
| `idle` & `alarms` | Pause screen-time tracking after 1 minute of inactivity and run periodic accounting. |
| `favicon` | Fallback icon resolution for bookmarked websites. |
| `geolocation` | Optional current-location lookup when **Use my location** is chosen for weather. |
| `host_permissions` (`<all_urls>`) | Display the optional transfer overlay on HTTP/HTTPS pages, observe page uploads, fetch site icons, and support streaming **Keep watching** cards. |

---

## Project Structure

```text
├── manifest.json          # Chrome/Edge Manifest V3 extension configuration
├── newtab.html            # Main New Tab application entry
├── engine.html            # 3D Wallpaper Engine page (ONNX depth segmentation)
├── styles.css             # Core layout, dock, clock, and settings styles
├── v2.css / tools.css / activity.css / engine.css
├── server.js              # Optional Express static server for local web preview
├── package.json           # Node.js scripts (dev, start, build, lint)
├── js/                    # Modular ES modules (app, widgets, tools, activity, engine, etc.)
├── assets/                # Built-in wallpapers, foreground masks, fonts, and app icons
└── vendor/                # Bundled ONNX Runtime Web (ort) and QR code libraries
```

---

## Privacy & Updates

- All tools, live scenes, notes, transfer stats, and 3D depth processing run locally on your device.
- Weather, search, icon lookup, connected widgets and optional 3D model downloads can contact their respective services. Gmail shortcuts use locally stored labels and the bundled Gmail icon.
- This custom edition uses **manual updates**: automatic remote update checks are disabled so upstream releases do not overwrite your customizations.

---

## Credits & License

- Original BetterTab code and assets by Rahul Codes, distributed under the [MIT License](LICENSE).
- QR Code Generator for JavaScript 2.0.4 by Kazuhiko Arase ([MIT License](vendor/qr/LICENSE)).
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) and [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) power the 3D Wallpaper Engine.
- [Inter](https://rsms.me/inter/) and [Oswald](https://fonts.google.com/specimen/Oswald) fonts are distributed under the SIL Open Font License.
