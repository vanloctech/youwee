//! Platform rules shared by the Channels page and background channel polling.

pub fn is_youtube_url(url: &str) -> bool {
    url.contains("youtube.com") || url.contains("youtu.be")
}

pub fn is_tiktok_url(url: &str) -> bool {
    url.contains("tiktok.com")
}

/// Whether `--flat-playlist` still returns title, thumbnail, duration and date for each video.
/// Other platforms (Bilibili, Youku) need full extraction, which opens every video.
pub fn uses_flat_channel_listing(url: &str) -> bool {
    is_youtube_url(url) || is_tiktok_url(url)
}

/// Video URL for an entry yt-dlp listed without `url` or `webpage_url`.
pub fn channel_fallback_video_url(channel_url: &str, video_id: &str) -> String {
    if channel_url.contains("bilibili.com") || channel_url.contains("b23.tv") {
        format!("https://www.bilibili.com/video/{}", video_id)
    } else if channel_url.contains("youku.com") {
        format!("https://v.youku.com/v_show/id_{}.html", video_id)
    } else if is_tiktok_url(channel_url) {
        // yt-dlp accepts TikTok video URLs without the username.
        format!("https://www.tiktok.com/@/video/{}", video_id)
    } else {
        format!("https://www.youtube.com/watch?v={}", video_id)
    }
}

/// Upload date as `YYYYMMDD`. TikTok listings only carry a Unix `timestamp`.
pub fn channel_entry_upload_date(entry: &serde_json::Value) -> Option<String> {
    entry
        .get("upload_date")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .or_else(|| {
            let timestamp = entry.get("timestamp")?.as_i64()?;
            chrono::DateTime::from_timestamp(timestamp, 0)
                .map(|date| date.format("%Y%m%d").to_string())
        })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn flat_listing_is_used_for_youtube_and_tiktok_only() {
        assert!(uses_flat_channel_listing(
            "https://www.youtube.com/@veritasium"
        ));
        assert!(uses_flat_channel_listing("https://www.tiktok.com/@tiktok"));
        assert!(!uses_flat_channel_listing("https://space.bilibili.com/123"));
        assert!(!uses_flat_channel_listing("https://i.youku.com/i/abc"));
    }

    #[test]
    fn fallback_video_url_matches_the_channel_platform() {
        assert_eq!(
            channel_fallback_video_url("https://www.tiktok.com/@tiktok", "772"),
            "https://www.tiktok.com/@/video/772"
        );
        assert_eq!(
            channel_fallback_video_url("https://space.bilibili.com/1", "BV1"),
            "https://www.bilibili.com/video/BV1"
        );
        assert_eq!(
            channel_fallback_video_url("https://www.youtube.com/@a", "abc"),
            "https://www.youtube.com/watch?v=abc"
        );
    }

    #[test]
    fn upload_date_falls_back_to_timestamp() {
        assert_eq!(
            channel_entry_upload_date(&json!({ "upload_date": "20261201", "timestamp": 0 })),
            Some("20261201".to_string())
        );
        assert_eq!(
            channel_entry_upload_date(&json!({ "timestamp": 1797633301 })),
            Some("20261218".to_string())
        );
        assert_eq!(channel_entry_upload_date(&json!({})), None);
    }
}
