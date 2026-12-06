use std::path::{Path, PathBuf};

use crate::database::{
    add_history_internal, add_history_with_summary, assign_history_collections_in_db,
    assign_history_tags_in_db, clear_history_from_db, create_collection_in_db,
    delete_collection_from_db, delete_history_from_db, find_duplicate_downloads_in_history_db,
    get_collections_from_db, get_history_count_from_db, get_history_entries_by_ids_from_db,
    get_history_from_db, get_tags_from_db, remove_history_from_collection_in_db,
    remove_history_tag_from_db, rename_collection_in_db, update_history_filepath_and_title,
    update_history_filepath_and_title_by_id, update_history_summary,
};
use crate::types::{
    DownloadDuplicateIdentity, DownloadDuplicateMatch, HistoryAdvancedFilters, HistoryCollection,
    HistoryEntry, HistorySort, HistoryTag,
};

#[tauri::command]
pub fn add_history(
    url: String,
    title: String,
    thumbnail: Option<String>,
    filepath: String,
    filesize: Option<u64>,
    duration: Option<u64>,
    quality: Option<String>,
    format: Option<String>,
    source: Option<String>,
) -> Result<String, String> {
    add_history_internal(
        url, title, thumbnail, filepath, filesize, duration, quality, format, source, None,
    )
}

#[tauri::command]
pub fn update_summary(id: String, summary: String) -> Result<(), String> {
    update_history_summary(id, summary)
}

/// Add a summary-only history entry (for videos summarized without downloading)
#[tauri::command]
pub fn add_summary_only_history(
    url: String,
    title: String,
    thumbnail: Option<String>,
    duration: Option<u64>,
    source: Option<String>,
    summary: String,
) -> Result<String, String> {
    add_history_with_summary(url, title, thumbnail, duration, source, summary)
}

#[tauri::command]
pub fn get_history(
    limit: Option<i64>,
    offset: Option<i64>,
    source: Option<String>,
    search: Option<String>,
    filters: Option<HistoryAdvancedFilters>,
    sort: Option<HistorySort>,
) -> Result<Vec<HistoryEntry>, String> {
    get_history_from_db(limit, offset, source, search, filters, sort)
}

#[tauri::command]
pub fn get_history_entries_by_ids(ids: Vec<String>) -> Result<Vec<HistoryEntry>, String> {
    get_history_entries_by_ids_from_db(ids)
}

#[tauri::command]
pub fn find_duplicate_downloads(
    identities: Vec<DownloadDuplicateIdentity>,
) -> Result<Vec<DownloadDuplicateMatch>, String> {
    find_duplicate_downloads_in_history_db(identities)
}

#[tauri::command]
pub fn delete_history(id: String, delete_file: Option<bool>) -> Result<(), String> {
    if delete_file.unwrap_or(false) {
        let entry = get_history_entries_by_ids_from_db(vec![id.clone()])?
            .into_iter()
            .next()
            .ok_or_else(|| "History entry not found".to_string())?;
        delete_history_media_file(&entry.filepath)?;
    }

    delete_history_from_db(id)
}

#[derive(serde::Serialize)]
pub struct DeleteHistoryEntriesResult {
    /// Library entries removed
    pub deleted: usize,
    /// Entries kept because their media file couldn't be deleted
    pub file_errors: usize,
}

/// Removes several Library entries at once. With `delete_files`, an entry whose media file
/// can't be deleted (e.g. a gallery folder) is kept and counted in `file_errors`.
#[tauri::command]
pub fn delete_history_entries(
    ids: Vec<String>,
    delete_files: Option<bool>,
) -> Result<DeleteHistoryEntriesResult, String> {
    let delete_files = delete_files.unwrap_or(false);
    let entries = if delete_files {
        get_history_entries_by_ids_from_db(ids.clone())?
    } else {
        Vec::new()
    };
    let mut result = DeleteHistoryEntriesResult {
        deleted: 0,
        file_errors: 0,
    };
    for id in ids {
        if delete_files {
            if let Some(entry) = entries.iter().find(|entry| entry.id == id) {
                if delete_history_media_file(&entry.filepath).is_err() {
                    result.file_errors += 1;
                    continue;
                }
            }
        }
        delete_history_from_db(id)?;
        result.deleted += 1;
    }
    Ok(result)
}

fn delete_history_media_file(filepath: &str) -> Result<(), String> {
    let trimmed = filepath.trim();
    if trimmed.is_empty() {
        return Ok(());
    }

    let path = Path::new(trimmed);
    if !path.exists() {
        return Ok(());
    }

    let metadata = std::fs::symlink_metadata(path)
        .map_err(|e| format!("Failed to inspect media file before deleting: {}", e))?;
    if metadata.is_dir() {
        return Err("Refusing to delete a directory from Library item deletion".to_string());
    }

    std::fs::remove_file(path).map_err(|e| format!("Failed to delete media file: {}", e))?;
    remove_sidecar_subtitle_files(path);
    Ok(())
}

const SIDECAR_SUBTITLE_EXTENSIONS: [&str; 4] = ["srt", "vtt", "ass", "lrc"];

/// yt-dlp writes subtitles next to the media as `<name>.<lang>.<ext>`, e.g. `Video.en.srt`.
fn is_sidecar_subtitle_name(media_stem: &str, file_name: &str) -> bool {
    let Some(rest) = file_name.strip_prefix(media_stem) else {
        return false;
    };
    let Some(rest) = rest.strip_prefix('.') else {
        return false;
    };
    let (lang, ext) = match rest.rsplit_once('.') {
        Some((lang, ext)) => (lang, ext),
        None => ("", rest),
    };
    let is_subtitle_ext = SIDECAR_SUBTITLE_EXTENSIONS
        .iter()
        .any(|known| ext.eq_ignore_ascii_case(known));
    let is_lang_tag = lang.len() <= 35
        && lang
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || ch == '-' || ch == '_');
    is_subtitle_ext && is_lang_tag
}

/// Removes the subtitle files yt-dlp saved next to a deleted media file. Failures are ignored:
/// the media itself is already gone and the Library entry should still be removed.
fn remove_sidecar_subtitle_files(media_path: &Path) -> usize {
    let (Some(dir), Some(stem)) = (
        media_path.parent(),
        media_path.file_stem().and_then(|stem| stem.to_str()),
    ) else {
        return 0;
    };
    let Ok(entries) = std::fs::read_dir(dir) else {
        return 0;
    };

    let mut removed = 0;
    for entry in entries.flatten() {
        let name = entry.file_name();
        let Some(name) = name.to_str() else {
            continue;
        };
        let is_file = entry
            .file_type()
            .map(|kind| kind.is_file())
            .unwrap_or(false);
        if is_file
            && is_sidecar_subtitle_name(stem, name)
            && std::fs::remove_file(entry.path()).is_ok()
        {
            removed += 1;
        }
    }
    removed
}

#[tauri::command]
pub fn clear_history() -> Result<(), String> {
    clear_history_from_db()
}

#[tauri::command]
pub fn get_history_count(
    source: Option<String>,
    search: Option<String>,
    filters: Option<HistoryAdvancedFilters>,
) -> Result<i64, String> {
    get_history_count_from_db(source, search, filters)
}

#[tauri::command]
pub fn get_tags() -> Result<Vec<HistoryTag>, String> {
    get_tags_from_db()
}

#[tauri::command]
pub fn get_collections() -> Result<Vec<HistoryCollection>, String> {
    get_collections_from_db()
}

#[tauri::command]
pub fn create_collection(name: String, color: Option<String>) -> Result<HistoryCollection, String> {
    create_collection_in_db(name, color)
}

#[tauri::command]
pub fn rename_collection(id: String, name: String) -> Result<(), String> {
    rename_collection_in_db(id, name)
}

#[tauri::command]
pub fn delete_collection(id: String) -> Result<(), String> {
    delete_collection_from_db(id)
}

#[tauri::command]
pub fn assign_history_tags(history_id: String, tags: Vec<String>) -> Result<(), String> {
    assign_history_tags_in_db(history_id, tags)
}

#[tauri::command]
pub fn assign_history_collections(
    history_id: String,
    collection_ids: Vec<String>,
) -> Result<(), String> {
    assign_history_collections_in_db(history_id, collection_ids)
}

#[tauri::command]
pub fn remove_history_tag(history_id: String, tag_id: String) -> Result<(), String> {
    remove_history_tag_from_db(history_id, tag_id)
}

#[tauri::command]
pub fn remove_history_from_collection(
    history_id: String,
    collection_id: String,
) -> Result<(), String> {
    remove_history_from_collection_in_db(history_id, collection_id)
}

#[tauri::command]
pub fn check_file_exists(filepath: String) -> bool {
    std::path::Path::new(&filepath).exists()
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RenameDownloadedFileResult {
    pub new_filepath: String,
    pub new_title: String,
}

fn validate_new_name(new_name: &str) -> Result<String, String> {
    let trimmed = new_name.trim();
    if trimmed.is_empty() {
        return Err("File name cannot be empty".to_string());
    }
    if trimmed == "." || trimmed == ".." {
        return Err("Invalid file name".to_string());
    }
    if trimmed.contains('/') || trimmed.contains('\\') {
        return Err("File name cannot contain path separators".to_string());
    }
    if trimmed.contains('\0') {
        return Err("File name contains invalid null byte".to_string());
    }

    Ok(trimmed.to_string())
}

fn build_renamed_path(old_path: &Path, new_name: &str) -> Result<(PathBuf, String), String> {
    if !old_path.exists() {
        return Err("File not found".to_string());
    }
    if !old_path.is_file() {
        return Err("Target is not a file".to_string());
    }

    let validated_name = validate_new_name(new_name)?;

    let parent = old_path
        .parent()
        .ok_or_else(|| "Cannot determine parent directory".to_string())?;

    let mut new_file_name = std::ffi::OsString::from(&validated_name);
    if let Some(ext) = old_path.extension().filter(|e| !e.is_empty()) {
        new_file_name.push(".");
        new_file_name.push(ext);
    }

    Ok((parent.join(new_file_name), validated_name))
}

#[tauri::command]
pub fn rename_downloaded_file(
    filepath: String,
    new_name: String,
    history_id: Option<String>,
) -> Result<RenameDownloadedFileResult, String> {
    let old_path = Path::new(&filepath);
    let (new_path, new_title) = build_renamed_path(old_path, &new_name)?;

    // No-op rename (same target path)
    if new_path == old_path {
        return Ok(RenameDownloadedFileResult {
            new_filepath: filepath,
            new_title,
        });
    }

    if new_path.exists() {
        return Err("A file with this name already exists".to_string());
    }

    std::fs::rename(old_path, &new_path).map_err(|e| format!("Failed to rename file: {}", e))?;

    let new_filepath = new_path
        .to_str()
        .ok_or_else(|| "New file path contains invalid UTF-8".to_string())?
        .to_string();

    let update_result = if let Some(id) = history_id {
        update_history_filepath_and_title_by_id(id, new_filepath.clone(), new_title.clone())
    } else {
        update_history_filepath_and_title(filepath.clone(), new_filepath.clone(), new_title.clone())
    };

    if let Err(e) = update_result {
        // Best effort rollback to keep DB and filesystem consistent.
        let _ = std::fs::rename(&new_path, old_path);
        return Err(e);
    }

    Ok(RenameDownloadedFileResult {
        new_filepath,
        new_title,
    })
}

/// Points a Library entry at a media file the user moved or renamed outside Youwee.
#[tauri::command]
pub fn relocate_history_file(id: String, filepath: String) -> Result<HistoryEntry, String> {
    let new_path = validate_relocated_file(&filepath)?;
    let entry = get_history_entries_by_ids_from_db(vec![id.clone()])?
        .into_iter()
        .next()
        .ok_or_else(|| "History entry not found".to_string())?;

    update_history_filepath_and_title_by_id(id.clone(), new_path, entry.title)?;
    get_history_entries_by_ids_from_db(vec![id])?
        .into_iter()
        .next()
        .ok_or_else(|| "History entry not found".to_string())
}

fn validate_relocated_file(filepath: &str) -> Result<String, String> {
    let trimmed = filepath.trim();
    let path = Path::new(trimmed);
    if trimmed.is_empty() || !path.is_absolute() {
        return Err("Choose a file on this computer".to_string());
    }
    let metadata =
        std::fs::metadata(path).map_err(|e| format!("Cannot read the selected file: {}", e))?;
    if !metadata.is_file() {
        return Err("The selected path is not a file".to_string());
    }
    Ok(trimmed.to_string())
}

#[tauri::command]
pub fn sync_history_renamed_entry(
    id: String,
    filepath: String,
    title: String,
) -> Result<(), String> {
    let trimmed_title = title.trim();
    if trimmed_title.is_empty() {
        return Err("File name cannot be empty".to_string());
    }

    update_history_filepath_and_title_by_id(id, filepath, trimmed_title.to_string())
}

#[tauri::command]
pub async fn open_file_location(filepath: String) -> Result<(), String> {
    let path = Path::new(&filepath);

    if !path.exists() {
        return Err("File not found".to_string());
    }

    let is_dir = path.is_dir();

    #[cfg(target_os = "macos")]
    {
        if is_dir {
            // Open directory directly in Finder
            tokio::process::Command::new("open")
                .arg(&filepath)
                .spawn()
                .map_err(|e| format!("Failed to open folder: {}", e))?;
        } else {
            // Reveal file in Finder
            tokio::process::Command::new("open")
                .arg("-R")
                .arg(&filepath)
                .spawn()
                .map_err(|e| format!("Failed to open location: {}", e))?;
        }
    }

    #[cfg(target_os = "windows")]
    {
        if is_dir {
            // Open directory in Explorer
            tokio::process::Command::new("explorer")
                .arg(&filepath)
                .spawn()
                .map_err(|e| format!("Failed to open folder: {}", e))?;
        } else {
            // Select file in Explorer
            tokio::process::Command::new("explorer")
                .arg("/select,")
                .arg(&filepath)
                .spawn()
                .map_err(|e| format!("Failed to open location: {}", e))?;
        }
    }

    #[cfg(target_os = "linux")]
    {
        if is_dir {
            // Open directory directly
            tokio::process::Command::new("xdg-open")
                .arg(&filepath)
                .spawn()
                .map_err(|e| format!("Failed to open folder: {}", e))?;
        } else {
            // Open parent directory (Linux doesn't have native file select)
            let dir = path.parent().unwrap_or(path);
            tokio::process::Command::new("xdg-open")
                .arg(dir)
                .spawn()
                .map_err(|e| format!("Failed to open location: {}", e))?;
        }
    }

    Ok(())
}

#[tauri::command]
pub async fn open_macos_privacy_settings() -> Result<(), String> {
    #[cfg(target_os = "macos")]
    {
        // Open Privacy & Security > Full Disk Access in System Settings
        // This URL scheme works on macOS Ventura (13.0) and later
        tokio::process::Command::new("open")
            .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_AllFiles")
            .spawn()
            .map_err(|e| format!("Failed to open Privacy Settings: {}", e))?;
        return Ok(());
    }

    #[cfg(not(target_os = "macos"))]
    Err("This command is only available on macOS".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::database::{db_test_guard, get_db, DB_CONNECTION};
    use rusqlite::params;
    use std::fs;
    use std::sync::Mutex;

    fn make_temp_file(name: &str) -> PathBuf {
        let dir =
            std::env::temp_dir().join(format!("youwee-history-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).expect("create temp dir");
        let path = dir.join(name);
        fs::write(&path, b"hello").expect("write temp file");
        path
    }

    #[test]
    fn build_renamed_path_keeps_extension() {
        let old = make_temp_file("video.mp4");
        let (new_path, new_title) =
            build_renamed_path(&old, "new video").expect("build renamed path");
        assert_eq!(new_title, "new video");
        assert_eq!(
            new_path.file_name().and_then(|s| s.to_str()),
            Some("new video.mp4")
        );
        let _ = fs::remove_file(&old);
        let _ = fs::remove_dir_all(old.parent().unwrap_or_else(|| Path::new("/")));
    }

    #[test]
    fn build_renamed_path_rejects_empty_name() {
        let old = make_temp_file("video.mp4");
        let err = build_renamed_path(&old, "  ").expect_err("expected empty name error");
        assert!(err.contains("cannot be empty"));
        let _ = fs::remove_file(&old);
        let _ = fs::remove_dir_all(old.parent().unwrap_or_else(|| Path::new("/")));
    }

    #[test]
    fn build_renamed_path_rejects_path_separator() {
        let old = make_temp_file("video.mp4");
        let err = build_renamed_path(&old, "bad/name").expect_err("expected separator error");
        assert!(err.contains("path separators"));
        let _ = fs::remove_file(&old);
        let _ = fs::remove_dir_all(old.parent().unwrap_or_else(|| Path::new("/")));
    }

    #[test]
    fn build_renamed_path_fails_for_missing_file() {
        let missing =
            std::env::temp_dir().join(format!("youwee-missing-{}.mp4", uuid::Uuid::new_v4()));
        let err = build_renamed_path(&missing, "new").expect_err("expected missing file error");
        assert!(err.contains("File not found"));
    }

    #[test]
    fn delete_history_media_file_removes_regular_file() {
        let file = make_temp_file("video.mp4");

        delete_history_media_file(file.to_str().expect("utf8 path")).expect("delete media file");

        assert!(!file.exists());
        let _ = fs::remove_dir_all(file.parent().unwrap_or_else(|| Path::new("/")));
    }

    #[test]
    fn delete_history_media_file_ignores_missing_file() {
        let missing =
            std::env::temp_dir().join(format!("youwee-missing-{}.mp4", uuid::Uuid::new_v4()));

        delete_history_media_file(missing.to_str().expect("utf8 path"))
            .expect("missing media file should not fail");
    }

    #[test]
    fn delete_history_media_file_removes_its_subtitle_files() {
        let file = make_temp_file("My Video.mp4");
        let dir = file.parent().expect("temp dir").to_path_buf();
        for name in [
            "My Video.en.srt",
            "My Video.zh-Hans.vtt",
            "My Video.srt",
            "My Video Part 2.en.srt",
            "My Video.en.txt",
            "My Video.jpg",
            "Other.en.srt",
        ] {
            fs::write(dir.join(name), b"x").expect("write sidecar");
        }

        delete_history_media_file(file.to_str().expect("utf8 path")).expect("delete media file");

        assert!(!file.exists());
        assert!(!dir.join("My Video.en.srt").exists());
        assert!(!dir.join("My Video.zh-Hans.vtt").exists());
        assert!(!dir.join("My Video.srt").exists());
        assert!(dir.join("My Video Part 2.en.srt").exists());
        assert!(dir.join("My Video.en.txt").exists());
        assert!(dir.join("My Video.jpg").exists());
        assert!(dir.join("Other.en.srt").exists());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn sidecar_subtitle_names_need_a_language_tag_and_subtitle_extension() {
        assert!(is_sidecar_subtitle_name("Clip", "Clip.en.srt"));
        assert!(is_sidecar_subtitle_name("Clip", "Clip.en-US.ASS"));
        assert!(is_sidecar_subtitle_name("Clip", "Clip.lrc"));
        assert!(!is_sidecar_subtitle_name("Clip", "Clip2.en.srt"));
        assert!(!is_sidecar_subtitle_name("Clip", "Clip.en.final.srt"));
        assert!(!is_sidecar_subtitle_name("Clip", "Clip.mp4"));
    }

    #[test]
    fn relocated_files_must_be_existing_regular_files() {
        let file = make_temp_file("moved.mp4");
        let dir = file.parent().expect("temp dir").to_path_buf();

        assert_eq!(
            validate_relocated_file(file.to_str().expect("utf8 path")).expect("valid file"),
            file.to_string_lossy()
        );
        assert!(validate_relocated_file(dir.to_str().expect("utf8 path")).is_err());
        assert!(validate_relocated_file(&dir.join("missing.mp4").to_string_lossy()).is_err());
        assert!(validate_relocated_file("relative/video.mp4").is_err());
        assert!(validate_relocated_file("  ").is_err());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn delete_history_media_file_rejects_directory() {
        let dir =
            std::env::temp_dir().join(format!("youwee-history-test-{}", uuid::Uuid::new_v4()));
        fs::create_dir_all(&dir).expect("create temp dir");

        let error =
            delete_history_media_file(dir.to_str().expect("utf8 path")).expect_err("reject dir");

        assert!(error.contains("Refusing to delete a directory"));
        let _ = fs::remove_dir_all(&dir);
    }

    fn ensure_test_history_table() {
        if DB_CONNECTION.get().is_none() {
            let conn = rusqlite::Connection::open_in_memory().expect("open in-memory db");
            let _ = DB_CONNECTION.set(Mutex::new(conn));
        }

        let conn = get_db().expect("get db");
        conn.execute(
            "CREATE TABLE IF NOT EXISTS history (
                id TEXT PRIMARY KEY,
                url TEXT NOT NULL,
                title TEXT NOT NULL,
                thumbnail TEXT,
                filepath TEXT NOT NULL,
                filesize INTEGER,
                duration INTEGER,
                quality TEXT,
                format TEXT,
                source TEXT,
                downloaded_at INTEGER NOT NULL,
                summary TEXT,
                time_range TEXT
            )",
            [],
        )
        .expect("create history table");
        conn.execute("DELETE FROM history", [])
            .expect("clear history table");
    }

    #[test]
    fn rename_downloaded_file_updates_history_by_id() {
        let _guard = db_test_guard();
        ensure_test_history_table();
        let old = make_temp_file("video.mp4");
        let old_path = old.to_string_lossy().to_string();
        let history_id = uuid::Uuid::new_v4().to_string();

        {
            let conn = get_db().expect("get db");
            conn.execute(
                "INSERT INTO history (id, url, title, filepath, downloaded_at) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![history_id, "https://example.com/v", "video", old_path, 0_i64],
            )
            .expect("insert history row");
        }

        let result = rename_downloaded_file(
            old.to_string_lossy().to_string(),
            "renamed".to_string(),
            Some(history_id.clone()),
        )
        .expect("rename should succeed");

        let (db_title, db_filepath): (String, String) = {
            let conn = get_db().expect("get db");
            conn.query_row(
                "SELECT title, filepath FROM history WHERE id = ?1",
                params![history_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("query updated history row")
        };

        assert_eq!(db_title, "renamed");
        assert_eq!(db_filepath, result.new_filepath);
        assert!(Path::new(&result.new_filepath).exists());

        let _ = fs::remove_file(&result.new_filepath);
        let _ = fs::remove_dir_all(
            Path::new(&result.new_filepath)
                .parent()
                .unwrap_or_else(|| Path::new("/")),
        );
    }

    #[test]
    fn rename_downloaded_file_updates_history_by_filepath_fallback() {
        let _guard = db_test_guard();
        ensure_test_history_table();
        let old = make_temp_file("movie.mkv");
        let old_path = old.to_string_lossy().to_string();
        let history_id = uuid::Uuid::new_v4().to_string();

        {
            let conn = get_db().expect("get db");
            conn.execute(
                "INSERT INTO history (id, url, title, filepath, downloaded_at) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![history_id, "https://example.com/m", "movie", old_path, 0_i64],
            )
            .expect("insert history row");
        }

        let result = rename_downloaded_file(
            old.to_string_lossy().to_string(),
            "movie-new".to_string(),
            None,
        )
        .expect("rename should succeed");

        let (db_title, db_filepath): (String, String) = {
            let conn = get_db().expect("get db");
            conn.query_row(
                "SELECT title, filepath FROM history WHERE id = ?1",
                params![history_id],
                |row| Ok((row.get(0)?, row.get(1)?)),
            )
            .expect("query updated history row")
        };

        assert_eq!(db_title, "movie-new");
        assert_eq!(db_filepath, result.new_filepath);
        assert!(Path::new(&result.new_filepath).exists());

        let _ = fs::remove_file(&result.new_filepath);
        let _ = fs::remove_dir_all(
            Path::new(&result.new_filepath)
                .parent()
                .unwrap_or_else(|| Path::new("/")),
        );
    }
}
