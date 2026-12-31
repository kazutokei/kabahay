use tauri::{
  Manager, Runtime, Url,
  plugin::{Builder as PluginBuilder, TauriPlugin},
};
use tauri_plugin_opener::OpenerExt;

/// Links that leave KaBahay: phone calls, texts, and other websites.
/// KaBahay's own pages use `tauri.localhost`, or `localhost` during development.
fn leaves_app(url: &Url) -> bool {
  match url.scheme() {
    "tel" | "sms" | "mailto" => true,
    "http" | "https" => !matches!(url.host_str(), Some("tauri.localhost" | "localhost")),
    _ => false,
  }
}

/// A plain `tel:` link does nothing in an Android web view, so Call 911 must be handed to the phone.
fn outside_links<R: Runtime>() -> TauriPlugin<R> {
  PluginBuilder::new("outside-links")
    .on_navigation(|webview, url| {
      if !leaves_app(url) {
        return true;
      }
      let (app, url) = (webview.app_handle().clone(), url.to_string());
      // Opening waits for Android's main thread, which is the one asking us now.
      std::thread::spawn(move || {
        if let Err(error) = app.opener().open_url(url, None::<&str>) {
          eprintln!("could not open link: {error}");
        }
      });
      false
    })
    .build()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .plugin(tauri_plugin_opener::init())
    .plugin(outside_links())
    .run(tauri::generate_context!())
    .expect("error while running KaBahay");
}

#[cfg(test)]
mod tests {
  use super::leaves_app;

  #[test]
  fn calls_and_websites_leave_the_app_but_its_own_pages_stay() {
    let leaves = |url: &str| leaves_app(&url.parse().unwrap());
    assert!(leaves("tel:911"));
    assert!(leaves("sms:911"));
    assert!(leaves("https://www.pagasa.dost.gov.ph/"));
    assert!(leaves("https://tauri.localhost.example.com/"));
    assert!(!leaves("https://tauri.localhost/shelters/"));
    assert!(!leaves("http://tauri.localhost/"));
    assert!(!leaves("about:blank"));
  }
}
