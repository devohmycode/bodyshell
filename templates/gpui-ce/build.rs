//! Windows: puts the app's icon, its name (`bodyshell.rc`), its version and its publisher (`Cargo.toml`) in the
//! executable, and has it load Windows' libraries from Windows' own folder. Nothing to do on other systems.

fn main() {
    println!("cargo:rerun-if-changed=Cargo.toml");
    println!("cargo:rerun-if-changed=bodyshell.rc");
    println!("cargo:rerun-if-changed=assets/bodyshell.ico");
    #[cfg(windows)]
    {
        use std::path::PathBuf;
        // The .rc says 0.1.0 as a placeholder: the version resource (Task Manager, Properties > Details) gets the
        // crate's real version, written into a copy in OUT_DIR.
        let out = PathBuf::from(std::env::var("OUT_DIR").unwrap());
        let dir = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").unwrap());
        let version = std::env::var("CARGO_PKG_VERSION").unwrap();
        let parts: Vec<u32> = version.split(['.', '-', '+']).take(3).map(|p| p.parse().unwrap_or(0)).collect();
        let commas = format!("{},{},{},0", parts.first().unwrap_or(&0), parts.get(1).unwrap_or(&0), parts.get(2).unwrap_or(&0));
        // The publisher is the first of the authors, without its e-mail address.
        let authors = std::env::var("CARGO_PKG_AUTHORS").unwrap_or_default();
        let publisher = authors.split([':', '<']).next().unwrap_or_default().trim().replace('"', "\"\"");
        let text = std::fs::read_to_string(dir.join("bodyshell.rc"))
            .expect("read bodyshell.rc")
            .replace("0,1,0,0", &commas)
            .replace("\"0.1.0\"", &format!("\"{version}\""))
            .replace("\"CompanyName\", \"\"", &format!("\"CompanyName\", \"{publisher}\""))
            .replace("\"assets/", &format!("\"{}/assets/", dir.display().to_string().replace('\\', "/")));
        let copy = out.join("bodyshell.rc");
        std::fs::write(&copy, text).expect("write bodyshell.rc");
        // The libraries the app is linked to are looked for in System32 only (LOAD_LIBRARY_SEARCH_SYSTEM32), not
        // beside the executable. See also `platform::restrict_library_search`.
        if std::env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc") {
            println!("cargo:rustc-link-arg-bins=/DEPENDENTLOADFLAG:0x800");
        }
        // (GPUI brings the application manifest itself: DPI awareness, common controls)
        embed_resource::compile(&copy, embed_resource::NONE).manifest_optional().expect("embed resources");
    }
}
