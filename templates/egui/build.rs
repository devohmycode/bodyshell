//! Windows: puts the app's icon and its name (`bodyshell.rc`) in the executable, so that Explorer, the taskbar and
//! Task Manager show them. Nothing to do on other systems.

fn main() {
    println!("cargo:rerun-if-changed=bodyshell.rc");
    println!("cargo:rerun-if-changed=assets/bodyshell.ico");
    #[cfg(windows)]
    {
        use std::path::PathBuf;
        // The .rc says 0.1.0 as a placeholder: the version resource (Task Manager, Properties > Details) gets the
        // crate's real version, written into a copy in OUT_DIR, with the icon's path made absolute.
        let out = PathBuf::from(std::env::var("OUT_DIR").unwrap());
        let dir = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
        let version = std::env::var("CARGO_PKG_VERSION").unwrap();
        let parts: Vec<u32> = version.split(['.', '-', '+']).take(3).map(|p| p.parse().unwrap_or(0)).collect();
        let commas =
            format!("{},{},{},0", parts.first().unwrap_or(&0), parts.get(1).unwrap_or(&0), parts.get(2).unwrap_or(&0));
        let text = std::fs::read_to_string(dir.join("bodyshell.rc"))
            .expect("read bodyshell.rc")
            .replace("0,1,0,0", &commas)
            .replace("\"0.1.0\"", &format!("\"{version}\""))
            .replace("\"assets/", &format!("\"{}/assets/", dir.display().to_string().replace('\\', "/")));
        let copy = out.join("bodyshell.rc");
        std::fs::write(&copy, text).expect("write bodyshell.rc");
        // (winit makes the process DPI-aware itself: no application manifest is needed)
        embed_resource::compile(&copy, embed_resource::NONE).manifest_optional().expect("embed resources");
    }
}
