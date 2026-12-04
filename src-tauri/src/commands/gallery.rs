use std::collections::VecDeque;
use std::path::{Path, PathBuf};
use std::process::Stdio;

use tauri::AppHandle;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

use crate::database::add_log_internal;
use crate::database::upsert_gallery_history_internal;
use crate::services::{build_cookie_args, get_gallerydl_path, system_gallerydl_not_found_message};
use crate::types::BackendError;
use crate::utils::{normalize_url, sanitize_output_path, validate_url, CommandExt};

const RECENT_OUTPUT_LIMIT: usize = 30;

#[derive(serde::Serialize)]
pub struct GalleryDownloadResult {
    /// Folder holding this link's files (e.g. `<destination>/instagram/<user>`)
    pub filepath: String,
    pub history_id: Option<String>,
    /// Files downloaded by this run
    pub downloaded_count: usize,
    /// Files skipped because they already exist on disk
    pub skipped_count: usize,
}

/// One file reported by gallery-dl on stdout.
#[derive(Debug, PartialEq)]
struct GalleryOutputFile {
    path: PathBuf,
    skipped: bool,
}

/// gallery-dl prints each downloaded file's path on stdout, and `# <path>` for files it
/// skipped because they already exist.
fn parse_gallery_output_line(line: &str) -> Option<GalleryOutputFile> {
    let line = line.trim_end_matches(['\r', '\n']);
    let (raw_path, skipped) = match line.strip_prefix("# ") {
        Some(rest) => (rest, true),
        None => (line, false),
    };
    let path = PathBuf::from(raw_path.trim());
    if raw_path.trim().is_empty() || !path.is_absolute() {
        return None;
    }
    Some(GalleryOutputFile { path, skipped })
}

/// Deepest folder containing every reported file, kept inside the chosen destination.
fn common_output_dir(files: &[GalleryOutputFile], destination: &Path) -> PathBuf {
    let mut common: Option<PathBuf> = None;
    for file in files {
        let Some(parent) = file.path.parent() else {
            continue;
        };
        common = Some(match common {
            None => parent.to_path_buf(),
            Some(current) => current
                .components()
                .zip(parent.components())
                .take_while(|(a, b)| a == b)
                .map(|(a, _)| a.as_os_str())
                .collect(),
        });
    }
    match common {
        Some(dir) if dir.starts_with(destination) => dir,
        _ => destination.to_path_buf(),
    }
}

/// Library title for a gallery download: the folder path below the destination
/// (e.g. "instagram/username"), or the URL when files went straight into the destination.
fn gallery_history_title(output_dir: &Path, destination: &Path, url: &str) -> String {
    output_dir
        .strip_prefix(destination)
        .ok()
        .map(|relative| {
            relative
                .components()
                .map(|part| part.as_os_str().to_string_lossy().into_owned())
                .collect::<Vec<_>>()
                .join("/")
        })
        .filter(|title| !title.is_empty())
        .unwrap_or_else(|| url.to_string())
}

fn push_recent_output(buffer: &mut VecDeque<String>, line: &str) {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return;
    }
    if buffer.len() >= RECENT_OUTPUT_LIMIT {
        buffer.pop_front();
    }
    buffer.push_back(trimmed.to_string());
}

fn kill_gallery_processes() {
    #[cfg(unix)]
    {
        use std::process::Command as StdCommand;
        StdCommand::new("pkill")
            .args(["-9", "-f", "gallery-dl"])
            .spawn()
            .ok();
    }
    #[cfg(windows)]
    {
        use std::process::Command as StdCommand;
        let mut cmd = StdCommand::new("taskkill");
        cmd.args(["/F", "/IM", "gallery-dl.exe"]);
        cmd.hide_window();
        cmd.spawn().ok();
    }
}

#[tauri::command]
pub async fn stop_gallery_download() -> Result<(), String> {
    kill_gallery_processes();
    Ok(())
}

#[tauri::command]
pub async fn download_gallery(
    app: AppHandle,
    url: String,
    output_path: String,
    log_stderr: Option<bool>,
    cookie_mode: Option<String>,
    cookie_browser: Option<String>,
    cookie_browser_profile: Option<String>,
    cookie_file_path: Option<String>,
    cookie_skip_patterns: Option<Vec<String>>,
    proxy_url: Option<String>,
    source: Option<String>,
) -> Result<GalleryDownloadResult, String> {
    validate_url(&url).map_err(|e| BackendError::from_message(e).to_wire_string())?;
    let url = normalize_url(&url);

    let Some(binary_path) = get_gallerydl_path(&app) else {
        return Err(BackendError::new(
            crate::types::code::GALLERYDL_NOT_FOUND,
            system_gallerydl_not_found_message(),
        )
        .with_retryable(false)
        .to_wire_string());
    };

    let sanitized_path = sanitize_output_path(&output_path)
        .map_err(|e| BackendError::from_message(e).to_wire_string())?;

    // No --download-archive: gallery-dl already skips files that exist on disk, so downloading
    // a link again fetches new or deleted files only. A shared archive used to block those.
    let mut args = vec!["--destination".to_string(), sanitized_path.clone()];

    args.extend(build_cookie_args(
        &url,
        cookie_mode.as_deref(),
        cookie_browser.as_deref(),
        cookie_browser_profile.as_deref(),
        cookie_file_path.as_deref(),
        cookie_skip_patterns.as_deref(),
    ));

    if let Some(proxy) = proxy_url.as_ref() {
        if !proxy.is_empty() {
            args.push("--proxy".to_string());
            args.push(proxy.clone());
        }
    }

    args.push(url.clone());

    let command_str = format!("[{}] gallery-dl {}", binary_path.display(), args.join(" "));
    add_log_internal("command", &command_str, None, Some(&url)).ok();

    let mut cmd = Command::new(&binary_path);
    cmd.args(&args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    cmd.hide_window();

    let mut child = cmd.spawn().map_err(|e| {
        BackendError::from_message(format!("Failed to start gallery-dl: {}", e)).to_wire_string()
    })?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    let stdout_task = tokio::spawn(async move {
        let mut recent = VecDeque::with_capacity(RECENT_OUTPUT_LIMIT);
        let mut files = Vec::new();
        if let Some(stdout) = stdout {
            let mut reader = BufReader::new(stdout).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                push_recent_output(&mut recent, &line);
                if let Some(file) = parse_gallery_output_line(&line) {
                    files.push(file);
                }
            }
        }
        (recent, files)
    });

    let url_for_stderr = url.clone();
    let stderr_enabled = log_stderr.unwrap_or(true);
    let stderr_task = tokio::spawn(async move {
        let mut recent = VecDeque::with_capacity(RECENT_OUTPUT_LIMIT);
        if let Some(stderr) = stderr {
            let mut reader = BufReader::new(stderr).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                if stderr_enabled {
                    add_log_internal("stderr", &line, None, Some(&url_for_stderr)).ok();
                }
                push_recent_output(&mut recent, &line);
            }
        }
        recent
    });

    let status = child.wait().await.map_err(|e| {
        BackendError::from_message(format!("gallery-dl process error: {}", e)).to_wire_string()
    })?;

    let (stdout_recent, output_files) = stdout_task.await.unwrap_or_default();
    let mut recent_lines: Vec<String> = stdout_recent.into_iter().collect();
    recent_lines.extend(stderr_task.await.unwrap_or_default().into_iter());

    if !status.success() {
        let reason = recent_lines
            .iter()
            .rev()
            .find(|line| {
                let lower = line.to_lowercase();
                lower.contains("error")
                    || lower.contains("failed")
                    || lower.contains("forbidden")
                    || lower.contains("too many requests")
                    || lower.contains("not found")
            })
            .cloned()
            .or_else(|| recent_lines.last().cloned())
            .unwrap_or_else(|| "Unknown error".to_string());

        return Err(BackendError::from_message(format!(
            "Gallery download failed (exit code {}): {}",
            status.code().unwrap_or(-1),
            reason
        ))
        .with_param("exitCode", status.code().unwrap_or(-1))
        .to_wire_string());
    }

    let destination = PathBuf::from(&sanitized_path);
    let output_dir = common_output_dir(&output_files, &destination);
    let downloaded_count = output_files.iter().filter(|file| !file.skipped).count();
    let skipped_count = output_files.len() - downloaded_count;
    let mut total_size: u64 = 0;
    for file in &output_files {
        if let Ok(metadata) = tokio::fs::metadata(&file.path).await {
            total_size += metadata.len();
        }
    }
    let output_dir_str = output_dir.to_string_lossy().to_string();

    let history_id = upsert_gallery_history_internal(
        url.clone(),
        gallery_history_title(&output_dir, &destination, &url),
        output_dir_str.clone(),
        (total_size > 0).then_some(total_size),
        source.or(Some("gallery-dl".to_string())),
    )
    .ok();

    add_log_internal(
        "success",
        &format!(
            "Gallery download completed: {} new, {} already downloaded ({})",
            downloaded_count, skipped_count, output_dir_str
        ),
        None,
        Some(&url),
    )
    .ok();

    Ok(GalleryDownloadResult {
        filepath: output_dir_str,
        history_id,
        downloaded_count,
        skipped_count,
    })
}

#[cfg(test)]
mod gallery_output_tests {
    use super::*;

    fn file(path: &str, skipped: bool) -> GalleryOutputFile {
        GalleryOutputFile {
            path: PathBuf::from(path),
            skipped,
        }
    }

    #[test]
    fn parses_downloaded_and_skipped_paths() {
        assert_eq!(
            parse_gallery_output_line("/dl/instagram/nasa/1.jpg"),
            Some(file("/dl/instagram/nasa/1.jpg", false))
        );
        assert_eq!(
            parse_gallery_output_line("# /dl/instagram/nasa/2.mp4"),
            Some(file("/dl/instagram/nasa/2.mp4", true))
        );
        assert_eq!(parse_gallery_output_line("[instagram][info] Logged in"), None);
        assert_eq!(parse_gallery_output_line(""), None);
    }

    #[test]
    fn finds_profile_folder_and_title() {
        let destination = Path::new("/dl");
        let files = vec![
            file("/dl/instagram/nasa/1.jpg", false),
            file("/dl/instagram/nasa/2.mp4", true),
        ];
        let dir = common_output_dir(&files, destination);
        assert_eq!(dir, PathBuf::from("/dl/instagram/nasa"));
        assert_eq!(gallery_history_title(&dir, destination, "https://x"), "instagram/nasa");
    }

    #[test]
    fn falls_back_to_destination() {
        let destination = Path::new("/dl");
        assert_eq!(common_output_dir(&[], destination), PathBuf::from("/dl"));
        let outside = vec![file("/elsewhere/a.jpg", false)];
        assert_eq!(common_output_dir(&outside, destination), PathBuf::from("/dl"));
        let mixed = vec![
            file("/dl/twitter/a/1.jpg", false),
            file("/dl/twitter/b/2.jpg", false),
        ];
        let dir = common_output_dir(&mixed, destination);
        assert_eq!(dir, PathBuf::from("/dl/twitter"));
        assert_eq!(
            gallery_history_title(destination, destination, "https://x.com/u"),
            "https://x.com/u"
        );
    }
}
