//! An editor's context menu, the design system's (ds/editor_menu) rather
//! than zgx's own: zgx gives an editor its menu only when it has none, and
//! its actions aren't open to scripts, so the host does them here, as zgx's
//! own menu does them (editor_menu.rs), for the editor the menu is about.
//!
//!   editor_menu.at { x, y }  the editor at window point x, y (or, with none
//!                            there, the one with focus), and its selection
//!                            now, are the menu's from now on; `editor_menu`
//!                            (shared) says what it can do, or nil with no
//!                            editor:
//!                            { selected, copyable, editable, clipboard,
//!                              platform, looks_up }
//!   editor_menu.cut / .copy / .paste / .select_all / .look_up
//!                            on that editor, as zgx's menu items do them:
//!                            a paste through the editor's own paste hook
//!                            first (a picture pasted into the composer)
//!
//! The menu takes the focus while it is open, so the editor hides its
//! selection (zgx draws a field's only while it has the focus), and what
//! happens to the editor until an item is chosen isn't the menu's to say.
//! So each item first gives the editor the focus back and puts back the
//! selection the menu opened on (when that text is still there), then
//! acts, as AppKit's menu does on the selection it opened on: the result
//! selected, or the caret placed, in the focused editor.
//!
//! From Zeron's zgx app (apps/zgx/src/editor_menu.rs, MIT), without its tests.

use std::{cell::RefCell, rc::Rc};

use zgx::{
    platform::PlatformService,
    widgets::{EditorHandle, Ui, WeakUi},
};
use zgx_script::{ScriptHost, Value};

type Platform = Rc<RefCell<Option<PlatformService>>>;

/// What the open menu is about: the editor, where it was asked, and its
/// selection then (the range and its text).
#[derive(Clone)]
struct Opened {
    editor: EditorHandle,
    at: (f32, f32),
    range: (usize, usize),
    selected: String,
}

type Current = Rc<RefCell<Option<Opened>>>;

pub fn install(host: &ScriptHost, ui: WeakUi, platform: Platform) {
    let current: Current = Rc::default();
    let said = host.shared("editor_menu", Value::Nil);
    {
        let (ui, platform, current) = (ui.clone(), platform.clone(), current.clone());
        host.action("editor_menu.at", move |at| {
            let Some(ui) = ui.upgrade() else { return };
            let point = |key: &str| at.field(key).and_then(Value::as_f64).unwrap_or(0.) as f32;
            let (x, y) = (point("x"), point("y"));
            let Some(editor) = editor_at(&ui, x, y).or_else(|| ui.focused_editor()) else {
                *current.borrow_mut() = None;
                said.set(Value::Nil);
                return;
            };
            let service = platform.borrow().clone();
            // (A password field's text never leaves it: `copy` gives nothing.)
            let selected = editor.copy();
            let clipboard = service
                .as_ref()
                .and_then(|p| p.0.clipboard_text())
                .is_some_and(|text| !text.is_empty());
            said.set(Value::record([
                ("selected", Value::from(selected.as_str())),
                ("copyable", Value::Bool(!selected.is_empty())),
                ("editable", Value::Bool(!editor.is_read_only())),
                ("clipboard", Value::Bool(clipboard)),
                ("platform", Value::Bool(service.is_some())),
                ("looks_up", Value::Bool(service.as_ref().is_some_and(|p| p.0.looks_up()))),
            ]));
            let range = editor.selection();
            *current.borrow_mut() = Some(Opened { editor, at: (x, y), range, selected });
        });
    }
    // The menu's editor, ready for an item: focused, its selection the one
    // the menu opened on.
    let ready = {
        let (ui, current) = (ui.clone(), current.clone());
        move || -> Option<EditorHandle> {
            let ui = ui.upgrade()?;
            let opened = current.borrow().clone()?;
            ready(&ui, &opened)
        }
    };
    let ready = Rc::new(ready);
    {
        let (platform, ready) = (platform.clone(), ready.clone());
        host.action("editor_menu.cut", move |_| {
            if let (Some(editor), Some(service)) = (ready(), &*platform.borrow())
                && !editor.is_read_only()
                && service.0.set_clipboard_text(editor.copy())
            {
                editor.cut();
            }
        });
    }
    {
        let (platform, ready) = (platform.clone(), ready.clone());
        host.action("editor_menu.copy", move |_| {
            if let (Some(editor), Some(service)) = (ready(), &*platform.borrow()) {
                service.0.set_clipboard_text(editor.copy());
            }
        });
    }
    {
        let (ui, platform, ready) = (ui.clone(), platform.clone(), ready.clone());
        host.action("editor_menu.paste", move |_| {
            let (Some(ui), Some(editor)) = (ui.upgrade(), ready()) else { return };
            let text = platform
                .borrow()
                .as_ref()
                .and_then(|p| p.0.clipboard_text())
                .filter(|text| !text.is_empty());
            ui.paste_into(&editor, text.as_deref());
        });
    }
    {
        let ready = ready.clone();
        host.action("editor_menu.select_all", move |_| {
            if let Some(editor) = ready() {
                editor.select_all();
            }
        });
    }
    // (Over the selected text: the definition hangs from the selection's
    // start, so it needs the selection back first.)
    // (zgx looks up in an editor shown a line at a time too, the composer's,
    // since 6f8ad524.)
    host.action("editor_menu.look_up", move |_| {
        if let (Some(editor), Some(service)) = (ready(), &*platform.borrow()) {
            editor.look_up(service);
        }
    });
}

/// `opened`'s editor, given the focus back with the selection the menu
/// opened on: the same editor, or, rebuilt since (its node gone), the one
/// at the same point, if its text there is the same.
fn ready(ui: &Ui, opened: &Opened) -> Option<EditorHandle> {
    let editor = if ui.scene.borrow().contains(opened.editor.node) {
        opened.editor.clone()
    } else {
        editor_at(ui, opened.at.0, opened.at.1)?
    };
    ui.input.focus(&ui.scene, Some(editor.node));
    let (anchor, focus) = opened.range;
    if editor.selection() != opened.range {
        let was = editor.selection();
        editor.set_selection(anchor, focus);
        // (Its text changed under the menu: what it shows now stands.)
        if editor.copy() != opened.selected {
            editor.set_selection(was.0, was.1);
        }
    }
    Some(editor)
}

/// The editor at window point `x`, `y`: the node there, or the nearest
/// above it that is one.
fn editor_at(ui: &Ui, x: f32, y: f32) -> Option<EditorHandle> {
    let scene = ui.scene.borrow();
    let mut node = scene.hit_test(x, y);
    while let Some(id) = node {
        if let Some(editor) = ui.editor(id) {
            return Some(editor);
        }
        node = scene.parent(id);
    }
    None
}
