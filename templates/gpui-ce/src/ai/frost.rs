//! Frost on the composer: ice that grows from the corners of the field where a prompt is written, behind its text
//! (the `prompt_frost` setting, off by default; Settings > Appearance).
//!
//! The ice is three pictures, one per corner (`assets/frost`), each in white for the dark themes and in blue-grey
//! for the light ones. A browser drew them from the noise of the web templates' frost (a soft veil of grain, a few
//! bright specks, slanted hairlines); they fade to nothing before their inner edges, so they lie in a corner of any
//! field that is larger than they are.

use std::sync::{Arc, OnceLock};

use gpui_kit::*;

use crate::artifacts::picture;

/// A corner's pictures and their size on the page, in px (the files are twice as large, for sharp screens).
struct Corner {
    dark: &'static [u8],
    light: &'static [u8],
    width: f32,
    height: f32,
}

const TOP_RIGHT: Corner =
    Corner { dark: include_bytes!("../../assets/frost/frost-tr-dark.png"), light: include_bytes!("../../assets/frost/frost-tr-light.png"), width: 230., height: 96. };
const BOTTOM_RIGHT: Corner =
    Corner { dark: include_bytes!("../../assets/frost/frost-br-dark.png"), light: include_bytes!("../../assets/frost/frost-br-light.png"), width: 150., height: 66. };
const BOTTOM_LEFT: Corner =
    Corner { dark: include_bytes!("../../assets/frost/frost-bl-dark.png"), light: include_bytes!("../../assets/frost/frost-bl-light.png"), width: 180., height: 62. };

/// The six pictures as GPUI draws them, read once: each corner's dark one, then its light one.
fn pictures() -> &'static [Option<Arc<RenderImage>>; 6] {
    static PICTURES: OnceLock<[Option<Arc<RenderImage>>; 6]> = OnceLock::new();
    PICTURES.get_or_init(|| [TOP_RIGHT.dark, TOP_RIGHT.light, BOTTOM_RIGHT.dark, BOTTOM_RIGHT.light, BOTTOM_LEFT.dark, BOTTOM_LEFT.light].map(picture::render_image))
}

/// A corner's picture for the theme, at its size, ready to be placed.
fn corner(index: usize, corner: &Corner, dark: bool) -> Option<Img> {
    let image = pictures()[index * 2 + usize::from(!dark)].clone()?;
    Some(img(ImageSource::Render(image)).absolute().w(px(corner.width)).h(px(corner.height)))
}

/// The frost of a field. Put it first among the children of a `relative` field: it fills it, takes no room in its
/// layout and lies behind the children that follow.
pub fn layer(dark: bool) -> Div {
    div()
        .absolute()
        .top(px(0.))
        .left(px(0.))
        .size_full()
        .children(corner(0, &TOP_RIGHT, dark).map(|picture| picture.top(px(0.)).right(px(0.))))
        .children(corner(1, &BOTTOM_RIGHT, dark).map(|picture| picture.bottom(px(0.)).right(px(0.))))
        .children(corner(2, &BOTTOM_LEFT, dark).map(|picture| picture.bottom(px(0.)).left(px(0.))))
}

#[cfg(test)]
mod tests {
    // (named one by one: GPUI's own `test` attribute, which `super::*` would bring, is not the one wanted here)
    use super::{BOTTOM_LEFT, BOTTOM_RIGHT, TOP_RIGHT, pictures};

    #[test]
    fn every_picture_reads_and_is_twice_its_size_on_the_page() {
        for (index, corner) in [&TOP_RIGHT, &BOTTOM_RIGHT, &BOTTOM_LEFT].into_iter().enumerate() {
            for (at, png) in [corner.dark, corner.light].into_iter().enumerate() {
                assert!(pictures()[index * 2 + at].is_some(), "a picture of corner {index} does not read");
                let size = image::load_from_memory(png).unwrap();
                assert_eq!((size.width() as f32, size.height() as f32), (corner.width * 2., corner.height * 2.));
            }
        }
    }
}
