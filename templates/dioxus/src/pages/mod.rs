//! The pages shown in the content area, one component each; `PageBody` (`src/app.rs`) chooses which.

pub mod about;
pub mod appearance;
// @bodyshell:if gallery
pub mod gallery;
// @bodyshell:end
// @bodyshell:if glass && gallery
pub mod glass;
// @bodyshell:end
pub mod home;
