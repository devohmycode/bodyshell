//! The icons of the shell and of the widgets, drawn with lines: they need no font and no picture, and take any colour.
//!
//! Each one is drawn in a 16 × 16 box at the middle of the rectangle it is given, the box on whole pixels so that the
//! lines stay sharp. To add one: a variant of [`Icon`] and its lines in [`paint`].

use eframe::egui::emath::GuiRounding as _;
use eframe::egui::{self, Color32, Pos2, Rect, Shape, Stroke, StrokeKind, vec2};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Icon {
    /// The button that folds the navigation pane.
    Menu,
    Home,
    // @bodyshell:if gallery
    Components,
    // @bodyshell:end
    Appearance,
    About,
    Minimize,
    Maximize,
    /// The maximize button of a window that is maximized.
    Restore,
    Close,
    // @bodyshell:if gallery
    /// A plus: something to add.
    Add,
    /// A magnifying glass: something to look for.
    Search,
    /// A tray: a place with nothing in it yet.
    Inbox,
    // @bodyshell:end
    /// A tick in a circle: what went well.
    Success,
    /// An exclamation mark in a triangle: what needs a look.
    Warning,
    /// A cross in a circle: what went wrong.
    Error,
}

/// Draws an icon at the middle of `rect`.
pub fn paint(painter: &egui::Painter, rect: Rect, icon: Icon, colour: Color32) {
    let stroke = Stroke::new(1.25, colour);
    let origin = (rect.center() - vec2(8.0, 8.0)).round_to_pixels(painter.pixels_per_point());
    let at = |x: f32, y: f32| origin + vec2(x, y);
    let line = |points: &[Pos2]| {
        painter.add(Shape::line(points.to_vec(), stroke));
    };
    let square = |min: Pos2, size: f32, radius: u8| {
        painter.rect_stroke(Rect::from_min_size(min, vec2(size, size)), radius, stroke, StrokeKind::Middle);
    };
    match icon {
        Icon::Menu => {
            for y in [4.5, 8.5, 12.5] {
                line(&[at(2.0, y), at(14.0, y)]);
            }
        }
        Icon::Home => {
            // the roof, then the walls
            line(&[at(1.5, 8.0), at(8.0, 2.0), at(14.5, 8.0)]);
            line(&[at(3.5, 7.0), at(3.5, 13.5), at(12.5, 13.5), at(12.5, 7.0)]);
        }
        // @bodyshell:if gallery
        Icon::Components => {
            for (x, y) in [(2.0, 2.0), (9.0, 2.0), (2.0, 9.0), (9.0, 9.0)] {
                square(at(x, y), 5.0, 1);
            }
        }
        // @bodyshell:end
        Icon::Appearance => {
            // a disc, its left half full
            let centre = at(8.0, 8.0);
            painter.circle_stroke(centre, 6.0, stroke);
            let half = (0..=12).map(|i| {
                let angle = std::f32::consts::FRAC_PI_2 + std::f32::consts::PI * i as f32 / 12.0;
                centre + 6.0 * vec2(angle.cos(), -angle.sin())
            });
            painter.add(Shape::convex_polygon(half.collect(), colour, Stroke::NONE));
        }
        Icon::About => {
            painter.circle_stroke(at(8.0, 8.0), 6.0, stroke);
            line(&[at(8.0, 7.5), at(8.0, 11.5)]);
            painter.circle_filled(at(8.0, 5.0), 0.9, colour);
        }
        Icon::Minimize => line(&[at(3.0, 8.5), at(13.0, 8.5)]),
        Icon::Maximize => square(at(3.5, 3.5), 9.0, 0),
        Icon::Restore => {
            square(at(2.5, 5.5), 8.0, 0);
            line(&[at(5.5, 5.5), at(5.5, 2.5), at(13.5, 2.5), at(13.5, 10.5), at(10.5, 10.5)]);
        }
        Icon::Close => {
            line(&[at(3.5, 3.5), at(12.5, 12.5)]);
            line(&[at(12.5, 3.5), at(3.5, 12.5)]);
        }
        // @bodyshell:if gallery
        Icon::Add => {
            line(&[at(8.0, 2.5), at(8.0, 13.5)]);
            line(&[at(2.5, 8.0), at(13.5, 8.0)]);
        }
        Icon::Search => {
            painter.circle_stroke(at(6.5, 6.5), 4.5, stroke);
            line(&[at(10.0, 10.0), at(14.0, 14.0)]);
        }
        Icon::Inbox => {
            // the tray, then the notch where letters go in
            line(&[
                at(1.5, 9.0),
                at(4.0, 3.0),
                at(12.0, 3.0),
                at(14.5, 9.0),
                at(14.5, 13.5),
                at(1.5, 13.5),
                at(1.5, 9.0),
            ]);
            line(&[at(1.5, 9.0), at(5.5, 9.0), at(6.5, 11.0), at(9.5, 11.0), at(10.5, 9.0), at(14.5, 9.0)]);
        }
        // @bodyshell:end
        Icon::Success => {
            painter.circle_stroke(at(8.0, 8.0), 6.5, stroke);
            line(&[at(5.0, 8.2), at(7.2, 10.4), at(11.2, 5.8)]);
        }
        Icon::Warning => {
            line(&[at(8.0, 1.5), at(15.0, 14.0), at(1.0, 14.0), at(8.0, 1.5)]);
            line(&[at(8.0, 6.0), at(8.0, 9.5)]);
            painter.circle_filled(at(8.0, 11.8), 0.9, colour);
        }
        Icon::Error => {
            painter.circle_stroke(at(8.0, 8.0), 6.5, stroke);
            line(&[at(5.5, 5.5), at(10.5, 10.5)]);
            line(&[at(10.5, 5.5), at(5.5, 10.5)]);
        }
    }
}
