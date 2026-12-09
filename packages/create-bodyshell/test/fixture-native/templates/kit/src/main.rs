// Kit App: a window with the controls.
mod controls;
// @bodyshell:if gallery
mod gallery;
// @bodyshell:end
mod theme;

fn main() {
    println!("Kit App {}", theme::ACCENT);
    println!("{}", "Quit");
}
