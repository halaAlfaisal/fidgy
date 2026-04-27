use axum::{extract::State, routing::post, Json, Router};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, Manager};

#[derive(Deserialize, Serialize, Clone)]
struct ClaudeEvent {
    event: String,
}

fn show_main(handle: &AppHandle) {
    if let Some(win) = handle.get_webview_window("main") {
        let _ = win.show();
        let _ = win.unminimize();
        let _ = win.set_focus();
    }
}

async fn handle_event(
    State(handle): State<AppHandle>,
    Json(payload): Json<ClaudeEvent>,
) -> &'static str {
    show_main(&handle);
    let _ = handle.emit("claude-event", payload);
    "ok"
}

async fn start_server(handle: AppHandle) {
    let app = Router::new()
        .route("/event", post(handle_event))
        .with_state(handle);
    let listener = match tokio::net::TcpListener::bind("127.0.0.1:7777").await {
        Ok(l) => l,
        Err(e) => {
            log::error!("Fidget listener failed to bind 127.0.0.1:7777 — {}", e);
            return;
        }
    };
    let _ = axum::serve(listener, app).await;
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                start_server(handle).await;
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|app_handle, event| {
            // macOS: clicking the dock icon while the window is hidden fires
            // a Reopen event. Restore the main window in that case.
            if let tauri::RunEvent::Reopen {
                has_visible_windows, ..
            } = event
            {
                if !has_visible_windows {
                    show_main(app_handle);
                }
            }
        });
}
