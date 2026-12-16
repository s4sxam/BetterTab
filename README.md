# BetterTab V2.1

BetterTab V2.1 adds a website transfer panel, local screen time and five new widgets to the live wallpaper edition. This is a custom build based on [BetterTab by Rahul Codes](https://github.com/rahul-codes-insta/better-tab).

![Weather, screen time and widgets around the clock in a test profile](assets/widgets-preview.jpg)

## Install or update

**Already using V2?** First open **Settings → Backup → Export** and keep your original media files. For an in-place upgrade, close your BetterTab tabs, extract the new ZIP, then copy the **contents** of BetterTab-V2.1 into the folder your browser currently loads. The new manifest.json should replace the previous manifest.json at the same level. Keep the path unchanged. On the extensions page, click **Reload** and review any new permissions. Refresh open websites so the new overlay can load.

**For a separate installation**

1. Extract the ZIP to a permanent location. If you already have the unpacked **BetterTab-V2.1** folder, use it directly.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge and switch on **Developer mode**.
3. Disable the previous BetterTab version so only one extension controls new tabs and monitors transfers. Choose **Load unpacked**, select **BetterTab-V2.1** and open a new tab. Review any prompts from the browser.
4. Refresh websites that were open before installation.
5. If needed, import your previous JSON file under **Settings → Backup → Import**. In V1, enable **Advanced** to find Backup.

A new folder may have separate storage. A backup can transfer apps, modes, notes, widget settings and habit check-ins. Keep it private. Personal media and the optional depth model stay in their original browser storage. Re-add media from your files if needed. Screen-time totals and monitoring preferences are excluded from backups.

## Monitor file transfers

The small panel appears during supported file transfers on regular web pages. It shows uploads in lilac and downloads in mint. A file with a known total shows its percentage complete, percentage remaining, amount left and estimated time. Rates are measured in bytes per second using recent samples. Actual rates can fluctuate.

![A test upload and download running at the same time](assets/transfers-preview.jpg)

- Press **−** to minimize the panel or **+** to expand it. Press **×** to dismiss the displayed transfers on that page. The transfers continue.
- Use **Settings → Transfers & screen time** to move the panel or turn off the overlay, download monitoring or upload monitoring independently.
- Use **+ → Widgets → Transfer speeds** to follow transfers from the new-tab page. In a compact widget, scroll through concurrent transfers. Right-click and choose **Appearance** to select the larger size.
- The meter covers supported browser file transfers. It excludes other programs, general page traffic and streaming bandwidth. Browser-internal pages, restricted sites and private windows do not get the panel.
- Browser-managed downloads use the browser's own byte counts. When file size is unknown, the panel shows the measured rate and transferred amount. The ETA appears after progress samples arrive.
- Upload monitoring observes standard file and binary uploads from the main page. Measurable XMLHttpRequest uploads get live numbers. Fetch uploads with a direct file body and some cross-origin uploads can show start and finish only. Chunked uploads may appear per request. Some custom transports, frames, worker uploads and regular form navigations are outside its scope. Very short transfers are filtered to prevent flashing.
- The monitor uses sizes, timing and status. It does not save file contents, filenames or transfer addresses. Turn off **Website uploads** and refresh a page if it has a compatibility problem.

## Add widgets

Click the **+** in the dock, choose **Widgets**, then search or select a card. Drag its header to move it. Right-click to edit the widget, change its appearance or remove it. New cards favor the sides to leave the clock visible.

| Widget | How to use it |
| --- | --- |
| Weather | Choose a city or select **Use my location** in widget settings. Resize for hourly and daily forecasts, humidity, wind and UV. |
| Rain outlook | See precipitation chances for the next six hourly slots, current temperature and peak chance. Each weather widget can have its own city. Set a shared city and temperature unit in **Settings → Weather**. |
| Transfer speeds | See current upload and download rates, progress and time remaining. No speed test or separate file download is required. |
| Screen time | Choose **Start tracking** to opt in. **All sites** opens today’s breakdown and a seven-day report. |
| Daily habit | Click the habit name to rename it and click a day to check it off or undo it. Add another card for a separate habit. |
| Countdown | Click the event name to choose a date. The card counts calendar days and shows elapsed days after the event. |

## Screen time and privacy

Tracking starts off. Only the active website in the focused browser window counts. Background tabs, minimized windows, private tabs, internal pages and time after one minute of system inactivity are excluded. The time history keeps hostname totals for today and the previous six local calendar days. Paths, query strings and page titles are excluded. Subdomains are listed separately.

Use **Settings → Transfers & screen time → View sites** to pause or restart collection. **Clear history** removes saved totals. Removing a display widget alone keeps these preferences unchanged.

V2.1 adds **downloads** for progress, **idle** to pause site timing and **alarms** for periodic time accounting. It uses the existing website permissions for the panel and file progress observers on HTTP and HTTPS pages. The browser may describe the downloads permission as managing downloads. The panel only displays status and never cancels or pauses your files.

## Play a live wallpaper

Click the scene name at the lower left, or use **Settings → Wallpaper & motion**. On smaller windows, look for the landscape icon below the mode switch.

- Choose **Aurora**, **Fireflies**, **Rainfall** or **First snow**. Each one runs locally. The four original still photos remain available.
- Select **Add video** and choose a browser-compatible MP4 or WebM file. Videos play muted on a loop and fill the tab. A short landscape clip usually looks best. Try H.264 MP4 or VP9 WebM if a file cannot play.
- Use the play or pause button next to the scene name. Change the speed from **0.5× to 2×** or adjust dimming in the same settings section. These preferences and the selected wallpaper belong to the current mode. Blur follows your shared or separate mode settings.
- Switch to another tab to pause the animation automatically. If your operating system requests reduced motion, use Play to start it manually.
- Press **Alt + Z** or click the corner icon on the lower right for an unobstructed view. Click anywhere or press **Esc** to return.
- Select **Add photo** for a static background. The optional **3D Wallpaper Engine** creates a foreground cutout on a still photo. For videos, the clock sits in front and the first frame supplies the clock color palette.

Personal media is copied to the browser's local storage. Deleting it in **My library** removes the local copy and switches affected modes to Mountains. The source file stays on your device.

## Tools

Choose **Tools** at the upper right or press **Alt + T** while the page has focus. If your browser uses the shortcut, use the button. Press **Esc** to close the panel.

| Tool | What you can do |
| --- | --- |
| Calculator | Type an expression or use the keypad. Try `(125+75)*15%`. Press Enter to use the result. |
| Unit converter | Convert length, mass, temperature, speed, area, volume, time and data. Swap the units in one click. |
| QR code | Turn a link or text into a QR code and save the PNG locally. |
| Text tools | Count words and characters, change case, trim spacing, remove duplicate lines or save a text file. |
| Colors | Copy HEX, RGB or HSL values, check contrast with black or white and sample a wallpaper color. The screen picker depends on browser support. |
| Date calculator | Count days between dates or add and subtract calendar days. |
| Stopwatch | Start, pause, record laps and resume. The stopwatch keeps running while the tool panel is closed. |
| Sound mixer | Mix soft rain, ocean waves and brown noise. Press Play to start. The mix continues in this tab until you pause it or close the tab. |

Tool inputs, laps and mixes last only for this tab. Use Notes or export a text file for anything you want to keep.

## Existing features

Use **+** in the dock for apps and widgets. Drag an app to reorder it or right-click to edit it. Switch **Chill** and **Work** at the upper left. The clock and wallpaper settings change with the mode. The original app search, Notes, weather, widgets, night mode and supported streaming shortcuts remain available.

## Privacy and updates

The tools and live scenes run on your device. The extension still has broad website access for existing features, including fetching icons. The original Gmail account discovery can check Gmail using your browser session. The existing streaming scripts run on supported sites for watch progress. Search, weather, connected widgets and optional model downloads can contact their respective services.

This custom edition uses manual updates. The original automatic release checker and installer have been removed so an upstream release cannot replace your V2 changes. Export a backup before updating. When replacing the files of the same unpacked installation, keep the directory path and click **Reload** on the extension card.

## Credits

- Original BetterTab code and assets by Rahul Codes, supplied under the [MIT license](LICENSE).
- QR Code Generator for JavaScript 2.0.4 by Kazuhiko Arase, [MIT license](vendor/qr/LICENSE).
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) and the optional [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) model power the photo engine.
- [Inter](https://rsms.me/inter/) and [Oswald](https://fonts.google.com/specimen/Oswald) are distributed under the SIL Open Font License.

