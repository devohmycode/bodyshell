//! Added by Bodyshell: the part of the window a backdrop blur is worked out on (see `THIRD_PARTY_NOTICES.md`).

use gpui::{Bounds, ScaledPixels};
use windows::Win32::Foundation::RECT;

/// Larger than any target: nothing is cut.
pub(crate) const EVERYWHERE: RECT = RECT { left: 0, top: 0, right: 1 << 15, bottom: 1 << 15 };

/// The pixels to work out in the blur's targets, `scale` times smaller than the window, for a blur that shows in `seen`
/// and reads as far as `reach` pixels around.
pub(crate) fn of(seen: Bounds<ScaledPixels>, reach: f32, scale: [f32; 2]) -> RECT {
    let low = |start: f32, scale: f32| ((start - reach) * scale).floor().max(0.0) as i32;
    let high = |start: f32, length: f32, scale: f32| ((start + length + reach) * scale).ceil().max(0.0) as i32;
    RECT {
        left: low(seen.origin.x.0, scale[0]),
        top: low(seen.origin.y.0, scale[1]),
        right: high(seen.origin.x.0, seen.size.width.0, scale[0]),
        bottom: high(seen.origin.y.0, seen.size.height.0, scale[1]),
    }
}
