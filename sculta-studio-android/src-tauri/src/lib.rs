mod mcp_server;

use serde::Serialize;

#[derive(Serialize)]
struct AppInfo {
    name: String,
    version: String,
    engine: String,
}

/// Informasi aplikasi untuk tab Tentang di masa depan dan diagnostik sesi.
/// Logika pemodelan berjalan di frontend memakai engine Sculta (WASM Rust
/// yang dibundel sebagai aset). Perintah native selain ini adalah server
/// MCP lokal di mcp_server.rs, yang meneruskan panggilan agent ke frontend
/// lewat event `mcp://tool-call` sehingga agent bisa live modeling dan
/// hasilnya langsung terlihat di viewport aplikasi.
#[tauri::command]
fn app_info() -> AppInfo {
    AppInfo {
        name: "Sculta Studio".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        engine: "sculta-core (Rust, WASM)".to_string(),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(mcp_server::McpState::default())
        .invoke_handler(tauri::generate_handler![
            app_info,
            mcp_server::mcp_start,
            mcp_server::mcp_stop,
            mcp_server::mcp_respond
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
