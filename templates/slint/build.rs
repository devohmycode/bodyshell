//! Compiles the interface (`ui/*.slint`, through `slint-project.json`) with the French catalogue bundled in, and on
//! Windows puts the app's icon and its name (`bodyshell.rc`) in the executable.

fn main() {
    // The edition (1.19) and the entry file come from slint-project.json, which the Slint editor tools read too.
    let config = slint_build::CompilerConfiguration::new()
        // the same look on every system (Slint would pick Qt's where Qt is installed)
        .with_style("fluent".into())
        // locales/<language>/LC_MESSAGES/<package name>.po, compiled into the executable
        .with_bundled_translations("locales")
        // one French text per English text, whatever component shows it
        .with_default_translation_context(slint_build::DefaultTranslationContext::None)
        // element names in debug builds, which the tests that drive the interface need (src/app.rs)
        .with_debug_info(std::env::var("PROFILE").as_deref() != Ok("release"));
    slint_build::compile_with_config("slint-project.json", config).expect("the .slint files compile");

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
        let text = std::fs::read_to_string(dir.join("bodyshell.rc"))
            .expect("read bodyshell.rc")
            .replace("0,1,0,0", &commas)
            .replace("\"0.1.0\"", &format!("\"{version}\""))
            .replace("\"assets/", &format!("\"{}/assets/", dir.display().to_string().replace('\\', "/")));
        let copy = out.join("bodyshell.rc");
        std::fs::write(&copy, text).expect("write bodyshell.rc");
        embed_resource::compile(&copy, embed_resource::NONE).manifest_optional().expect("embed resources");
    }
}
