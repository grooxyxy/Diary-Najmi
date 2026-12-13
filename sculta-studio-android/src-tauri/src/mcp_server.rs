//! Server MCP lokal untuk APK final.
//!
//! Stdio MCP bawaan Sculta tidak bisa berjalan di dalam sandbox Android,
//! jadi transportnya diganti HTTP di 127.0.0.1 dengan token wajib. Server
//! ini sengaja ditulis hanya dengan std (TcpListener) plus serde_json agar
//! tidak menambah dependensi jaringan yang belum teruji. Setiap panggilan
//! tool diteruskan ke frontend (di situlah engine Sculta WASM berjalan)
//! lewat event Tauri `mcp://tool-call`, dan frontend menjawab lewat
//! perintah `mcp_respond`. Tool yang didukung sama persis dengan upstream:
//! eval, inspect, tx, export.

use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

#[derive(Default)]
pub struct McpState {
    pending: Arc<Mutex<HashMap<String, mpsc::Sender<String>>>>,
    token: Arc<Mutex<String>>,
    running: Arc<AtomicBool>,
    counter: Arc<Mutex<u64>>,
}

fn tools_schema() -> Value {
    json!([
        {
            "name": "eval",
            "description": "Jalankan Sculta-Pipe secara transaksional (strict default true, otomatis rollback bila tidak watertight). Hasilnya langsung terlihat di viewport aplikasi.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "code": { "type": "string" },
                    "strict": { "type": "boolean" },
                    "unit": { "type": "string" },
                    "scene": { "type": "boolean" },
                    "out": { "type": "array", "items": { "type": "string" } }
                },
                "required": ["code"]
            }
        },
        {
            "name": "inspect",
            "description": "Invariants scene atau satu part, lint otomatis lewat teks observasi, atau spec per topik (deform, curves, uv, remesh, scene).",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "topic": { "type": "string" },
                    "part": { "type": "string" },
                    "lint": { "type": "boolean" }
                }
            }
        },
        {
            "name": "tx",
            "description": "Kontrol keadaan sesi: checkpoint, rollback, undo, reset.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "action": { "type": "string", "enum": ["checkpoint", "rollback", "undo", "reset"] },
                    "tag": { "type": "string" }
                },
                "required": ["action"]
            }
        },
        {
            "name": "export",
            "description": "Ekspor model atau render ke berkas di perangkat (glb, step, 3mf, stl, obj, fbx, svg, png). FBX dikonversi dari GLB di aplikasi dengan satuan sentimeter. App melaporkan nama berkas dan ukurannya.",
            "inputSchema": {
                "type": "object",
                "properties": {
                    "format": { "type": "string" },
                    "path": { "type": "string" },
                    "scene": { "type": "boolean" }
                }
            }
        }
    ])
}

fn write_http(stream: &mut TcpStream, status: u16, reason: &str, body: &str) {
    let response = format!(
        "HTTP/1.1 {} {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
        status,
        reason,
        body.len(),
        body
    );
    let _ = stream.write_all(response.as_bytes());
    let _ = stream.flush();
}

fn read_request(stream: &mut TcpStream) -> Option<(String, Vec<u8>, Vec<u8>)> {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(15)));
    let mut buf: Vec<u8> = Vec::new();
    let mut chunk = [0u8; 4096];
    let header_end;
    loop {
        match stream.read(&mut chunk) {
            Ok(0) => return None,
            Ok(n) => {
                buf.extend_from_slice(&chunk[..n]);
                if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                    header_end = pos + 4;
                    break;
                }
                if buf.len() > 65536 {
                    return None;
                }
            }
            Err(_) => return None,
        }
    }
    let header_text = String::from_utf8_lossy(&buf[..header_end]).to_string();
    let mut content_length: usize = 0;
    for line in header_text.lines() {
        let lower = line.to_ascii_lowercase();
        if let Some(rest) = lower.strip_prefix("content-length:") {
            content_length = rest.trim().parse().unwrap_or(0);
        }
    }
    let mut body = buf[header_end..].to_vec();
    while body.len() < content_length {
        match stream.read(&mut chunk) {
            Ok(0) => break,
            Ok(n) => body.extend_from_slice(&chunk[..n]),
            Err(_) => break,
        }
    }
    body.truncate(content_length);
    let request_line = header_text.lines().next().unwrap_or("").to_string();
    Some((request_line, header_text.into_bytes(), body))
}

fn header_value(headers: &[u8], name: &str) -> Option<String> {
    let text = String::from_utf8_lossy(headers);
    for line in text.lines() {
        if let Some((k, v)) = line.split_once(':') {
            if k.trim().eq_ignore_ascii_case(name) {
                return Some(v.trim().to_string());
            }
        }
    }
    None
}

fn handle_rpc(req: &Value, app: &AppHandle, state: &McpState) -> Option<String> {
    let method = req.get("method").and_then(|m| m.as_str()).unwrap_or("");
    let id = req.get("id").cloned().unwrap_or(Value::Null);
    if method.starts_with("notifications/") {
        return None;
    }
    let (result, error): (Option<Value>, Option<Value>) = match method {
        "initialize" => (
            Some(json!({
                "protocolVersion": "2024-11-05",
                "capabilities": { "tools": {} },
                "serverInfo": { "name": "sculta-mcp-apk", "version": "0.1.0" }
            })),
            None,
        ),
        "ping" => (Some(json!({})), None),
        "tools/list" => (Some(json!({ "tools": tools_schema() })), None),
        "tools/call" => {
            let params = req.get("params").cloned().unwrap_or(json!({}));
            let name = params.get("name").and_then(|n| n.as_str()).unwrap_or("").to_string();
            let arguments = params.get("arguments").cloned().unwrap_or(json!({}));
            let mut counter = state.counter.lock().unwrap();
            *counter += 1;
            let seq = *counter;
            drop(counter);
            let millis = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0);
            let request_id = format!("mcp-{}-{}", millis, seq);
            let (tx, rx) = mpsc::channel::<String>();
            state
                .pending
                .lock()
                .unwrap()
                .insert(request_id.clone(), tx);
            let payload = json!({
                "requestId": request_id,
                "name": name,
                "arguments": arguments
            });
            if let Err(e) = app.emit("mcp://tool-call", payload) {
                state.pending.lock().unwrap().remove(&request_id);
                (
                    Some(json!({
                        "content": [{ "type": "text", "text": format!("ERR meneruskan panggilan ke aplikasi gagal: {}", e) }],
                        "isError": true
                    })),
                    None,
                )
            } else {
                match rx.recv_timeout(Duration::from_secs(25)) {
                    Ok(text_json) => {
                        let parsed: Value =
                            serde_json::from_str(&text_json).unwrap_or_else(|_| json!({ "text": text_json, "isError": true }));
                        let text = parsed.get("text").and_then(|t| t.as_str()).unwrap_or("").to_string();
                        let is_error = parsed.get("isError").and_then(|b| b.as_bool()).unwrap_or(true);
                        (
                            Some(json!({
                                "content": [{ "type": "text", "text": text }],
                                "isError": is_error
                            })),
                            None,
                        )
                    }
                    Err(_) => {
                        state.pending.lock().unwrap().remove(&request_id);
                        (
                            Some(json!({
                                "content": [{ "type": "text", "text": "ERR timeout menunggu aplikasi menjawab (25 detik)." }],
                                "isError": true
                            })),
                            None,
                        )
                    }
                }
            }
        }
        _ => (
            None,
            Some(json!({ "code": -32601, "message": format!("method not found: {}", method) })),
        ),
    };
    let body = if let Some(err) = error {
        json!({ "jsonrpc": "2.0", "id": id, "error": err })
    } else {
        json!({ "jsonrpc": "2.0", "id": id, "result": result.unwrap_or(json!({})) })
    };
    Some(body.to_string())
}

fn handle_client(mut stream: TcpStream, app: AppHandle, state: McpState) {
    let (request_line, headers, body) = match read_request(&mut stream) {
        Some(v) => v,
        None => return,
    };
    if !request_line.starts_with("POST") {
        write_http(
            &mut stream,
            405,
            "Method Not Allowed",
            "{\"jsonrpc\":\"2.0\",\"id\":null,\"error\":{\"code\":-32601,\"message\":\"hanya POST yang didukung\"}}",
        );
        return;
    }
    let expected = state.token.lock().unwrap().clone();
    if !expected.is_empty() {
        let got = header_value(&headers, "x-sculta-token").unwrap_or_default();
        if got != expected {
            write_http(
                &mut stream,
                401,
                "Unauthorized",
                "{\"jsonrpc\":\"2.0\",\"id\":null,\"error\":{\"code\":-32001,\"message\":\"token tidak valid\"}}",
            );
            return;
        }
    }
    let req: Value = match serde_json::from_slice(&body) {
        Ok(v) => v,
        Err(e) => {
            write_http(
                &mut stream,
                400,
                "Bad Request",
                &json!({ "jsonrpc": "2.0", "id": null, "error": { "code": -32700, "message": format!("parse error: {}", e) } }).to_string(),
            );
            return;
        }
    };
    match handle_rpc(&req, &app, &state) {
        Some(response) => write_http(&mut stream, 200, "OK", &response),
        None => write_http(&mut stream, 202, "Accepted", ""),
    }
}

#[tauri::command]
pub fn mcp_start(
    app: AppHandle,
    state: tauri::State<'_, McpState>,
    port: u16,
    token: String,
) -> Result<String, String> {
    if state.running.swap(true, Ordering::SeqCst) {
        return Err("server MCP sudah berjalan".to_string());
    }
    *state.token.lock().unwrap() = token;
    let listener = match TcpListener::bind(("127.0.0.1", port)) {
        Ok(l) => l,
        Err(e) => {
            state.running.store(false, Ordering::SeqCst);
            return Err(format!("bind 127.0.0.1:{} gagal: {}", port, e));
        }
    };
    let _ = listener.set_nonblocking(true);
    let pending = state.pending.clone();
    let token_arc = state.token.clone();
    let running = state.running.clone();
    let counter = state.counter.clone();
    std::thread::spawn(move || {
        let app_state = McpState {
            pending,
            token: token_arc,
            running: running.clone(),
            counter,
        };
        while running.load(Ordering::SeqCst) {
            match listener.accept() {
                Ok((stream, _)) => {
                    let app2 = app.clone();
                    let st = McpState {
                        pending: app_state.pending.clone(),
                        token: app_state.token.clone(),
                        running: app_state.running.clone(),
                        counter: app_state.counter.clone(),
                    };
                    std::thread::spawn(move || handle_client(stream, app2, st));
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                    std::thread::sleep(Duration::from_millis(150));
                }
                Err(_) => {
                    std::thread::sleep(Duration::from_millis(150));
                }
            }
        }
    });
    Ok(format!("server MCP berjalan di 127.0.0.1:{}", port))
}

#[tauri::command]
pub fn mcp_stop(state: tauri::State<'_, McpState>) -> Result<String, String> {
    state.running.store(false, Ordering::SeqCst);
    Ok("server MCP berhenti".to_string())
}

#[tauri::command]
pub fn mcp_respond(
    state: tauri::State<'_, McpState>,
    request_id: String,
    text: String,
    is_error: bool,
) -> Result<(), String> {
    let sender = state
        .pending
        .lock()
        .unwrap()
        .remove(&request_id)
        .ok_or_else(|| "requestId tidak dikenal".to_string())?;
    let payload = json!({ "text": text, "isError": is_error }).to_string();
    sender
        .send(payload)
        .map_err(|_| "penerima jawaban sudah pergi".to_string())?;
    Ok(())
}
