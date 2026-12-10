use yijing::{Hexagram, Locale};

#[tauri::command]
fn read_hexagram(locale: Locale, pattern: &str) -> Result<Hexagram<'static>, &'static str> {
    yijing::read(locale, pattern)
}

#[tauri::command]
fn draw_hexagram(locale: Locale, current: Option<&str>) -> Result<Hexagram<'static>, &'static str> {
    yijing::draw(locale, current)
}

#[tauri::command]
fn flip_line(
    locale: Locale,
    pattern: &str,
    position: usize,
) -> Result<Hexagram<'static>, &'static str> {
    yijing::flip(locale, pattern, position)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            read_hexagram,
            draw_hexagram,
            flip_line
        ])
        .run(tauri::generate_context!())
        .expect("failed to run the application");
}
