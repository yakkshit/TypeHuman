use std::process::Command;

/// Runs a `.th` file via `th run --json <file>` and returns the raw JSON output.
pub fn run_json(file_path: &str) -> Result<String, String> {
    let output = Command::new("th")
        .args(["run", "--json", file_path])
        .output()
        .map_err(|e| format!("Failed to invoke `th`: {e}. Install with `npm i -g typehuman`."))?;

    let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(format!("TypeHuman failed: {stderr} {stdout}"));
    }
    Ok(stdout)
}
