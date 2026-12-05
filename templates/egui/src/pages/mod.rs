//! The pages, one file each. A page is a function `show(ui, look, shell)` that draws its header and its cards in the
//! column the shell gives it (`Shell::content` in `src/app.rs`), with the widgets of `src/widgets.rs` and egui's own.

pub mod about;
pub mod appearance;
// @bodyshell:if gallery
pub mod gallery;
// @bodyshell:end
pub mod home;
