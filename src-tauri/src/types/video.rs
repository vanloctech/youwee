use serde::{Deserialize, Serialize};

/// Video information returned from yt-dlp
#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct VideoInfo {
    pub id: String,
    pub title: String,
    pub thumbnail: Option<String>,
    pub duration: Option<f64>,
    pub channel: Option<String>,
    pub uploader: Option<String>,
    pub upload_date: Option<String>,
    pub view_count: Option<u64>,
    pub description: Option<String>,
    pub is_playlist: bool,
    pub playlist_count: Option<u32>,
    pub extractor: Option<String>,
    pub extractor_key: Option<String>,
    // Live stream fields
    pub is_live: Option<bool>,       // true if currently live streaming
    pub was_live: Option<bool>,      // true if was a live stream (now ended)
    pub live_status: Option<String>, // "is_live", "was_live", "not_live", "is_upcoming"
}

/// Format option from yt-dlp
#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct FormatOption {
    pub format_id: String,
    pub ext: String,
    pub resolution: Option<String>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub vcodec: Option<String>,
    pub acodec: Option<String>,
    pub filesize: Option<u64>,
    pub filesize_approx: Option<u64>,
    pub tbr: Option<f64>,
    pub format_note: Option<String>,
    pub fps: Option<f64>,
    pub quality: Option<f64>,
    pub language: Option<String>,
}

/// Distinct audio language track available for a video
#[derive(Clone, Serialize, Debug, PartialEq)]
pub struct AudioTrackInfo {
    /// Language code reported by yt-dlp, e.g. "en", "vi", "zh-Hans"
    pub language: String,
    /// Human readable name from yt-dlp's format note, e.g. "English"
    pub label: Option<String>,
    /// True for the original/default audio track
    pub is_original: bool,
}

/// Kind of subtitle track, from most to least preferred.
#[derive(Clone, Copy, Serialize, Debug, PartialEq, Eq, PartialOrd, Ord)]
#[serde(rename_all = "lowercase")]
pub enum SubtitleTrackKind {
    /// Subtitles uploaded by the creator
    Manual,
    /// Auto-generated captions in the spoken language
    Auto,
    /// Auto-generated captions machine-translated into another language
    Translated,
}

/// Distinct subtitle language available for a video
#[derive(Clone, Serialize, Debug, PartialEq)]
pub struct SubtitleTrackInfo {
    /// Language code exactly as yt-dlp expects it in `--sub-langs`, e.g. "zh-TW"
    pub language: String,
    /// Human readable name reported by the site, e.g. "Chinese (Taiwan)"
    pub name: Option<String>,
    pub kind: SubtitleTrackKind,
}

/// Response containing video info and available formats
#[derive(Clone, Serialize, Debug)]
pub struct VideoInfoResponse {
    pub info: VideoInfo,
    pub formats: Vec<FormatOption>,
    pub audio_tracks: Vec<AudioTrackInfo>,
    pub subtitle_tracks: Vec<SubtitleTrackInfo>,
}

/// Playlist entry with basic video info
#[derive(Clone, Serialize, Debug)]
pub struct PlaylistVideoEntry {
    pub id: String,
    pub title: String,
    pub url: String,
    pub thumbnail: Option<String>,
    pub duration: Option<f64>,
    pub channel: Option<String>,
    pub upload_date: Option<String>,
    pub playlist_title: Option<String>,
}

/// Subtitle information
#[derive(Clone, Serialize, Debug)]
pub struct SubtitleInfo {
    pub lang: String,
    pub name: String,
    pub is_auto: bool,
}

/// A downloaded subtitle file, as text, with the format it is in (srt, vtt or ass).
#[derive(Clone, Serialize, Debug)]
pub struct SubtitleContent {
    pub content: String,
    pub format: String,
}
