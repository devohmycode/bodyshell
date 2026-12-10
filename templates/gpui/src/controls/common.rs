//! What several controls share: the focus ring, and the place of a setting's control after its words.

use gpui_kit::component::h_flex;
use gpui_kit::*;

use crate::theme::Palette;

/// The colour a control's border takes while the keyboard's focus is on it (Tab reaches it; a click does not show it).
pub fn focus_ring(p: &Palette) -> Hsla {
    p.text
}

/// The narrowest a setting's words (its title and the line under it) are drawn, logical px. Below it the control goes
/// to a line of its own under the words ([`beside`]), as a form does on a narrow page.
pub const WORDS_MIN: f32 = 120.0;

/// A setting's control, placed after its words: it keeps its own width, stays at the right end, and wraps to a line of
/// its own when the row is too narrow for both. It is never wider than the row.
pub fn beside(control: AnyElement) -> Div {
    h_flex().flex_shrink_0().max_w_full().ml_auto().child(control)
}
