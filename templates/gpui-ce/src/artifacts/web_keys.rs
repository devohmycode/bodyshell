//! The keyboard between the app and the pages the system's web view shows: an artifact's, a plugin's.
//!
//! What is pressed in a page goes to the view's own window, and GPUI never hears of it. Under Windows, WebView2 shows the
//! app each key that may be a shortcut (with Ctrl or Alt, or a function key) before the page gets it ([`follow`]): a key
//! the app has an action for runs it, as it does elsewhere, and the page does not get it. The keys that write in a text or
//! move in it stay the page's ([`of_the_page`]). The page has no say in this: a plugin's script cannot press the app's
//! shortcuts in the person's place.
//!
//! Under macOS the keys of a page are not followed: the shortcuts work once the keyboard is out of it.

use std::cell::Cell;

use gpui_kit::{App, Entity, Window};

/// Shows the view that a frame drew, or hides it. A page that waits for the keyboard (`keyboard`: it opens, or had it when
/// a shortcut was pressed) gets it as soon as it shows, once what lies over it (`covered`: the palette, a dialog) is closed.
pub fn settle(view: &Entity<gpui_webview::WebView>, drawn: bool, covered: bool, keyboard: &Cell<bool>, window: &Window, cx: &mut App) {
    view.update(cx, |v, _| {
        if drawn && !v.visible() {
            v.show();
        } else if !drawn && v.visible() {
            v.hide();
        }
        // (it would bring the window in front of the one the person has gone to: the page waits for them to come back)
        if drawn && keyboard.get() && window.is_window_active() && v.raw().focus().is_ok() {
            keyboard.set(false);
        }
    });
    if !drawn && !covered {
        keyboard.set(false);
    }
}

#[cfg(windows)]
pub use windows_keys::follow;

#[cfg(windows)]
mod windows_keys {
    use std::cell::Cell;
    use std::rc::Rc;

    use gpui_kit::{AnyWindowHandle, AppContext as _, AsyncApp, Keystroke, Modifiers, WeakEntity};
    use webview2_com::AcceleratorKeyPressedEventHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::{
        COREWEBVIEW2_KEY_EVENT_KIND, COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN, COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN, COREWEBVIEW2_PHYSICAL_KEY_STATUS,
        ICoreWebView2AcceleratorKeyPressedEventArgs,
    };
    use windows::Win32::UI::Input::KeyboardAndMouse::*;

    use crate::app::Shell;
    use crate::custom::keys::{self, Chord};

    /// Bold, italics, underlined: the page's, which may be a text being written.
    const WRITING: [&str; 3] = ["ctrl+b", "ctrl+i", "ctrl+u"];

    /// Follows the keys pressed in the page of `webview`, a view of `window`. `keyboard` is set when one runs a shortcut:
    /// the page had the keyboard then (see [`super::settle`]).
    pub fn follow(webview: &wry::WebView, window: AnyWindowHandle, shell: &WeakEntity<Shell>, keyboard: &Rc<Cell<bool>>, cx: &AsyncApp) {
        use wry::WebViewExtWindows as _;
        let (shell, keyboard, cx) = (shell.clone(), keyboard.clone(), cx.clone());
        let handler = AcceleratorKeyPressedEventHandler::create(Box::new(move |_, event| {
            let Some(event) = event else { return Ok(()) };
            let Some((chord, held)) = read(&event)? else { return Ok(()) };
            if of_the_page(&chord) || crate::custom::current().keys.find(&chord).is_none() {
                return Ok(());
            }
            // SAFETY: the event is the view's own, alive while it is handled
            unsafe { event.SetHandled(true)? };
            if !held {
                // (the view waits for this answer, and the app may be at work: the shortcut runs just after)
                let (shell, keyboard) = (shell.clone(), keyboard.clone());
                cx.spawn(async move |cx| {
                    let _ = cx.update_window(window, |_, window, cx| {
                        shell.update(cx, |shell, cx| {
                            if shell.run_shortcut(&chord, window, cx) {
                                keyboard.set(true);
                            }
                        })
                    });
                })
                .detach();
            }
            Ok(())
        }));
        let mut token = 0;
        // SAFETY: a COM call on the thread that made the view, which keeps the handler for as long as it lives
        if let Err(e) = unsafe { webview.controller().add_AcceleratorKeyPressed(&handler, &mut token) } {
            log::warn!("the app's shortcuts do not work in a web page: {e}");
        }
    }

    /// Whether a key stays the page's: one that a text field of the app would take too, or that sets how a text looks.
    fn of_the_page(chord: &Chord) -> bool {
        keys::used(chord).is_some() || WRITING.contains(&chord.0.as_str())
    }

    /// The key an event tells of, and whether it was down already; none when it is let go, or types a sign (AltGr).
    fn read(event: &ICoreWebView2AcceleratorKeyPressedEventArgs) -> windows_061::core::Result<Option<(Chord, bool)>> {
        let (mut kind, mut code, mut status) = (COREWEBVIEW2_KEY_EVENT_KIND::default(), 0, COREWEBVIEW2_PHYSICAL_KEY_STATUS::default());
        // SAFETY: the event is alive while it is handled, and writes in the three places given
        unsafe {
            event.KeyEventKind(&mut kind)?;
            event.VirtualKey(&mut code)?;
            event.PhysicalKeyStatus(&mut status)?;
        }
        if ![COREWEBVIEW2_KEY_EVENT_KIND_KEY_DOWN, COREWEBVIEW2_KEY_EVENT_KIND_SYSTEM_KEY_DOWN].contains(&kind) {
            return Ok(None);
        }
        // (the view lets its windows share the app's keys, and waits: the held ones are still those of this key)
        let down = |key: VIRTUAL_KEY| unsafe { GetKeyState(i32::from(key.0)) } < 0;
        let modifiers = Modifiers { control: down(VK_CONTROL), alt: down(VK_MENU), shift: down(VK_SHIFT), platform: down(VK_LWIN) || down(VK_RWIN), function: false };
        let key = keystroke(code, status.ScanCode, modifiers).filter(|k| !keys::types_a_sign(k));
        Ok(key.map(|k| (Chord::of_keystroke(&k), status.WasKeyDown.as_bool())))
    }

    /// A key from its Windows code, named as GPUI names it (whose own reading of the codes is not open to the app); one of
    /// the row of digits is its digit, as for the shortcuts elsewhere ([`keys::pressed`]).
    fn keystroke(code: u32, scan: u32, mut modifiers: Modifiers) -> Option<Keystroke> {
        let typed = |held: &[VIRTUAL_KEY]| {
            let mut state = [0u8; 256];
            for key in held {
                state[usize::from(key.0)] = 0x80;
            }
            let mut text = [0u16; 8];
            // (4: what the keyboard remembers, such as an accent waiting for its letter, is left as it is)
            let length = unsafe { ToUnicode(code, scan, Some(&state), &mut text, 4) };
            let text = String::from_utf16(text.get(..length.unsigned_abs() as usize)?).ok()?;
            text.chars().next().is_some_and(|c| !c.is_control()).then_some(text)
        };
        let key = match VIRTUAL_KEY(u16::try_from(code).ok()?) {
            VK_SPACE => "space".into(),
            VK_BACK => "backspace".into(),
            VK_RETURN => "enter".into(),
            VK_TAB => "tab".into(),
            VK_UP => "up".into(),
            VK_DOWN => "down".into(),
            VK_LEFT => "left".into(),
            VK_RIGHT => "right".into(),
            VK_HOME => "home".into(),
            VK_END => "end".into(),
            VK_PRIOR => "pageup".into(),
            VK_NEXT => "pagedown".into(),
            VK_ESCAPE => "escape".into(),
            VK_INSERT => "insert".into(),
            VK_DELETE => "delete".into(),
            VIRTUAL_KEY(n) if (VK_F1.0..=VK_F24.0).contains(&n) => format!("f{}", n - VK_F1.0 + 1),
            VIRTUAL_KEY(n) if (VK_0.0..=VK_9.0).contains(&n) => (n - VK_0.0).to_string(),
            // (a sign typed with Shift is a key by itself: `?`, not `,` with Shift)
            VIRTUAL_KEY(0xBA..=0xC1 | 0xDB..=0xDF | 0xE2) if modifiers.shift => {
                modifiers.shift = false;
                typed(&[VK_SHIFT])?
            }
            _ => char::from_u32(unsafe { MapVirtualKeyW(code, MAPVK_VK_TO_CHAR) } & 0xFFFF).filter(|c| *c != '\0')?.to_ascii_lowercase().to_string(),
        };
        let key_char = if !(modifiers.control && modifiers.alt) {
            None
        } else if modifiers.shift {
            typed(&[VK_CONTROL, VK_MENU, VK_SHIFT])
        } else {
            typed(&[VK_CONTROL, VK_MENU])
        };
        Some(Keystroke { modifiers, key, key_char })
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        fn chord(code: u32, control: bool, alt: bool, shift: bool) -> Option<String> {
            keystroke(code, 0, Modifiers { control, alt, shift, ..Default::default() }).map(|k| Chord::of_keystroke(&k).0)
        }

        #[test]
        fn a_key_of_a_page_is_named_as_the_shortcuts_are() {
            assert_eq!(chord(u32::from(VK_K.0), true, false, false).as_deref(), Some("ctrl+k"));
            assert_eq!(chord(u32::from(VK_T.0), true, true, false).as_deref(), Some("ctrl+alt+t"));
            assert_eq!(chord(u32::from(VK_K.0), true, false, true).as_deref(), Some("ctrl+shift+k"));
            assert_eq!(chord(u32::from(VK_1.0), true, false, false).as_deref(), Some("ctrl+1"), "whatever the keyboard types with it");
            assert_eq!(chord(u32::from(VK_9.0), true, false, true).as_deref(), Some("ctrl+shift+9"));
            assert_eq!(chord(u32::from(VK_F5.0), false, false, false).as_deref(), Some("f5"));
            assert_eq!(chord(u32::from(VK_F24.0), false, false, true).as_deref(), Some("shift+f24"));
            assert_eq!(chord(u32::from(VK_PRIOR.0), true, false, false).as_deref(), Some("ctrl+pageup"));
            assert_eq!(chord(u32::MAX, true, false, false), None);
        }

        #[test]
        fn a_page_keeps_the_keys_that_write() {
            let kept = |key: &str| of_the_page(&Chord(key.into()));
            assert!(["ctrl+c", "ctrl+v", "ctrl+z", "ctrl+s", "ctrl+left", "ctrl+b", "ctrl+i"].into_iter().all(kept));
            assert!(!["ctrl+k", "ctrl+1", "ctrl+9", "f5", "ctrl+alt+t"].into_iter().any(kept));
        }
    }
}
