use crate::application::store::{SharedStore, Snapshot};
use crate::application::updates::update;
use crate::transport::http as bridge;
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
};
use tauri::{Emitter, Manager, PhysicalPosition};

#[derive(Default, Clone, Debug, PartialEq, Serialize, Deserialize)]
pub(crate) struct Position {
    pub(crate) x: i32,
    pub(crate) y: i32,
    /// Set while the pet is tucked into a screen edge; `x`/`y` are then where it comes back.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub(crate) edge: Option<super::pet_dock::Edge>,
}

pub(crate) fn save_positions(desktop: &Desktop, positions: &HashMap<String, Position>) {
    if let Ok(json) = serde_json::to_vec(positions) {
        let temp = desktop.data_dir.join("positions.tmp");
        if std::fs::write(&temp, json).is_ok() {
            let _ = std::fs::rename(temp, desktop.data_dir.join("positions.json"));
        }
    }
}
pub(crate) struct Desktop {
    pub(crate) visible: AtomicBool,
    pub(crate) onboarding_active: AtomicBool,
    pub(crate) onboarding_initialized: AtomicBool,
    pub(crate) hidden_slots: Mutex<[bool; 3]>,
    pub(crate) positions: Mutex<HashMap<String, Position>>,
    pub(crate) data_dir: PathBuf,
    pub(crate) bridge: Mutex<Option<bridge::BridgeHandle>>,
}

fn pet_has_content(snapshot: &Snapshot, slot: usize) -> bool {
    if slot > 2 { return false; }
    let assigned = snapshot.slots.iter().any(|s| s.session_id.is_some()) || !snapshot.pet_links.is_empty();
    snapshot.slots.iter().any(|s| s.index == slot && s.session_id.is_some())
        || snapshot.pet_links.iter().any(|link| link.slot == slot)
        || (slot == 0 && !assigned)
}

fn onboarding_suppressed(active: bool, initialized: bool, manager_visible: bool, manager_minimized: bool, manager_focused: bool) -> bool {
    // Before the first frontend report, avoid a flash over the loading guide.
    // Once initialized, a guide behind Codex must not hide the working pet.
    manager_visible && !manager_minimized && (!initialized || (active && manager_focused))
}

fn overlays_suppressed(app: &tauri::AppHandle) -> bool {
    let (active, initialized) = app.try_state::<Desktop>()
        .map(|state| (state.onboarding_active.load(Ordering::Relaxed), state.onboarding_initialized.load(Ordering::Relaxed)))
        .unwrap_or((false, true));
    app.get_webview_window("main").is_some_and(|window| onboarding_suppressed(
        active, initialized, window.is_visible().unwrap_or(true), window.is_minimized().unwrap_or(false), window.is_focused().unwrap_or(false),
    ))
}

fn pet_should_show(visible: bool, hidden: bool, has_content: bool, suppressed: bool) -> bool {
    visible && !hidden && has_content && !suppressed
}

fn require_onboarding_manager(label: &str) -> Result<(), String> {
    if label == "main" { Ok(()) } else { Err("안내 화면에서만 표시 상태를 바꿀 수 있습니다.".into()) }
}

fn set_onboarding_flag(desktop: &Desktop, active: bool) {
    desktop.onboarding_active.store(active, Ordering::Relaxed);
    desktop.onboarding_initialized.store(true, Ordering::Relaxed);
}

pub(crate) fn set_onboarding_active(window: &tauri::WebviewWindow, active: bool) -> Result<(), String> {
    require_onboarding_manager(window.label())?;
    let desktop = window.app_handle().try_state::<Desktop>().ok_or("앱 표시 상태를 읽을 수 없습니다.")?;
    set_onboarding_flag(&desktop, active);
    refresh_pet_visibility(window.app_handle());
    Ok(())
}

pub(crate) fn emit(app: &tauri::AppHandle, snapshot: Snapshot) {
    let _ = app.emit("autopets://snapshot", &snapshot);
    apply_pet_visibility(app, &snapshot);
}

// Window lifecycle events restore the user's existing choices even when the
// frontend did not get a chance to run its onboarding cleanup.
pub(crate) fn refresh_pet_visibility(app: &tauri::AppHandle) {
    if let Some(store) = app.try_state::<SharedStore>() {
        let snapshot = store.lock().ok().map(|state| state.snapshot());
        if let Some(snapshot) = snapshot { apply_pet_visibility(app, &snapshot); }
    }
}

fn apply_pet_visibility(app: &tauri::AppHandle, snapshot: &Snapshot) {
    let visible = app
        .try_state::<Desktop>()
        .map(|s| s.visible.load(Ordering::Relaxed))
        .unwrap_or(true);
    let hidden_slots = app
        .try_state::<Desktop>()
        .map(|s| s.hidden_slots.lock().map(|h| *h).unwrap_or([false; 3]))
        .unwrap_or([false; 3]);
    let suppressed = overlays_suppressed(app);
    for slot in &snapshot.slots {
        if let Some(window) = app.get_webview_window(&format!("pet-{}", slot.index)) {
            if pet_should_show(visible, hidden_slots[slot.index], pet_has_content(snapshot, slot.index), suppressed) {
                if !window.is_visible().unwrap_or(false) {
                    let _ = window.show();
                }
            } else if window.is_visible().unwrap_or(true) {
                let _ = window.hide();
            }
        }
    }
}

pub(crate) fn show_manager(
    app: tauri::AppHandle,
    section: Option<String>,
    session_id: Option<String>,
) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
        refresh_pet_visibility(&app);
        // 복습 도우미 "문제 묶음": the app's batch page.
        if section.as_deref() == Some("review") {
            let _ = window.emit("autopets://open-review-batches", serde_json::json!({}));
        }
        if section.as_deref() == Some("assistance") {
            let _ = window.emit(
                "autopets://open-assistance",
                serde_json::json!({"sessionId":session_id}),
            );
        }
    }
}

/// Opens the manager on a recommendation after the user clicked it on a pet.
pub(crate) fn open_recommendation(app: tauri::AppHandle, id: &str, pet_id: Option<&str>) {
    show_manager(app.clone(), None, None);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.emit("autopets://open-recommendation", serde_json::json!({"id":id,"petId":pet_id}));
    }
}

pub(crate) fn reopen(app: &tauri::AppHandle) {
    // Reopening the manager is not the explicit "show all pets" action.
    show_manager(app.clone(), None, None);
}

/// A second launch with `--show-pets [--chat <thread id>]`: Codex called AutoPets
/// (`$autopets`, `/오토펫`). The dog pets come out now, before the chat is connected,
/// and the manager is neither opened nor focused. Pets the user hid are shown again for
/// this explicit call; a pet tucked into a screen edge restores itself (its window
/// listens for `autopets://pet-summoned`). Visible pets are left as they are.
pub(crate) fn second_launch(app: &tauri::AppHandle, argv: &[String]) {
    if !argv.iter().any(|arg| arg == "--show-pets") { return reopen(app); }
    let chat = argv.iter().position(|arg| arg == "--chat").and_then(|i| argv.get(i + 1))
        .filter(|id| uuid::Uuid::parse_str(id).is_ok()).cloned();
    summon_pets(app, chat);
}

pub(crate) fn summon_pets(app: &tauri::AppHandle, chat: Option<String>) {
    if let Some(desktop) = app.try_state::<Desktop>() {
        desktop.visible.store(true, Ordering::Relaxed);
        if let Ok(mut hidden) = desktop.hidden_slots.lock() { *hidden = [false; 3]; }
        // Right after a cold start the manager page may not have reported its first-use guide yet;
        // an explicit call from Codex does not wait for that report. A guide that is open and
        // focused still keeps the pets out of its way (`onboarding_suppressed`).
        desktop.onboarding_initialized.store(true, Ordering::Relaxed);
    }
    refresh_pet_visibility(app);
    let _ = app.emit("autopets://pet-summoned", serde_json::json!({"chatId": chat, "at": crate::domain::activity::now_ms()}));
}

pub(crate) fn set_pets_visible(
    app: tauri::AppHandle,
    store: tauri::State<SharedStore>,
    desktop: tauri::State<Desktop>,
    visible: bool,
) {
    desktop.visible.store(visible, Ordering::Relaxed);
    if visible {
        if let Ok(mut hidden) = desktop.hidden_slots.lock() {
            *hidden = [false; 3];
        }
    }
    let _ = crate::application::updates::publish_snapshot(&store, |snapshot| emit(&app, snapshot));
}

pub(crate) fn change_slot_visibility(
    desktop: &Desktop,
    slot: usize,
    visible: bool,
) -> Result<(), String> {
    if slot > 2 {
        return Err("펫 슬롯이 올바르지 않습니다.".into());
    }
    let mut hidden = desktop
        .hidden_slots
        .lock()
        .map_err(|_| "펫 표시 상태를 변경할 수 없습니다.")?;
    if visible && !desktop.visible.swap(true, Ordering::Relaxed) {
        *hidden = [true; 3];
    }
    hidden[slot] = !visible;
    Ok(())
}

pub(crate) fn set_pet_visible(
    app: tauri::AppHandle,
    store: tauri::State<SharedStore>,
    desktop: tauri::State<Desktop>,
    slot: usize,
    visible: bool,
) -> Result<(), String> {
    change_slot_visibility(&desktop, slot, visible)?;
    let snapshot = store
        .lock()
        .map_err(|_| "상태를 읽을 수 없습니다.")?
        .snapshot();
    emit(&app, snapshot);
    if !visible {
        if let Some(window) = app.get_webview_window(&format!("pet-{slot}")) {
            let _ = window.emit(
                "autopets://collapse-pets",
                serde_json::json!({"exceptSlot":null}),
            );
        }
    }
    Ok(())
}

pub(crate) fn open_pet(
    app: tauri::AppHandle,
    store: tauri::State<SharedStore>,
    desktop: tauri::State<Desktop>,
    slot: usize,
) -> Result<(), String> {
    if slot > 2 {
        return Err("펫 슬롯이 올바르지 않습니다.".into());
    }
    let snapshot = store
        .lock()
        .map_err(|_| "작업을 읽을 수 없습니다.")?
        .snapshot();
    if !pet_has_content(&snapshot, slot) {
        return Err("먼저 작업을 연결해주세요.".into());
    }
    change_slot_visibility(&desktop, slot, true)?;
    apply_pet_visibility(&app, &snapshot);
    if overlays_suppressed(&app) { return Ok(()); }
    if let Some(window) = app.get_webview_window(&format!("pet-{slot}")) {
        window.show().map_err(|e| e.to_string())?;
        window.set_focus().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// `expanded`: the pet card is open. `notice`: only the small Codex notice bubble above the pet
/// is open (a slightly taller window; never focused, never moved to the screen centre).
pub(crate) fn set_pet_expanded(window: tauri::WebviewWindow, expanded: bool, notice: bool) -> Result<(), String> {
    if !["pet-0", "pet-1", "pet-2"].contains(&window.label()) {
        return Err("펫 창에서만 사용할 수 있습니다.".into());
    }
    // A pet tucked into a screen edge keeps its handle size until it is restored.
    if super::pet_dock::docked_edge(window.app_handle(), window.label()).is_some() {
        return Ok(());
    }
    if expanded {
        let slot = window
            .label()
            .strip_prefix("pet-")
            .and_then(|s| s.parse::<usize>().ok());
        let _ = window.app_handle().emit(
            "autopets://collapse-pets",
            serde_json::json!({"exceptSlot":slot}),
        );
    }
    let prior = window.outer_position().map_err(|e| e.to_string())?;
    let old_size = window.outer_size().map_err(|e| e.to_string())?;
    let current_monitor = window.current_monitor().ok().flatten();
    let (width, height) = if let Some(monitor) = current_monitor.as_ref() {
        let area = monitor.work_area();
        fit_pet_layout(
            expanded,
            notice,
            window.scale_factor().unwrap_or(monitor.scale_factor()),
            area.size.width,
            area.size.height,
        )
    } else {
        pet_layout(expanded, notice)
    };
    // On Windows, resize and move in one step: separately the window first grows downward and
    // then jumps up a frame later, so the pet flickers. The bottom-right corner (the pet) stays put.
    #[cfg(windows)]
    {
        let scale = window.scale_factor().unwrap_or(1.0);
        let (target_width, target_height) = ((width * scale).round() as u32, (height * scale).round() as u32);
        let anchored = Position {
            x: prior.x + old_size.width as i32 - target_width as i32,
            y: prior.y + old_size.height as i32 - target_height as i32,
            edge: None,
        };
        let position = match current_monitor.as_ref() {
            Some(monitor) => {
                let area = monitor.work_area();
                clamp_to_work_area(anchored, target_width as i32, target_height as i32,
                    area.position.x, area.position.y, area.size.width, area.size.height)
            }
            None => clamp_position(&window, anchored),
        };
        if set_bounds_at_once(&window, position.x, position.y, target_width, target_height).is_ok() {
            return Ok(());
        }
    }
    window
        .set_size(tauri::LogicalSize::new(width, height))
        .map_err(|e| e.to_string())?;
    let new_size = window.outer_size().map_err(|e| e.to_string())?;
    let anchored = Position {
        x: prior.x + old_size.width as i32 - new_size.width as i32,
        y: prior.y + old_size.height as i32 - new_size.height as i32,
        edge: None,
    };
    // Keep the pet on its original monitor: expansion near the left edge can
    // place the proposed top-left point inside an adjacent monitor.
    let position = if let Some(monitor) = current_monitor.as_ref() {
        let area = monitor.work_area();
        clamp_to_work_area(
            anchored,
            new_size.width as i32,
            new_size.height as i32,
            area.position.x,
            area.position.y,
            area.size.width,
            area.size.height,
        )
    } else {
        clamp_position(&window, anchored)
    };
    window
        .set_position(PhysicalPosition::new(position.x, position.y))
        .map_err(|e| e.to_string())
}

pub(crate) fn quit_app(app: tauri::AppHandle) {
    if let Some(store) = app.try_state::<SharedStore>() {
        let _ = update(&app, &store, |s| s.shutdown());
    }
    // Give pending long polls a chance to receive the normal-flow handoff.
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_millis(700)).await;
        app.exit(0);
    });
}

pub(crate) fn clamp_position(window: &tauri::WebviewWindow, position: Position) -> Position {
    let Ok(monitors) = window.available_monitors() else {
        return position;
    };
    let size = window.outer_size().ok();
    let width = size.map(|s| s.width as i32).unwrap_or(180);
    let height = size.map(|s| s.height as i32).unwrap_or(230);
    let current = window.current_monitor().ok().flatten();
    let monitor = monitors
        .iter()
        .find(|m| {
            let p = m.position();
            let s = m.size();
            position.x >= p.x
                && position.x < p.x + s.width as i32
                && position.y >= p.y
                && position.y < p.y + s.height as i32
        })
        .or(current.as_ref())
        .or_else(|| monitors.first());
    if let Some(m) = monitor {
        let area = m.work_area();
        clamp_to_work_area(
            position,
            width,
            height,
            area.position.x,
            area.position.y,
            area.size.width,
            area.size.height,
        )
    } else {
        position
    }
}

/// Moves and resizes a pet window in a single Win32 call (no frame in between).
#[cfg(windows)]
fn set_bounds_at_once(window: &tauri::WebviewWindow, x: i32, y: i32, width: u32, height: u32) -> Result<(), String> {
    use std::ffi::c_void;
    #[link(name = "user32")]
    extern "system" {
        fn SetWindowPos(hwnd: *mut c_void, after: *mut c_void, x: i32, y: i32, cx: i32, cy: i32, flags: u32) -> i32;
    }
    const SWP_NOZORDER: u32 = 0x0004;
    const SWP_NOACTIVATE: u32 = 0x0010;
    let hwnd = window.hwnd().map_err(|e| e.to_string())?;
    // SAFETY: the handle belongs to this live Tauri window; no pointers are retained.
    let done = unsafe {
        SetWindowPos(hwnd.0 as *mut c_void, std::ptr::null_mut(), x, y, width as i32, height as i32, SWP_NOZORDER | SWP_NOACTIVATE)
    };
    if done == 0 { Err("펫 창 크기를 바꾸지 못했어요.".into()) } else { Ok(()) }
}

/// Logical size of a pet window: the card, the notice bubble, or the pet alone.
pub(crate) fn pet_layout(expanded: bool, notice: bool) -> (f64, f64) {
    if expanded {
        (328.0, 620.0)
    } else if notice {
        (PET_NOTICE_W, PET_NOTICE_H)
    } else {
        (180.0, 230.0)
    }
}
pub(crate) const PET_NOTICE_W: f64 = 252.0;
pub(crate) const PET_NOTICE_H: f64 = 404.0;

#[cfg(test)]
pub(crate) fn fit_pet_size(
    expanded: bool,
    scale: f64,
    work_width: u32,
    work_height: u32,
) -> (f64, f64) {
    fit_pet_layout(expanded, false, scale, work_width, work_height)
}

pub(crate) fn fit_pet_layout(
    expanded: bool,
    notice: bool,
    scale: f64,
    work_width: u32,
    work_height: u32,
) -> (f64, f64) {
    let scale = if scale.is_finite() && scale > 0.0 {
        scale
    } else {
        1.0
    };
    let (desired_width, desired_height) = pet_layout(expanded, notice);
    (
        desired_width.min((f64::from(work_width) / scale).floor().max(1.0)),
        desired_height.min((f64::from(work_height) / scale).floor().max(1.0)),
    )
}

pub(crate) fn clamp_to_work_area(
    position: Position,
    width: i32,
    height: i32,
    left: i32,
    top: i32,
    work_width: u32,
    work_height: u32,
) -> Position {
    Position {
        x: position
            .x
            .clamp(left, (left + work_width as i32 - width).max(left)),
        y: position
            .y
            .clamp(top, (top + work_height as i32 - height).max(top)),
        edge: None,
    }
}

#[cfg(test)]
#[path = "tests.rs"]
mod visibility_tests;
