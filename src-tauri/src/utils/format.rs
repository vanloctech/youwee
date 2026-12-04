/// Format file size in human readable format
pub fn format_size(bytes: u64) -> String {
    const KB: u64 = 1024;
    const MB: u64 = KB * 1024;
    const GB: u64 = MB * 1024;

    if bytes >= GB {
        format!("{:.2} GB", bytes as f64 / GB as f64)
    } else if bytes >= MB {
        format!("{:.2} MB", bytes as f64 / MB as f64)
    } else if bytes >= KB {
        format!("{:.2} KB", bytes as f64 / KB as f64)
    } else {
        format!("{} B", bytes)
    }
}

fn preferred_fps_filter(preferred_fps: Option<&str>) -> Option<&'static str> {
    match preferred_fps {
        Some("30") => Some("[fps<=30]"),
        _ => None,
    }
}

fn apply_fps_filter(format_string: String, preferred_fps: Option<&str>) -> String {
    let Some(fps_filter) = preferred_fps_filter(preferred_fps) else {
        return format_string;
    };

    format_string
        .split('/')
        .map(|candidate| {
            let leading_len = candidate.len() - candidate.trim_start().len();
            let (leading, trimmed) = candidate.split_at(leading_len);

            if trimmed.starts_with("bestvideo") {
                format!(
                    "{}{}",
                    leading,
                    trimmed.replacen("bestvideo", &format!("bestvideo{}", fps_filter), 1)
                )
            } else if trimmed.starts_with("best[") {
                format!(
                    "{}{}",
                    leading,
                    trimmed.replacen("best[", &format!("best{}[", fps_filter), 1)
                )
            } else if trimmed == "best" {
                format!("{}best{}", leading, fps_filter)
            } else {
                candidate.to_string()
            }
        })
        .collect::<Vec<_>>()
        .join("/")
}

/// Build yt-dlp format string based on quality, format, codec and FPS preferences
pub fn build_format_string(
    quality: &str,
    format: &str,
    video_codec: &str,
    preferred_fps: Option<&str>,
) -> String {
    // Audio-only formats
    if quality == "audio" || format == "mp3" || format == "m4a" || format == "opus" {
        return match format {
            "mp3" => "bestaudio/best".to_string(),
            "m4a" => "bestaudio[ext=m4a]/bestaudio/best".to_string(),
            "opus" => "bestaudio[ext=webm]/bestaudio/best".to_string(),
            _ => "bestaudio[ext=m4a]/bestaudio/best".to_string(),
        };
    }

    let height = match quality {
        "8k" => Some("4320"),
        "4k" => Some("2160"),
        "2k" => Some("1440"),
        "1080" => Some("1080"),
        "720" => Some("720"),
        "480" => Some("480"),
        "360" => Some("360"),
        _ => None,
    };

    // Build codec filter based on user selection
    // Respect user's explicit codec choice for ALL qualities
    let codec_filter = match video_codec {
        "h264" => "[vcodec^=avc]",
        "vp9" => "[vcodec^=vp9]",
        "av1" => "[vcodec^=av01]",
        _ => "", // auto - no codec filter, handled separately for high-res
    };

    let is_high_res = matches!(quality, "8k" | "4k" | "2k");
    let is_auto_codec = video_codec == "auto" || video_codec.is_empty();

    let format_string = if format == "webm" {
        let webm_codec_filter = match video_codec {
            "vp9" => "[vcodec^=vp9]",
            "av1" => "[vcodec^=av01]",
            _ => "", // H.264 is not WebM-compatible; use WebM-native codecs instead.
        };

        if let Some(h) = height {
            if !webm_codec_filter.is_empty() {
                format!(
                    "bestvideo[height<={}][ext=webm]{}+bestaudio[ext=webm]/\
                     bestvideo[height<={}][ext=webm]+bestaudio[ext=webm]/\
                     best[height<={}][ext=webm]",
                    h, webm_codec_filter, h, h
                )
            } else if quality == "8k" {
                format!(
                    "bestvideo[height<={}][ext=webm][vcodec^=av01]+bestaudio[ext=webm]/\
                     bestvideo[height<={}][ext=webm][vcodec^=vp9]+bestaudio[ext=webm]/\
                     bestvideo[height<={}][ext=webm]+bestaudio[ext=webm]/\
                     best[height<={}][ext=webm]",
                    h, h, h, h
                )
            } else {
                format!(
                    "bestvideo[height<={}][ext=webm][vcodec^=vp9]+bestaudio[ext=webm]/\
                     bestvideo[height<={}][ext=webm][vcodec^=av01]+bestaudio[ext=webm]/\
                     bestvideo[height<={}][ext=webm]+bestaudio[ext=webm]/\
                     best[height<={}][ext=webm]",
                    h, h, h, h
                )
            }
        } else if !webm_codec_filter.is_empty() {
            format!(
                "bestvideo[ext=webm]{}+bestaudio[ext=webm]/\
                 bestvideo[ext=webm]+bestaudio[ext=webm]/best[ext=webm]",
                webm_codec_filter
            )
        } else {
            "bestvideo[ext=webm][vcodec^=vp9]+bestaudio[ext=webm]/\
             bestvideo[ext=webm][vcodec^=av01]+bestaudio[ext=webm]/\
             bestvideo[ext=webm]+bestaudio[ext=webm]/best[ext=webm]"
                .to_string()
        }
    } else if format == "mp4" {
        if let Some(h) = height {
            if is_high_res && is_auto_codec {
                // High-res auto codec: prioritize by resolution, smart codec fallback
                if quality == "8k" {
                    // 8K: AV1 first (most 8K is AV1-only), then VP9, then any
                    format!(
                        "bestvideo[height<={}][vcodec^=av01]+bestaudio/\
                         bestvideo[height<={}][vcodec^=vp9]+bestaudio/\
                         bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                        h, h, h, h
                    )
                } else {
                    // 4K/2K: VP9 first (good compatibility), then AV1, then any
                    format!(
                        "bestvideo[height<={}][vcodec^=vp9]+bestaudio/\
                         bestvideo[height<={}][vcodec^=av01]+bestaudio/\
                         bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                        h, h, h, h
                    )
                }
            } else if !codec_filter.is_empty() {
                // Explicit codec choice: try with codec filter, fallback without
                format!(
                    "bestvideo[height<={}]{}[ext=mp4]+bestaudio[ext=m4a]/\
                     bestvideo[height<={}]{}+bestaudio/\
                     bestvideo[height<={}][ext=mp4]+bestaudio[ext=m4a]/\
                     bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, codec_filter, h, codec_filter, h, h, h
                )
            } else {
                format!(
                    "bestvideo[height<={}][ext=mp4]+bestaudio[ext=m4a]/\
                     bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, h, h
                )
            }
        } else if is_auto_codec {
            // "best" quality with auto codec
            "bestvideo+bestaudio/best".to_string()
        } else {
            // "best" quality with explicit codec
            format!(
                "bestvideo{}+bestaudio/bestvideo+bestaudio/best",
                codec_filter
            )
        }
    } else if let Some(h) = height {
        if is_high_res && is_auto_codec {
            // High-res auto codec (non-mp4): same smart fallback
            if quality == "8k" {
                format!(
                    "bestvideo[height<={}][vcodec^=av01]+bestaudio/\
                     bestvideo[height<={}][vcodec^=vp9]+bestaudio/\
                     bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, h, h, h
                )
            } else {
                format!(
                    "bestvideo[height<={}][vcodec^=vp9]+bestaudio/\
                     bestvideo[height<={}][vcodec^=av01]+bestaudio/\
                     bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                    h, h, h, h
                )
            }
        } else if !codec_filter.is_empty() {
            // Explicit codec: try with filter, fallback without
            format!(
                "bestvideo[height<={}]{}+bestaudio/\
                 bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                h, codec_filter, h, h
            )
        } else {
            format!(
                "bestvideo[height<={}]+bestaudio/best[height<={}]/best",
                h, h
            )
        }
    } else if is_auto_codec {
        // "best" quality with auto codec
        "bestvideo+bestaudio/best".to_string()
    } else {
        // "best" quality with explicit codec
        format!(
            "bestvideo{}+bestaudio/bestvideo+bestaudio/best",
            codec_filter
        )
    };

    apply_fps_filter(format_string, preferred_fps)
}

/// Maximum number of audio languages a user can request for one download.
pub const MAX_AUDIO_LANGUAGES: usize = 4;

/// How the audio track(s) of a video should be chosen.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AudioTrackMode {
    /// Keep yt-dlp's default choice (the original/default audio track).
    Original,
    /// Use the first available language from the list, in order.
    Preferred,
    /// Keep every available selected language as separate audio tracks in one file.
    Multi,
}

/// Validated audio track selection passed from the frontend.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct AudioTrackSelection {
    pub mode: AudioTrackMode,
    pub languages: Vec<String>,
}

/// Validate a BCP-47-like language code such as `vi`, `en-US` or `zh-Hans`.
fn is_valid_audio_language(code: &str) -> bool {
    if code.is_empty() || code.len() > 20 {
        return false;
    }
    let mut parts = code.split('-');
    let Some(primary) = parts.next() else {
        return false;
    };
    if !(2..=3).contains(&primary.len()) || !primary.chars().all(|c| c.is_ascii_alphabetic()) {
        return false;
    }
    parts.all(|part| {
        (1..=8).contains(&part.len()) && part.chars().all(|c| c.is_ascii_alphanumeric())
    })
}

/// Parse and validate the audio track settings sent by the frontend.
/// Returns `Ok(None)` when the default (original) audio track should be used.
pub fn parse_audio_track_selection(
    mode: Option<&str>,
    languages: Option<&str>,
) -> Result<Option<AudioTrackSelection>, String> {
    let mode = match mode.map(str::trim).unwrap_or("original") {
        "" | "original" => return Ok(None),
        "preferred" => AudioTrackMode::Preferred,
        "multi" => AudioTrackMode::Multi,
        other => return Err(format!("Invalid audio track mode: {}", other)),
    };

    let mut parsed: Vec<String> = Vec::new();
    for code in languages.unwrap_or("").split(',').map(str::trim) {
        if code.is_empty() {
            continue;
        }
        if !is_valid_audio_language(code) {
            return Err(format!("Invalid audio language code: {}", code));
        }
        if !parsed
            .iter()
            .any(|existing| existing.eq_ignore_ascii_case(code))
        {
            parsed.push(code.to_string());
        }
    }

    if parsed.is_empty() {
        return Ok(None);
    }
    if parsed.len() > MAX_AUDIO_LANGUAGES {
        return Err(format!(
            "Too many audio languages (max {})",
            MAX_AUDIO_LANGUAGES
        ));
    }

    Ok(Some(AudioTrackSelection {
        mode,
        languages: parsed,
    }))
}

/// Replace every `bestaudio[...]` selector in one format candidate with one
/// language-filtered selector per language, joined with `+`.
fn rewrite_bestaudio_with_languages(candidate: &str, languages: &[String]) -> String {
    const TOKEN: &str = "bestaudio";
    let mut result = String::with_capacity(candidate.len() * 2);
    let mut rest = candidate;

    while let Some(pos) = rest.find(TOKEN) {
        result.push_str(&rest[..pos]);
        let after = &rest[pos + TOKEN.len()..];

        // Consume the existing filters attached to this selector, e.g. `[ext=m4a]`.
        let mut filters_len = 0;
        while after[filters_len..].starts_with('[') {
            match after[filters_len..].find(']') {
                Some(end) => filters_len += end + 1,
                None => break,
            }
        }
        let filters = &after[..filters_len];

        let selectors: Vec<String> = languages
            .iter()
            .map(|lang| format!("{}{}[language^={}]", TOKEN, filters, lang))
            .collect();
        result.push_str(&selectors.join("+"));

        rest = &after[filters_len..];
    }

    result.push_str(rest);
    result
}

/// Apply an audio track selection to a format string built by
/// [`build_format_string`]. Language-filtered candidates are tried first and the
/// original format string is kept as the final fallback, so downloads still work
/// when a video has no matching audio language.
///
/// Returns the new format string and whether `--audio-multistreams` is needed.
pub fn apply_audio_track_selection(
    format_string: &str,
    selection: Option<&AudioTrackSelection>,
    audio_only: bool,
) -> (String, bool) {
    let Some(selection) = selection else {
        return (format_string.to_string(), false);
    };
    if selection.languages.is_empty() {
        return (format_string.to_string(), false);
    }

    let audio_candidates: Vec<&str> = format_string
        .split('/')
        .filter(|candidate| candidate.contains("bestaudio"))
        .collect();
    if audio_candidates.is_empty() {
        return (format_string.to_string(), false);
    }

    let use_multistreams =
        selection.mode == AudioTrackMode::Multi && !audio_only && selection.languages.len() > 1;

    // Language groups to try, in order.
    let mut groups: Vec<Vec<String>> = Vec::new();
    if use_multistreams {
        groups.push(selection.languages.clone());
    }
    for lang in &selection.languages {
        groups.push(vec![lang.clone()]);
    }

    let mut candidates: Vec<String> = Vec::new();
    for group in &groups {
        for candidate in &audio_candidates {
            let rewritten = rewrite_bestaudio_with_languages(candidate, group);
            if !candidates.contains(&rewritten) {
                candidates.push(rewritten);
            }
        }
    }
    for candidate in format_string.split('/') {
        let candidate = candidate.to_string();
        if !candidates.contains(&candidate) {
            candidates.push(candidate);
        }
    }

    (candidates.join("/"), use_multistreams)
}

#[cfg(test)]
mod audio_track_tests {
    use super::*;

    fn selection(mode: &str, langs: &str) -> Option<AudioTrackSelection> {
        parse_audio_track_selection(Some(mode), Some(langs)).unwrap()
    }

    #[test]
    fn original_mode_keeps_format_unchanged() {
        assert_eq!(selection("original", "vi,en"), None);
        let (format, multi) = apply_audio_track_selection("bestvideo+bestaudio/best", None, false);
        assert_eq!(format, "bestvideo+bestaudio/best");
        assert!(!multi);
    }

    #[test]
    fn empty_language_list_falls_back_to_original() {
        assert_eq!(selection("preferred", " , "), None);
    }

    #[test]
    fn rejects_invalid_modes_and_language_codes() {
        assert!(parse_audio_track_selection(Some("all"), Some("vi")).is_err());
        assert!(parse_audio_track_selection(Some("preferred"), Some("vi]")).is_err());
        assert!(parse_audio_track_selection(Some("preferred"), Some("v")).is_err());
        assert!(parse_audio_track_selection(Some("preferred"), Some("en/../x")).is_err());
        assert!(parse_audio_track_selection(Some("preferred"), Some("a,b,c,d,e")).is_err());
    }

    #[test]
    fn accepts_region_and_script_codes_and_dedupes() {
        let parsed = selection("preferred", "zh-Hans,en-US,vi,VI").unwrap();
        assert_eq!(parsed.languages, vec!["zh-Hans", "en-US", "vi"]);
    }

    #[test]
    fn preferred_mode_tries_languages_in_order_then_original() {
        let sel = selection("preferred", "vi,en").unwrap();
        let (format, multi) = apply_audio_track_selection(
            "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]/best",
            Some(&sel),
            false,
        );
        assert!(!multi);
        assert_eq!(
            format,
            "bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a][language^=vi]/\
             bestvideo[height<=1080]+bestaudio[language^=vi]/\
             bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a][language^=en]/\
             bestvideo[height<=1080]+bestaudio[language^=en]/\
             bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/\
             bestvideo[height<=1080]+bestaudio/best[height<=1080]/best"
        );
    }

    #[test]
    fn multi_mode_merges_all_languages_first() {
        let sel = selection("multi", "vi,en").unwrap();
        let (format, multi) =
            apply_audio_track_selection("bestvideo+bestaudio/best", Some(&sel), false);
        assert!(multi);
        assert_eq!(
            format,
            "bestvideo+bestaudio[language^=vi]+bestaudio[language^=en]/\
             bestvideo+bestaudio[language^=vi]/\
             bestvideo+bestaudio[language^=en]/\
             bestvideo+bestaudio/best"
        );
    }

    #[test]
    fn multi_mode_with_one_language_or_audio_only_is_single_track() {
        let one = selection("multi", "vi").unwrap();
        let (_, multi) = apply_audio_track_selection("bestvideo+bestaudio/best", Some(&one), false);
        assert!(!multi);

        let two = selection("multi", "vi,en").unwrap();
        let (format, multi) =
            apply_audio_track_selection("bestaudio[ext=m4a]/bestaudio/best", Some(&two), true);
        assert!(!multi);
        assert_eq!(
            format,
            "bestaudio[ext=m4a][language^=vi]/bestaudio[language^=vi]/\
             bestaudio[ext=m4a][language^=en]/bestaudio[language^=en]/\
             bestaudio[ext=m4a]/bestaudio/best"
        );
    }

    #[test]
    fn applies_to_fps_filtered_formats() {
        let sel = selection("preferred", "ja").unwrap();
        let base = build_format_string("1080", "mkv", "auto", Some("30"));
        let (format, _) = apply_audio_track_selection(&base, Some(&sel), false);
        assert!(format.starts_with("bestvideo[fps<=30][height<=1080]+bestaudio[language^=ja]/"));
        assert!(format.ends_with(&base));
    }
}

#[cfg(test)]
mod tests {
    use super::build_format_string;

    #[test]
    fn webm_4k_ignores_h264_and_uses_webm_streams() {
        let format = build_format_string("4k", "webm", "h264", None);

        assert!(format.contains("[ext=webm]"));
        assert!(format.contains("bestaudio[ext=webm]"));
        assert!(format.contains("[vcodec^=vp9]"));
        assert!(!format.contains("[vcodec^=avc]"));
        assert!(!format.contains("+bestaudio/"));
    }

    #[test]
    fn webm_respects_compatible_explicit_codec() {
        let format = build_format_string("4k", "webm", "av1", None);

        assert!(format.contains("bestvideo[height<=2160][ext=webm][vcodec^=av01]"));
        assert!(format.contains("bestaudio[ext=webm]"));
    }

    #[test]
    fn preferred_30fps_filters_video_candidates() {
        let format = build_format_string("1080", "mp4", "auto", Some("30"));

        assert!(format.contains("[fps<=30]"));
        assert!(format.contains("bestvideo[fps<=30][height<=1080][ext=mp4]"));
        assert!(format.contains("best[fps<=30][height<=1080]"));
    }

    #[test]
    fn unsupported_preferred_fps_does_not_filter_video_candidates() {
        let format = build_format_string("1080", "mp4", "auto", Some("60"));

        assert!(!format.contains("[fps<="));
        assert!(format.contains("bestvideo[height<=1080][ext=mp4]"));
    }
}
