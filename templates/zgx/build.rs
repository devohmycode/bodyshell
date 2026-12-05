//! On Windows, the app's icon in the exe: without one the taskbar shows the
//! system's blank one, and zgx has none to give the window.

fn main() {
    println!("cargo:rerun-if-changed=assets/bodyshell.rc");
    println!("cargo:rerun-if-changed=assets/bodyshell.ico");
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        embed_resource::compile_for("assets/bodyshell.rc", &["bodyshell"], embed_resource::NONE)
            .manifest_required()
            .expect("Windows app icon resource compilation failed");
    }
}
