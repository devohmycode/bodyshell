//! Pictures of pages: the PNG the web view takes of the preview (Windows), turned into an image GPUI draws (the
//! frozen page under a menu) and into the gallery's tile (`thumb.png` in the artifact's folder).

use std::sync::Arc;

use gpui_kit::RenderImage;
use image::{DynamicImage, ImageFormat};

/// The tile's file, in the artifact's folder.
pub const THUMB: &str = "thumb.png";
/// The tile's width, in pixels; its height is half of it (the top of the page).
pub const THUMB_WIDTH: u32 = 560;

/// A PNG as GPUI draws it (BGRA pixels), or `None` when it does not read.
pub fn render_image(png: &[u8]) -> Option<Arc<RenderImage>> {
    let mut rgba = image::load_from_memory_with_format(png, ImageFormat::Png).ok()?.into_rgba8();
    for pixel in rgba.as_chunks_mut::<4>().0 {
        pixel.swap(0, 2);
    }
    Some(Arc::new(RenderImage::new(vec![image::Frame::new(rgba)])))
}

/// The tile of a page from its picture: its top, twice as wide as high, [`THUMB_WIDTH`] wide at most, as a PNG.
pub fn thumbnail(png: &[u8]) -> Option<Vec<u8>> {
    let page = image::load_from_memory_with_format(png, ImageFormat::Png).ok()?;
    let top = crop_top(&page);
    let tile = if top.width() > THUMB_WIDTH { top.resize(THUMB_WIDTH, THUMB_WIDTH / 2, image::imageops::FilterType::Triangle) } else { top };
    let mut out = std::io::Cursor::new(Vec::new());
    DynamicImage::ImageRgba8(tile.into_rgba8()).write_to(&mut out, ImageFormat::Png).ok()?;
    Some(out.into_inner())
}

/// The top of a picture, twice as wide as high (or all of it, when it is wider than that).
fn crop_top(page: &DynamicImage) -> DynamicImage {
    let (w, h) = (page.width(), page.height());
    if h * 2 <= w {
        let width = (h * 2).max(1);
        return page.crop_imm((w - width) / 2, 0, width, h);
    }
    page.crop_imm(0, 0, w, (w / 2).max(1))
}

#[cfg(test)]
mod tests {
    use super::{THUMB_WIDTH, render_image, thumbnail};
    use image::{DynamicImage, ImageFormat, Rgba, RgbaImage};

    fn png(w: u32, h: u32) -> Vec<u8> {
        let img = RgbaImage::from_fn(w, h, |x, y| if y < h / 2 { Rgba([255, 0, 0, 255]) } else { Rgba([0, (x % 255) as u8, 255, 255]) });
        let mut out = std::io::Cursor::new(Vec::new());
        DynamicImage::ImageRgba8(img).write_to(&mut out, ImageFormat::Png).unwrap();
        out.into_inner()
    }

    #[test]
    fn makes_the_tile_from_the_top_of_the_page() {
        let tile = image::load_from_memory(&thumbnail(&png(1200, 900)).unwrap()).unwrap();
        assert_eq!((tile.width(), tile.height()), (THUMB_WIDTH, THUMB_WIDTH / 2));
        let small = image::load_from_memory(&thumbnail(&png(400, 900)).unwrap()).unwrap();
        assert_eq!((small.width(), small.height()), (400, 200));
        let wide = image::load_from_memory(&thumbnail(&png(1000, 100)).unwrap()).unwrap();
        assert_eq!((wide.width(), wide.height()), (200, 100));
        assert!(thumbnail(b"not a png").is_none());
    }

    #[test]
    fn reads_a_picture_for_gpui() {
        let image = render_image(&png(4, 2)).unwrap();
        // red, as BGRA
        assert_eq!(&image.as_bytes(0).unwrap()[..4], &[0, 0, 255, 255]);
        assert!(render_image(b"").is_none());
    }
}
