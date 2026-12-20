# Changelog

All notable changes to Youwee will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **TikTok channels** - The Channels page now accepts TikTok profile links (`tiktok.com/@name`): fetch a creator's videos, follow them and auto-download new ones. TikTok sometimes blocks profile requests; using cookies can help
- **Paste on the Channels page** - A Paste button next to the channel URL box pastes the first link from the clipboard and fetches the channel right away
- **Remember window size** - Youwee now reopens at the size and position you left it, including maximized
- **Update all dependencies** - When yt-dlp, FFmpeg, Deno or gallery-dl have a new version, an Updates button with the number of updates appears above the Light/Dark toggle in the sidebar. It lists each new version and updates them all with one click. Settings → Dependencies also has Check all and Update all buttons. Updating waits until no download is running, and system-installed tools are never touched
- **Locate moved files** - Library entries whose file is missing now have a Locate file button to point them at the file's new location. The missing state also updates when you return to Youwee or Open Folder fails, instead of after up to 30 seconds
- **Download folder per channel** - Each followed channel can have its own download folder (in the channel's settings or the folder button on its page). New follows keep the Channels folder chosen at that time
- **Open channel page** - Followed channels have an Open channel button on their page and in the followed channels list
- **Subtitles on the Channels page** - The Channels settings bar now has the CC (subtitle) button. It edits the same subtitle settings as the YouTube page

### Fixed

- **Download subtitles into the Subtitle Workshop** - "Load in Editor" in Download Subtitles now really downloads the chosen track and opens it, instead of always failing with "An unexpected error occurred". The list also shows an error when subtitles cannot be fetched, instead of a made-up list of languages
- **Settings cut off in small windows** - Settings and other scrolling panels now fit narrow windows instead of hiding content past the right edge
- **Faster Library multi-select** - Selecting entries in a large Library now responds right away instead of lagging about a second per click
- **Windows installer icon** - The Windows setup `.exe` now shows the Youwee icon instead of the default NSIS icon
- **Embedded subtitles** - Turning on "Embed in video" no longer leaves a separate subtitle file next to the video. The file is still kept when the format cannot hold subtitles
- **Re-download uses your settings** - Re-downloading a Library entry now applies the current subtitle, embed thumbnail/metadata, codec, SponsorBlock and speed limit settings, and keeps the entry's time range, instead of fixed defaults
- **Delete subtitle files with media** - "Delete media files too" now also removes the subtitle files saved next to the video
- **Channel auto-download uses your settings** - Auto-downloads now apply the YouTube page subtitle, embed thumbnail/metadata, SponsorBlock, speed limit and filename settings, like manual Channels downloads
- **Channel auto-download only takes new uploads** - Auto-download now downloads only the videos found in that check, not every older video still marked new
- **Separate Channels download folder** - Changing the folder on the Channels page no longer changes the YouTube page folder (and the other way round), and auto-downloads save to the channel's folder
- **Check channels now** - The refresh button in the followed channels list now really checks every channel for new videos, shows that it is checking and reports the result. The tray Check Now item checks right away instead of waiting for the next interval
- **Channel selection after download** - Videos downloaded from the Channels page are no longer kept selected
- **Followed channels keep their folder** - Channels followed before this version are pinned to the current Channels folder once, so changing the Channels folder later only affects newly followed channels

## [0.22.0] - 2026-12-05

### Added
- **Audio track language** - Choose which audio language to download for videos with multiple dubbed tracks, from a new Audio button next to CC in the YouTube quick settings: keep the Original track, use the first available language from your Preferred list, or keep several languages as separate tracks in one file (Multi-track). Each pending queue item also has an Audio track button that lists the languages that video actually has, so you can override the choice per video. When a video doesn't have the selected language, the original audio is downloaded
- **Per-video subtitle picker** - Each pending queue item now has a Subtitles button that lists the subtitle tracks the video actually has (uploaded, auto-generated and auto-translated), so you can pick exact languages such as `zh-TW` or `en-US` for that video instead of the fixed list in CC
- **Subtitles on the Universal page** - The Universal page now has the same CC subtitle setting as the YouTube page, plus the per-video Subtitles button, so subtitles can be downloaded from other sites too
- **Select multiple Library items** - The Library now has a Select button: tick items one by one or use Select all, then remove them all at once, optionally deleting their media files too
- **Referer and threads per link** - Pending items on the Universal page have a new Referer button to set the page the video plays on (needed by many direct `.m3u8` links) and the number of fragment threads, for that link only. Before, these were only available as global advanced options that applied to every download. The button is highlighted for `.m3u8` links
- **Resume throttled .m3u8 downloads** - For direct `.m3u8` links, yt-dlp now retries a failed fragment up to 10 times, waiting longer each time (up to 30s), so downloads continue after a site briefly blocks them with HTTP 403. If the download still fails with 403 and auto retry is on, Youwee waits at least 30 seconds and continues with half the fragment threads

### Fixed
- **Safari cookies** - Using Safari as the cookie browser no longer fails with "custom safari cookies database not found". Youwee was passing a profile name left over from another browser (`safari:Default`), which yt-dlp reads as a cookie file path. Safari now always uses its default cookie store, and switching browsers resets the profile so the new browser picks its own
- **Gallery re-downloads** - A gallery link (such as a profile) can now be downloaded again: files already in the folder are skipped and only new or deleted files are fetched. Before, Youwee kept a permanent list of downloaded files, so a profile was skipped completely even after its folder was deleted. Completed Gallery items now have a Download again button and show how many files were new or already downloaded, and adding the same link again no longer asks about a duplicate
- **Gallery in Library** - A gallery download now shows in the Library as one entry per link, named after its folder (e.g. `instagram/username`) with the real size instead of "Unknown". Open folder goes to that folder, and Re-download from the Library uses gallery-dl instead of yt-dlp
- **Stop in Channels** - Stop download on the Channels page now stops the whole queue. Before, only the current video stopped (marked as failed) and the next selected videos kept downloading. Stopped videos go back to not downloaded
- **Partial files after stopping** - Stopping downloads now removes the partial files yt-dlp leaves behind (`.part`, `.ytdl`, fragments and unmerged video/audio streams) from the download folder
- **Extension download prompt** - The "External request … wants to start downloading immediately" popup now actually works. Before, the download started no matter which button you pressed, and since 0.21 the popup showed on every download. Links you send are added to the queue first, then you can choose Always start, Start now, or Queue only. Always start (or the new Settings → Extension → Start extension downloads without asking toggle) stops the popup for the browser extension

## [0.21.0] - 2026-11-13

### Added
- **Browser extension X/Twitter download buttons** - Add a Download button to the action bar of every video post on X/Twitter, next to Bookmark, instead of the fixed floating button, so each video on the page downloads separately
- **AppImage delta updates** - Embed AppImage update information and publish a `.zsync` file with each Linux release so AppImageUpdate, AppImageLauncher, and other AppImage managers can download only the changed parts
- **Filename metadata position** - Choose whether filename metadata goes before or after the video title in Settings → Download, so filenames can start with the title (playlist/queue numbering still comes first)
- **First-run quality setup** - A setup dialog on first launch offers to switch yt-dlp from the bundled build to Stable and to install FFmpeg, so high-quality downloads (1080p+, 2K, 4K with audio) work out of the box. It shows only the steps still missing, appears automatically once, and can be reopened from the download Guide. It replaces the FFmpeg prompt that appeared on every launch, and Settings → Dependencies now shows download progress for yt-dlp as well
- **One-click gallery-dl install** - Install and update gallery-dl from Settings → Dependencies or right from the Gallery page on Windows and x86_64 Linux, using the official release from Codeberg with checksum verification and download progress. On macOS, where there is no official standalone build, Youwee shows the Homebrew command to copy and a re-check button. A system gallery-dl is still preferred when present
- **Infistar AI provider** - Infistar (sponsor) is now available in Settings → AI → Choose AI Provider: an OpenAI-compatible gateway for Claude, GPT, Gemini, Grok, DeepSeek and more with one API key, for video summaries and subtitle translation. The model list follows Infistar's live catalog (164 chat models grouped by brand, cached for a day). Youwee users get CNY 5 free when signing up through the in-app link

### Fixed
- **Linux launcher category** - Add `AudioVideo`, `Video`, and `Network` categories to the Linux desktop entry so Youwee no longer appears under "Other" in application menus
- **YouTube bot check message** - Show a dedicated error when YouTube asks to "confirm you're not a bot", pointing to cookies in Settings → Network & Auth or a network/proxy change, instead of the misleading "This video requires sign-in" message
- **Age-restricted YouTube quality notice** - Log a clear explanation when YouTube requires account age-verification for an age-restricted video, which limits yt-dlp to low-quality formats (usually 360p) instead of silently downloading them
- **Browser cookie errors** - When Youwee can't read browser cookies, the dialog now shows the real cause: macOS blocking access (with a button to open Full Disk Access settings), a missing browser profile, or a locked database. Before, a missing or blocked profile was reported as "Chrome is currently open", so closing the browser never helped. The dialog is now translated
- **Gallery "Open Dependencies" button** - The button in the Gallery page's "gallery-dl is required" banner now opens Settings → Dependencies instead of the General tab

### Changed
- **Dependency updates** - Updated Tauri to 2.12 with all Tauri plugins, React 19.3, Vite 8.3, i18next 27, react-i18next 18, Biome 2.6, Radix UI, lucide-react, and other frontend packages, plus Rust crates including zip 9 and rusqlite 0.42

## [0.20.4] - 2026-09-20

### Fixed
- **Browser extension download settings** - Preserve global Youwee download settings such as container, output folder, playlists, and subtitles when a browser extension starts a download
- **AppImage runtime compatibility** - Rebuild Linux AppImages without bundled Wayland, GLib, and GStreamer runtime libraries that can conflict with newer Mesa and WebKitGTK, preventing blank startup windows on modern Linux distributions
- **Auto subtitle language selection** - Respect selected languages for automatic subtitles instead of requesting every available or translated subtitle language
- **Flatpak startup compatibility** - Use the stable GNOME Platform 49 runtime while WebKitGTK 2.52 startup crashes are investigated, avoid initializing the unavailable system tray runtime inside Flatpak, and smoke-test the packaged app under Xvfb in CI

### Changed
- **AppImage release validation** - Validate the rebuilt AppImage runtime layout in Linux CI and re-sign the finalized artifact for updater integrity
- **Firefox extension signing order** - Sign the Firefox extension only after all desktop and Flatpak packages build successfully, preventing failed releases from consuming an AMO version

## [0.20.3] - 2026-08-23

### Fixed
- **Linux deep-link package metadata** - Normalize the `.deb` desktop MIME entry so the release packaging validation completes reliably

### Changed
- **Linux package CI validation** - Build and inspect the `.deb` package in CI to verify that Youwee deep-link desktop entries preserve URL requests

## [0.20.2] - 2026-08-23

### Fixed
- **macOS Monterey queue add** - Fixed the Add button doing nothing on older macOS WebViews that do not support modern browser UUID APIs
- **Linux Firefox extension deep links** - Pass `youwee://` URLs through the packaged `.deb` desktop entry so Download now requests reach Youwee

## [0.20.1] - 2026-08-01

### Added
- **Plugin Store** - Added a dedicated Settings menu to discover and install verified plugin packages from the live GitHub catalog
- **Filename metadata** - Added an optional Download setting to prefix filenames with selected video details such as upload date, views, uploader, duration, resolution, or video ID
- **Romanian language** - Added Romanian translations for the app interface
- **Uzbek language** - Added Uzbek translations for the app interface
- **Turkish language** - Added Turkish translations for the app interface

### Fixed
- **AppImage icons** - Updated Tauri build tooling and compatible dependencies so Linux AppImage packages keep their desktop icon metadata

## [0.20.0] - 2026-07-08

### Added
- **Japanese language** - Added Japanese translations for the app interface
- **Spanish language** - Added Spanish translations for the app interface
- **Universal codec selection** - Added video codec choices to Universal downloads
- **Long video AI Summary** - Added format options and connected multi-part summaries so detailed summaries for long videos preserve more context
- **Linux Flatpak package** - Added a Flatpak release bundle for Linux users on modern distributions where AppImage may require extra FUSE packages

### Changed
- **Flatpak updates** - Skip the built-in AppImage updater when Youwee runs from Flatpak so updates can be managed by Flatpak instead

### Fixed
- **Windows titlebar maximize** - Fixed double-clicking the custom titlebar on Windows maximizing and immediately restoring the window
- **Open in folder actions** - Routed file reveal actions through Youwee's platform-aware app command for more reliable folder opening
- **Dependency detection** - Added `~/.local/bin` to Unix dependency lookup so GUI-launched apps can find user-installed tools more reliably
- **Firefox cookie profiles** - Use the real Firefox profile folder or absolute profile path from `profiles.ini` for browser-cookie downloads while keeping display names in Settings
- **Unicode download titles** - Preserve Unicode video titles from metadata and UTF-8 final file paths instead of falling back to lossy progress output
- **Pasted text URLs** - Extract HTTP(S) links from pasted text across Download, Universal, Gallery, and metadata inputs
- **Windows safe filenames** - Harden yt-dlp filename handling on Windows with path-aware trimming and Windows-safe filename rules without changing output templates
- **OpenAI summaries** - Automatically adjust OpenAI and OpenAI-compatible Proxy sampling parameters so legacy and reasoning models can generate summaries without 400 errors

## [0.19.0] - 2026-06-30

### Added
- **Library collections** - Added automatic Library collections for expanded playlists, channel downloads, and split chapter files
- **Library delete behavior** - Added a setting to choose whether deleting a Library item also deletes the media file
- **Frame rate** - Added an option to prefer 30 FPS downloads in Download, Universal, and Channels, with a clear quality warning
- **Downloaded video memory** - Added an optional setting to detect videos already in Library across Download, Universal, Gallery, and Channels, with ask, skip, or allow duplicate handling
- **Split tool** - Added an optional item action to split completed media files into named segments using FFmpeg

### Changed
- **Library history** - Removed the max history entries setting so Library can keep downloaded video records until users delete them
- **Library summaries** - Refined Library item actions and moved full AI summaries into a dedicated reader dialog with text size controls
- **Queue download folders** - Ask whether queued items should use the new folder when the global download folder changes

### Fixed
- **Extension cold-start links** - Fixed browser extension download links opening Youwee without adding the video on cold app launch
- **AI Summary numbering** - Fixed ordered lists restarting at 1 when rendered with blank lines between topics
- **Channel fetch controls** - Added a stop action for channel video fetching and avoided re-fetching when opening a just-browsed followed channel
- **Duplicate dialog thumbnails** - Fixed already-downloaded video dialogs showing a placeholder when the Library entry already has a thumbnail
- **Settings icons** - Fixed oversized Font Awesome icons breaking Settings layouts when icon CSS is unavailable

## [0.18.0] - 2026-06-29

### Added
- **Queue file numbering** - Added an option to prefix regular queued downloads with their queue order
- **Queue output folder** - Added a queue item action to choose a download folder for individual downloads
- **yt-dlp advanced options** - Added vetted advanced options for users who need more control over yt-dlp downloads
- **Playlist file numbering** - Added a Download setting to prefix playlist downloads with their playlist order
- **Embedded chapter splitting** - Added Download settings to split embedded video chapters into separate files and optionally number chapter files
- **Extension AI Summary** - Added a Summary button in the browser extension to open YouTube videos directly in AI Summary
- **AI summary token limit** - Added an optional Settings field to set maximum output tokens for generated summaries
- **Cookie skip rules** - Added tag-based rules to skip browser or cookie file authentication for matching sites, with Facebook Reels included by default

### Changed
- **Extension interface** - Refined the browser extension popup and floating menu with a cleaner style that matches the music player

### Fixed
- **Recovered plugin downloads** - Fixed successful `download.failed` plugin recoveries still leaving the original queue item marked as failed
- **Plugin retry workflows** - Fixed retried failed downloads not picking up newly assigned plugin workflows
- **Extension floating button** - Fixed the browser extension floating button not appearing or crashing on tabs that were already open when the extension was installed or reloaded
- **Extension cold-start downloads** - Fixed browser extension `Download now` links opening Youwee without adding the video when the desktop app was not already running
- **AI summary video info** - Fixed AI Summary getting stuck while fetching video info for videos whose subtitles are available but video formats cannot be selected
- **AI summary length** - Removed the default hard-coded summary output token limit so providers can use their model defaults unless users set a custom value
- **Long video titles** - Fixed downloads failing when very long titles are used as filenames

## [0.17.2] - 2026-06-17

### Changed
- **Interface font and icons** - Bundled the app font and icons so the interface stays consistent without relying on external CDN resources
- **Plugin details layout** - Changed imported plugin details in Settings to use tabs for Information, Requested Permissions, and Runtime & Compatibility
- **Channel Load More** - Changed Channel browse and followed-channel detail pages to use the floating Load More button style from YouTube keyword search

### Fixed
- **Music player visibility** - Fixed the collapsed music player leaving an invisible overlay that could block buttons and restart playback when users clicked controls underneath
- **Channel completion state** - Fixed followed channel videos losing their completed state after reopening the app by persisting manual channel completions and restoring status from exact video IDs and existing history files
- **Duplicate channel follows** - Return the existing followed channel record when following the same URL again so video sync does not target a non-existent channel id

## [0.17.1] - 2026-06-11

### Added
- **Upcoming live scheduling** - Added an inline queue action to schedule another download attempt when a YouTube live event has not started yet
- **Data Export YouTube keyword source** - Added a YouTube keyword source so search results can be exported from Data Export
- **CLI output folder** - Added `--output` / `-o` so each CLI-queued download can use its own absolute output folder

### Changed
- **Schedule controls** - Refined the schedule popover and active schedule state with quicker presets, clearer preview text, and a more compact countdown display

### Fixed
- **FFmpeg app-managed updates** - Store the installed app-managed FFmpeg release version so update checks no longer loop when the FFmpeg binary reports an internal git build version
- **FFmpeg dependency status** - Show auto-detected system FFmpeg as System instead of App managed, and report clearer app-managed install verification errors
- **yt-dlp bundled version** - Prefer the sidecar shipped with the current app build so old app-managed binaries no longer mask newer bundled releases
- **Channel yt-dlp source** - Fixed Channel browsing to respect the selected yt-dlp source/channel, including Stable and System
- **Escaped pasted URLs** - Normalize shell-escaped URL punctuation in Download, Universal, and Gallery inputs so pasted links like `watch\?v\=...` enqueue the intended video
- **CLI escaped URLs** - Normalize shell-escaped URL punctuation so quoted YouTube URLs like `watch\?v\=...` download the intended video
- **Scheduled livestream errors** - Show clear upcoming livestream messages instead of grouping scheduled YouTube lives into generic skipped or unspecified errors
- **Windows CLI output** - Fixed `youwee -V` and `youwee --help` not printing output in Windows terminals

## [0.17.0] - 2026-06-07

### Added
- **Command-line interface** - Added a local `youwee` CLI with install controls, structured download requests, and options for quality, audio mode, queue-only, playlist handling, subtitles, download sections, live-from-start, and skip-live behavior
- **Skip live streams** - Added a download setting to skip currently live videos from the YouTube and Universal interfaces
- **AI summary search** - Added SQLite FTS5-powered Library search across titles, URLs, file paths, and saved AI summaries, with search scope controls for all content, details only, or AI summaries only
- **YouTube keyword search** - Added a dedicated YouTube keyword search view with filter controls for upload date, duration, sort order, and video features, letting selected results be added directly to the download queue
- **Queue status tabs** - Added compact status tabs to the YouTube and Universal queues for filtering videos by download state
- **Plugin SDK YouTube search bridge** - Exposed app-managed YouTube keyword search to JavaScript plugins through `ctx.youwee.youtube.searchVideos(...)` with typed filters and continuation support

### Changed
- **AI generation timeout** - Expanded the AI Generation Timeout options up to 60 minutes and now applies the selected timeout to AI provider HTTP requests for long-video summaries
- **Application database filename** - Renamed the internal SQLite database from `logs.db` to `youwee.db` with automatic migration from the legacy file while keeping the old file as a backup

### Fixed
- **Bilibili HTTP 412** - Added browser-like headers to Bilibili yt-dlp requests to prevent `HTTP Error 412`

## [0.16.0] - 2026-06-02

### Added
- **Persistent download queue** - Added an optional Download setting to save YouTube, Universal, and Gallery queue items in the app database so queued items can be restored after closing and reopening Youwee
- **Data Export** - Added a new Data Export workspace for exporting YouTube playlist and channel data, choosing exactly which fields to include, saving files in formats such as CSV, Excel, JSON, Markdown, HTML, SQLite, and Word, and keeping exported files in Library for later access
- **Telegram Remote Download** - Added a Remote Download settings section with Telegram long-polling control, allowed chat ID tags, bot command guide, `/add`, `/download`, `/status`, `/queue`, `/stop`, and `/help` support, plus optional quality shortcuts such as `720`, `audio`, and `mp3`

### Changed
- **Download queue additions while running** - Allowed adding new URLs to YouTube, Universal, and Gallery queues while downloads are already running, with queue workers waiting briefly for newly added items before ending the active session
- **YouTube format selection** - Changed the default YouTube video codec to Auto so new downloads no longer force H.264-only format selection and better match Universal downloads for videos without matching AVC streams

### Fixed
- **Linux deb install conflict** - Renamed the bundled yt-dlp sidecar to a Youwee-specific binary name so `.deb` installs no longer conflict with distro-managed `yt-dlp` packages
- **System dependency paths** - Improved Windows PATH resolution for yt-dlp, FFmpeg, Deno, gallery-dl, and helper tools
- **Firefox cookie profile selection** - Prioritized the active Firefox profile from `profiles.ini` so browser-cookie downloads target the profile where cookies are most likely stored

## [0.15.1] - 2026-05-27

### Changed
- **UI and UX refinements** - Improved the app's overall UI and UX across AI Features, metadata, plugin settings, guide dialogs, and shared notification flows for a more consistent Youwee experience
- **Plugin SDK v2.0.0 support** - Upgraded plugin support to `youwee-sdk` `v2.0.0` with stricter read/write/AI permission enforcement and TypeScript-first plugin workspaces

## [0.14.1] - 2026-05-24

### Changed
- **Plugin workflow guidance and permissions flow** - Refined plugin import, permission approval, workspace guide, and configuration UI so plugin setup, workflow assignment, and plugin guides are clearer inside Settings
- **Plugin authoring flexibility** - Updated workspace and SDK integration to support flexible Lucide plugin icons and a cleaner Deno runtime test flow for plugin authors

### Fixed
- **Plugin runtime logs and output summaries** - Reduced duplicated plugin log noise, skipped storing raw result protocol output, and highlighted follow-up output file paths more clearly in post-processing step logs
- **Plugin guide rendering and localized docs** - Fixed guide dialog overflow and preserved localized `README.<locale>.md` files for installed plugins
- **Plugin configuration polish** - Improved multi-select configuration controls, validation timing, and plugin enable/import prompts to better match the rest of the app UI

## [0.14.0] - 2026-05-24

### Added
- **Library tagging and collections** - Added free-form tags and virtual collections for Library items, including item-level assignment, quick chip filters, collection management, and advanced filtering by tags or collections
- **Signed plugin system and SDK workflow** - Added signed `.ywp` plugins with workspace attach/debug flow, typed configuration fields, localized plugin guides, permission review, workflow assignment, logs, and `youwee-sdk` packaging/signing support

### Changed
- **Gallery URL input alignment** - Updated the Gallery input to match the YouTube single/multiple flow more closely, including the Add button style, batch layout, URL hints, and language copy across locales

### Fixed
- **Arch Linux startup crash with GBM EGL display** - Added a Linux WebKitGTK fallback that disables the GBM renderer by default to avoid startup aborts on some Arch-based systems

## [0.13.3] - 2026-05-14

### Added

### Changed

### Fixed
- **Followed channel video fetching loop** - Fixed a pagination regression that could leave followed channels stuck in a continuous fetching cycle and prevent loading channel video lists reliably
- **Channel fetch progress race** - Channel browse progress now ignores stale events from previous requests when switching channels or refetching quickly
- **Load More inflating new-video counts** - Older videos loaded from additional channel pages are no longer saved as new items, preventing incorrect new-video badges and tray counts

## [0.13.2] - 2026-05-10

### Added
- **Channel video pagination with Load More** - Channels now load the first 100 videos by default and let you fetch additional batches on demand from the browse and detail views
- **Thai language support** - Added full Thai localization across the app, including UI screens, settings, subtitle tools, download flows, and language selectors
- **Arabic language support** - Added full Arabic localization across the app, including UI screens, settings, subtitle tools, download flows, plus RTL document direction handling

### Changed

### Fixed
- **Channel browse capped at 50 videos** - Fixed channel and playlist browsing incorrectly stopping at 50 videos when more items were available
- **Cookie error dialog classification** - Fixed fresh-login cookie requirements being shown as a browser DB lock error, and now route DB-lock vs authenticated-cookie issues to different dialogs

## [0.13.1] - 2026-04-26

### Added
- **LM Studio AI provider** - Added LM Studio as a local OpenAI-compatible AI provider with a configurable local endpoint and no API key requirement

### Changed

### Fixed
- **4K WebM post-processing** - Fixed WebM downloads selecting MP4/H.264-compatible streams that could make FFmpeg fail during post-processing conversion

## [0.13.0] - 2026-04-15

### Added
- **Floating music player** - Added an in-app audio player with queue, playback controls, speed, and volume
- **Aria2 external downloader integration** - Added support for `aria2c` as an external downloader with customizable arguments and localized error handling
- **Rename downloaded files from Queue and Library** - Added post-download rename actions (YouTube + Universal queue and Library) with DB/path synchronization and multilingual UI texts
- **Advanced Library filters and sorting** - Added Advanced Filters panel (media type, date range, format, quality), `title + filepath` search, and sortable history list with persisted sort preference
- **Dedicated Gallery download screen** - Added a new `Gallery` menu below Universal with its own URL input, batch import, queue, folder picker, and start/stop flow for gallery-style sources powered by `gallery-dl`

### Changed
- **Dynamic queue processing while downloading** - Queue workers now claim items at runtime so newly added videos are appended and downloaded automatically without pressing Start again

### Fixed
- **History rename unit tests on CI** - Serialized shared in-memory DB tests to avoid flaky `History entry not found` failures under parallel `cargo test`
## [0.12.0] - 2026-03-04

### Added
- **Dependency source selector (yt-dlp/FFmpeg)** - Added source switching in Settings → Dependencies so users can choose between app-managed binaries and system-managed binaries
- **Safety confirmation before switching to system source** - Added a confirmation dialog when switching yt-dlp/FFmpeg to system source to prevent accidental changes

### Changed
- **OS-aware system source label** - System source label now adapts by platform (`Homebrew` on macOS, `PATH` on Windows, package manager on Linux)
- **Automated GitHub release notes in build workflow** - Enabled `generate_release_notes` in the release workflow so published releases include auto-generated notes
- **Windows custom title bar integration** - Replaced the native Windows title bar with app-themed custom controls (drag region, minimize/maximize/close) for consistent theming

### Fixed
- **Windows download history recording** - Captured final output filepath reliably on Windows so completed downloads are correctly added to Library history
- **Windows redownload path parsing** - Fixed output folder extraction for backslash-based Windows paths when redownloading items
- **Non-UTF-8 yt-dlp output on Windows** - Added GBK/ANSI decoding fallback and `--print-to-file` handling so non-UTF-8 locales still capture final file paths correctly
- **Library auto-refresh after download completion** - Library history now refreshes automatically when a download status changes to `finished`
- **Douyin modal URL compatibility** - Normalized `douyin.com` URLs with `modal_id` into canonical `/video/{id}` format in backend yt-dlp calls and frontend deep-link parsing

## [0.11.1] - 2026-03-01

### Added
- **French, Portuguese, and Russian language support** - Full localization for all UI screens, settings, error messages, and metadata labels in Français, Português, and Русский
- **Backend error localization** - Backend error messages (download failures, network errors, etc.) are now translated to the user's selected language instead of always showing English

### Changed
- **Refactored transcript fallback chain** - Unified transcript fallback logic across AI summary and processing tasks for more consistent behavior

### Fixed
- **Transcript fallback for Douyin and TikTok** - Improved transcript extraction for Douyin and TikTok videos that previously failed silently
- **Transcript errors and short captions** - Transcript errors are now preserved for diagnostics instead of being silently swallowed; short captions are accepted as valid transcripts instead of being rejected
- **TikTok default settings** - Aligned TikTok default download settings to match platform conventions

## [0.11.0] - 2026-02-20

### Added
- **Browser Extension for one-click download (Chromium + Firefox)** - You can now send the current video page from browser to Youwee and choose `Download now` or `Add to queue`
- **Extension setup in Settings** - Added a new Settings → Extension section with direct download buttons and easy install steps for Chromium and Firefox

### Changed
- **UI/UX refresh for YouTube and Universal pages** - Simplified input, preview, queue, and title-bar interactions for a cleaner and more consistent experience

### Fixed
- **Consistent dependency resolution across features** - Unified yt-dlp/FFmpeg source handling in download, metadata, channels, and background polling so selected source is applied consistently
- **Strict system-mode behavior** - When system source is selected and binary is missing, app now fails with a clear error instead of silently falling back

## [0.10.1] - 2026-02-15

### Added
- **ASS font settings** - Added configurable subtitle font family/size for ASS export and subtitle preview
- **Line-break workflow** - Added quick auto line-break action and Shift+Enter newline support while editing subtitle text
- **Configurable auto retry** - Added Auto Retry settings for YouTube and Universal downloads with customizable retry attempts and delay to recover from unstable network/live interruptions automatically

### Changed

### Fixed
- **Download failure diagnostics** - Improved yt-dlp failure messages to include clearer error reasons, enabling smarter transient-error retry behavior

## [0.10.0] - 2026-02-15

### Added
- **Subtitle Workshop** - Added an all-in-one subtitle page for SRT/VTT/ASS with editing, timing tools, find/replace, auto-fix, and AI actions (Whisper, Translate, Grammar Fix)
- **Advanced subtitle tools** - Added waveform/spectrogram timeline, shot-change sync, realtime QC with style profiles, split/merge tools, translator mode (source/target), and batch project tools

### Changed

### Fixed

## [0.9.4] - 2026-02-14

### Added
- **Processing output folder picker** - Added a selectable output directory in Processing chat. Default stays the main video folder, and generated outputs now honor the selected folder for AI commands and quick actions
- **Multi-file attachments in Processing AI chat** - Processing chat now supports image/video/subtitle attachments (picker + drag/drop) with contextual previews and metadata
- **Language request shortcut in Settings** - Added a quick link in Settings → General for users to vote/request next language support on GitHub Discussions
- **System tray app update action** - Added a new tray menu action to check for Youwee updates directly from tray

### Changed
- **Deterministic subtitle/merge command generation** - Processing command generation now handles subtitle burn-in and multi-video merge (including intro/outro ordering hints) before AI fallback for more reliable results
- **Clearer system tray channel check label** - Renamed "Check All Now" to "Check Followed Channels Now" to better reflect checking followed channels
- **Simplified page headers** - Removed leading title icons from Metadata, Processing, and AI Summary pages for a cleaner look

### Fixed
- **Video info fetch fails with authentication/proxy** - Fixed yt-dlp argument ordering so cookie and proxy flags are inserted before the `--` URL separator, preventing `Failed to fetch video info` errors while keeping downloads working
- **Stable channel update check always shows available** - Fixed yt-dlp stable/nightly update check to read the installed channel binary version (`--version`) instead of file-existence metadata, so "Up to date" is shown correctly after update
- **Bundled update status and binary source mismatch** - Fixed bundled update flow to show latest available version in Settings and prefer the user-updated `app_data/bin/yt-dlp` binary when present, so updating bundled actually takes effect
- **Processing page video info redesign** - Refreshed the section below player with a YouTube-style title + modern metadata chips, and removed hover color shift/shadow on codec badges for cleaner visuals
- **Prompt Templates dropdown close behavior** - Fixed Processing Prompt Templates dropdown to auto-close on outside click and Escape key
- **Duplicate URL count in Universal input** - Fixed the URL count badge showing duplicated number (e.g. `1 1 URL`) in Universal URL input

## [0.9.3] - 2026-02-14

### Added
- **Subtitle download in Metadata** - New subtitle toggle in the Metadata settings bar to download subtitles (manual + auto-generated) alongside metadata. Includes a popover to select languages and format (SRT/VTT/ASS)

### Changed
- **Improved time range input UX** - Replaced plain text inputs with auto-formatting time inputs that insert `:` separators as you type (e.g. `1030` → `10:30`, `10530` → `1:05:30`). Smart placeholder shows `M:SS` or `H:MM:SS` based on video duration. Real-time validation with red border for invalid format or when start >= end. Shows total video duration hint when available

## [0.9.2] - 2026-02-13

### Added
- **Time range download** - Download only a specific portion of a video by setting start and end times (e.g. 10:30 to 14:30). Available per-item on both YouTube and Universal queues via the scissors icon. Uses yt-dlp's `--download-sections` under the hood
- **Auto-check FFmpeg updates on startup** - FFmpeg update check now runs automatically when the app starts (for bundled installs). If an update is available, it shows in Settings > Dependencies without needing to manually click the refresh button

## [0.9.1] - 2026-02-13

### Fixed
- **App crash on macOS without Homebrew** - Fixed startup crash caused by missing `liblzma` dynamic library. The `xz2` crate now uses static linking, making the app fully self-contained without requiring Homebrew or system libraries
- **Auto-download ignores user settings** - Channel auto-download now respects per-channel download preferences (Video/Audio mode, quality, format, codec, bitrate) instead of using hardcoded values. Each channel has its own download settings configurable in the channel settings panel
- **Security hardening** - FFmpeg commands now use structured argument arrays instead of shell string parsing, preventing command injection. Added URL scheme validation and `--` separator for all yt-dlp calls to block option injection. Enabled Content Security Policy, removed overly broad shell permissions, and added `isSafeUrl` validation for rendered links
- **Video preview fails for MKV/AVI/FLV/TS containers** - Preview detection now checks both container format and codec. Videos in unsupported containers (MKV, AVI, FLV, WMV, TS, WebM, OGG) are correctly transcoded to H.264 preview. HEVC in MP4/MOV no longer unnecessarily transcoded on macOS
- **Scheduled downloads not visible in tray mode** - Desktop notifications now fire when a scheduled download starts, stops, or completes while the app is minimized to system tray. Tray menu shows active schedule status (e.g. "YouTube: 23:00"). Schedule works on both YouTube and Universal pages
- **Quit from tray kills active downloads** - Tray "Quit" now uses graceful shutdown instead of force-killing the process, allowing active downloads to finish cleanup and preventing corrupted files
- **Dock icon setting lost on restart (macOS)** - The "Hide Dock icon on close" preference is now synced to the native layer on app startup, not only when visiting the Settings page
- **Universal queue shows skeleton instead of URL while loading** - Replaced pulsing skeleton placeholder with the actual URL text and a "Loading info..." spinner badge. When metadata fetch fails, items now exit loading state gracefully instead of showing skeleton forever

## [0.9.0] - 2026-02-12

### Added
- **Channel Follow & Auto-Download** - Follow YouTube channels, browse their videos, select and batch download with full quality/codec/format controls. Background polling detects new uploads with desktop notifications and per-channel new video badges. Collapsible followed channels panel with system tray close-to-tray support
- **Large file preview confirmation** - Configurable file size threshold (default 300MB) that shows a confirmation dialog before loading large videos in Processing. Threshold adjustable in Settings → General → Processing
- **i18n-aware Settings search** - Settings search now works in all languages. Searching in Vietnamese (e.g. "giao diện") or Chinese returns matching results. English keywords still work as fallback regardless of language

### Fixed
- **Processing page white screen on 4K VP9/AV1/HEVC videos (Linux)** - GStreamer's AAC audio decoder crashes WebKitGTK when playing VP9/AV1/HEVC videos. Preview now uses dual-element approach: silent H.264 video + separate WAV audio synced via JavaScript, completely bypassing the broken AAC path. If video playback still fails, auto-falls back to a static JPEG thumbnail. Works across macOS, Windows, and Linux

## [0.8.2] - 2026-02-11

### Added
- **Multilingual update notes** - Update dialog now shows release notes in user's language (English, Vietnamese, Chinese). CI automatically extracts changelogs from language-specific CHANGELOG files
- **8K/4K/2K quality options for Universal downloads** - Quality dropdown now includes 8K Ultra HD, 4K Ultra HD and 2K QHD options, matching the YouTube tab. Falls back gracefully if the source doesn't have high-res formats
- **Live from start toggle for Universal downloads** - New toggle in Advanced Settings to record live streams from the beginning instead of the current point. Uses yt-dlp's `--live-from-start` flag
- **Video preview for Universal downloads** - Automatically shows thumbnail, title, duration and channel when adding URLs from TikTok, Bilibili, Facebook, Instagram, Twitter and other sites. Thumbnails are also saved to Library history
- **Smarter platform detection** - Library now correctly identifies and tags all 1800+ sites supported by yt-dlp (Bilibili, Dailymotion, SoundCloud, etc.) instead of showing "Other". Added Bilibili as a dedicated filter tab

### Fixed
- **Processing page freezes on video upload (Linux)** - Video files were read entirely into RAM via `readFile()`, causing OOM crashes and white screens. Now uses Tauri's asset protocol to stream videos directly without loading into memory. Also adds error boundary to prevent unrecoverable white screens, video error handling with codec-specific messages, blob URL cleanup to prevent memory leaks, and correct MIME type detection for non-MP4 formats
- **Broken thumbnails in Library** - Fix thumbnails from sites like Bilibili that use HTTP URLs. Thumbnails now gracefully fall back to a placeholder icon if they fail to load
- **Library not refreshing on page switch** - Library now automatically loads latest downloads when navigating to the page instead of requiring a manual refresh

## [0.8.1] - 2026-02-09

### Fixed
- **HTTP 416 error on re-download** - Add `--force-overwrites` flag to prevent "Requested range not satisfiable" errors caused by stale `.part` files from interrupted downloads
- **Settings not applied when adding to queue** - Fix stale closure issue where changing format (Video → Audio) immediately before adding URL would use old settings. Now uses ref to always capture current settings
- **Library source filter not working** - Fix parameter name mismatch between frontend (`sourceFilter`) and backend (`source`) that caused TikTok, Facebook and other platform filters to show all entries instead of filtered results. Also fix search and count queries to respect active filters

## [0.8.0] - 2026-02-09

### Added
- **DPAPI error detection** - Detect Chrome 127+ App-Bound Encryption errors on Windows, show troubleshooting hint to use Firefox or Cookie File mode
- **Image attachment in Processing** - Upload images via attach button or drag & drop, AI generates FFmpeg commands for overlay, watermark, intro/outro, PiP and more
- **Custom Whisper backend** - Configure custom endpoint URL and model for Whisper transcription, compatible with OpenAI-compatible APIs
- **SponsorBlock integration** - Auto-skip sponsors, intros, outros and promotions using community data. Three modes: Remove all (cut segments), Mark all (chapter markers), or Custom per-category control
- **Scheduled downloads** - Schedule downloads to start at a specific time with optional stop time. Quick presets (1h, 3h, tonight, tomorrow) or custom time picker. Works on both YouTube and Universal pages

### Changed
- **Processing input layout** - Move prompt templates button into input card, textarea on top with action buttons below
- **yt-dlp channel selector** - Redesigned from segmented toggle to radio cards with descriptions, active badge, and install status for clearer selection

### Fixed
- **8K download gets 4K** - High-res (8K/4K/2K) ignored user's codec setting and always forced VP9. Now respects codec choice and prioritizes AV1 for 8K, VP9 for 4K/2K when set to Auto
- **Download speed not showing** - Fixed regex not capturing speed and ETA from yt-dlp progress output
- **Failed to fetch video info for YouTube** - Add Deno JS runtime to video info, transcript, playlist, and subtitle fetching (same as download)
- **Video title shows Unknown in Library** - Extract title from filepath when yt-dlp doesn't output Destination message
- **Slow yt-dlp version loading** - Eliminated redundant version checks on startup (7 sequential calls → 1), channel info now uses lightweight file-exists check instead of running binaries

## [0.7.1] - 2026-02-06

### Added
- **FFmpeg check before download** - Shows FFmpeg install dialog when starting download with Best/4K/2K quality without FFmpeg installed
- **Failed download hints** - Shows "View Logs page for details" when download fails
- **Troubleshooting tips in Logs** - Auto-detect common errors and show fix suggestions (FFmpeg missing, auth required, rate limit, etc.)
- **Windows cookie error handling** - Auto-detect browser cookie lock errors, show retry dialog with instructions to close browser
- **Windows cookie warning** - Shows warning in Settings → Network when using browser cookie mode on Windows

### Fixed
- **Metadata ignores playlist** - URLs with `?list=` now fetch only single video metadata
- **Windows path handling** - Fixed download folder detection for Windows paths (C:\, D:\)

### Changed
- **Larger default window** - 1100x800 (was 1000x700)
- **Disable reload in production** - Block right-click menu, F5, Ctrl+R

## [0.7.0] - 2026-02-05

### Added
- **Metadata page** - Fetch video info (JSON, description, comments, thumbnail) without downloading video
- **Live stream download support** - Toggle in Settings → Download, shows LIVE badge on queue items
- **Download speed limit** - Limit bandwidth with custom value and unit (KB/s, MB/s, GB/s)

### Fixed
- **ChromeOS compatibility** - Fixed "invalid output path" error, auto-creates Downloads folder

### Changed
- **New Download settings section** - Moved Post-processing, Live Stream, Speed Limit to dedicated section
- **Compact Advanced Settings popover** - Better fit for small screens with scroll support

## [0.6.1] - 2026-02-03

### Added
- **yt-dlp channel selection** - Choose between Bundled, Stable, or Nightly versions in Settings → Dependencies
- **Auto-download yt-dlp Stable** - Automatically downloads latest stable yt-dlp on first launch
- **Fallback to bundled** - Uses bundled yt-dlp when Stable/Nightly not available (no internet, download failed)

### Changed
- **Default channel is now Stable** - App defaults to Stable channel instead of Bundled for latest features and fixes
- **Status indicators** - Shows "Using bundled temporarily..." when falling back, "Downloading yt-dlp..." during auto-download
- **Embed Thumbnail off by default** - Disabled by default since it requires FFmpeg

### Fixed
- **Hidden console windows on Windows** - yt-dlp, FFmpeg, and other background processes no longer spawn visible terminal windows
- **FFmpeg/Deno download with progress** - Shows download percentage and stage (downloading, extracting, verifying) instead of hanging indefinitely
- **Display download error details** - Failed downloads now show error message in the queue item instead of just "Error" status


## [0.6.0] - 2026-02-03

### Changed
- **Replaced Bun with Deno** - Now uses Deno runtime for YouTube JavaScript extraction (required by yt-dlp)
- **Auto-download Deno on first launch** - App automatically downloads Deno if not installed
- **Setup progress dialog** - Shows "Setting Up YouTube Support" popup when downloading Deno on first launch

### Fixed
- **YouTube downloads with bundled Deno** - Fixed path escaping issue when Deno is installed in Application Support folder (paths with spaces)
- **Use `--js-runtimes` flag** - Switched from `--extractor-args` to `--js-runtimes deno:PATH` for better compatibility
- **yt-dlp update not taking effect** - Fixed issue where updated yt-dlp version was not used after restart (now prioritizes user-updated version over bundled)


## [0.5.4] - 2026-01-28

### Fixed
- **AI Settings restored** - Proxy URL input, API key hints with platform links, and transcript language reordering now work correctly

### Changed
- Wider Model input and Summary Style dropdown for better readability


## [0.5.3] - 2026-01-28

### Added
- **Multi-language support (i18n)** - Full internationalization with English, Vietnamese, and Chinese (Simplified)
- **Language switcher** in Settings → General → Appearance
- **Localized README** - Vietnamese and Chinese versions in `/docs`


## [0.5.2] - 2026-01-27

### Fixed
- About section now shows correct GitHub links (`vanloctech/youwee`)
- Restored "Made with ❤️ by Vietnam" branding
- Added License link in About section
- Restored Auto-check for updates toggle in About section


## [0.5.1] - 2026-01-27

### Added
- **OpenAI Whisper transcription** - Fallback for videos without captions, uses Whisper API to transcribe audio (~$0.006/min)
- **DeepSeek & Qwen AI providers** - More AI options for video summarization
- **Proxy support** - Configure HTTP/HTTPS/SOCKS proxy for yt-dlp downloads
- **Clear All button** in Processing History - Quickly remove all history entries
- **Settings search** - Find settings quickly with keyboard search

### Changed
- **Settings page redesigned** - New sidebar navigation with 5 sections (General, Dependencies, AI, Network, About)
- **Universal page** now has Video/Audio toggle like YouTube page for consistency
- **macOS app icon** updated with proper Apple guidelines padding

### Fixed
- Downloads now save to library correctly when using updated yt-dlp


## [0.5.0] - 2026-01-27

### Added
- AI Video Processing page - Edit videos using natural language prompts
- Post-processing settings - Embed metadata and thumbnails into downloaded files
- Embed Metadata settings - Add title, artist, description to files (enabled by default)
- Embed Thumbnail settings - Add cover art/thumbnail to files (enabled by default, requires FFmpeg)

### Fixed
- AI error message "AI Features is disabled" no longer shows when download fails (Windows)
- Summarize button now hidden when AI features disabled
- Summarize button hidden on failed download items to prevent confusion
- yt-dlp version now correctly shows updated version after update
- FFmpeg update checker - check for new versions from GitHub releases
- Bun runtime update checker - check for new versions from GitHub releases


## [0.4.1] - 2026-01-24

### Added
- Video Authentication support for age-restricted, private, and members-only videos
- Browser cookie extraction (Chrome, Firefox, Safari, Edge, Brave, Opera, Vivaldi)
- Browser profile detection with display names
- Cookie file support as alternative authentication method
- macOS Full Disk Access guidance for browser cookie access
- Hindi and Portuguese (Brazil) language options for summaries
- Debug logging for Gemini API requests in dev mode

### Changed
- Updated OpenAI models to latest: GPT-5.2, GPT-5.1, GPT-5, GPT-4.1 series
- Gemini API now uses x-goog-api-key header instead of query parameter
- Thinking models (Gemini 2.5, 3) no longer use generationConfig restrictions
- yt-dlp now uses nightly builds for latest features and fixes
- Improved logo clarity in sidebar and about section (128px instead of 64px)
- Error messages now show full details with auth guidance when needed

### Fixed
- Gemini API 429 errors by switching to header-based authentication
- Gemini thinking models returning empty responses
- Age-restricted video errors now guide users to enable authentication
- Video preview and queue items now show actual error messages

## [0.4.0] - 2026-01-24

### Added
- AI-powered video summarization with support for Gemini, OpenAI, and Ollama (local)
- Proxy AI provider for OpenAI-compatible APIs with custom domain (Azure, LiteLLM, OpenRouter)
- Dedicated AI Summary page for quick video summarization without downloading
- Configurable transcript languages with priority order
- Video transcript extraction from YouTube subtitles (including auto-generated)
- Concise summary style option (between Short and Detailed)
- Summarize button in queue items to generate summary without downloading
- YouTube Troubleshooting option for actual player.js version (fixes download issues)
- Re-download with progress tracking in Library
- Copy summary button in Library items

### Changed
- Redesigned download settings with clear Video/Audio toggle for better UX
- Merged App Updates section into About section in Settings for cleaner UI
- macOS app icon now follows Apple guidelines with rounded corners and proper sizing (84.4%)
- Improved About section with modern card layout and quick links
- Re-download now updates existing history entry instead of creating new one

### Fixed
- Re-download quality mapping (480p → 480, 1080p → 1080, etc.)
- Re-download for summary-only entries now uses best quality and user's output path
- FFmpeg check now defaults to false, properly requiring FFmpeg for best/2K+ quality
- Improved Gemini API error handling with detailed error messages
- Fixed transcript extraction to support YouTube auto-generated subtitles
- Added video description as fallback when no subtitles available
- Prevent transcript cross-contamination between videos
- Show full yt-dlp command in logs instead of just args

## [0.3.2] - 2026-01-22

### Added
- FFmpeg warning dialog when selecting 2K/4K/8K/best quality without FFmpeg installed
- SHA256 checksum verification for FFmpeg downloads on all platforms
- Linux ARM64 support for FFmpeg downloads

### Changed
- FFmpeg source for Windows/Linux changed to BtbN/FFmpeg-Builds (more reliable, with checksums)
- FFmpeg source for macOS now uses vanloctech/ffmpeg-macos repository

### Fixed
- macOS Intel FFmpeg download URL (now uses universal binary from ffmpeg-macos repo)

## [0.3.1] - 2025-01-21

### Added
- Bun runtime support for YouTube downloads (fixes 360p-only issue on some systems)

### Fixed
- macOS updater now downloads correct architecture-specific update files

## [0.3.0] - 2025-01-20

### Added
- Download History / Library page with SQLite storage
- Logs page for tracking download activities
- Universal Download page for non-YouTube sources (1000+ sites)
- Gradient progress bar with shimmer effect
- Quality/format badges in download queue
- Per-item download settings in queue

### Changed
- Simplified audio quality options to match YouTube's available bitrates
- Reduced max log entries from 1000 to 500 for performance

### Fixed
- Extract video title from final filepath for accurate logs
- Show actual file size after MP3 conversion
- Use proper FFmpeg postprocessor args for audio bitrate
- Sum video+audio stream sizes for accurate total filesize

## [0.2.1] - 2025-01-15

### Fixed
- Various bug fixes and stability improvements

## [0.2.0] - 2025-01-10

### Added
- Playlist support with batch downloading
- Multiple quality options (8K, 4K, 2K, 1080p, 720p, 480p)
- Multiple format support (MP4, MKV, WebM, MP3, M4A, Opus)
- Subtitle download with language selection
- Concurrent downloads (up to 5 parallel)
- Auto-update with secure signature verification

### Changed
- Improved UI with 6 color themes
- Better error handling and user feedback

## [0.1.0] - 2025-01-01

### Added
- Initial release
- YouTube video download
- Basic quality selection
- Dark/Light mode
- Bundled yt-dlp
