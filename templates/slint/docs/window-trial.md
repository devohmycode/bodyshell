# Window trial: what Slint's window allows

Can a Slint app draw its own title bar (a window without the system frame that still moves, resizes and maximizes)
and put a window material (Mica, blur) behind its content? Tried on 2026-12-04 on Windows 11 Pro (build 26300), Rust
1.100.1, Slint 1.19.1 (the stable release on crates.io that day) with its winit 0.30.13 backend and the FemtoVG
renderer (OpenGL), Slint's defaults. Linux was not run: its column comes from Slint's and winit's documentation.

Each point is sorted into one of three answers:

- **possible**: Slint's stable API does it;
- **possible with native code**: it takes the winit window, which Slint hands out behind its `unstable-winit-030`
  feature (an API that may change in any minor release of Slint, so the version is pinned), or Win32 calls;
- **impossible**: neither Slint nor winit can do it.

## Windows 11

| Point | Answer | How | What the trial showed |
| --- | --- | --- | --- |
| Window without the system frame | possible | `no-frame: true` on the `Window` | winit reports the window undecorated; the top rows of pixels are the app's own bar (`#3366CC` read 10 px under the top edge). Windows keeps `WS_CAPTION` and `WS_THICKFRAME` (style `0x16CF0000`), so snapping and the resize border stay |
| Moving the window by its own title bar | possible | `WindowMoveArea` around the free part of the bar | It calls winit's `drag_window`, which hands the drag to Windows' own move loop, so snapping to the screen's edges works (read in `i-slint-core` and winit's sources). The drag itself was not driven by hand: the trial moved the window with `set_position` (+60, +40 px, measured with `GetWindowRect`) |
| Resizing from the edges | possible (winit backend only, as Slint's docs say) | `resize-border-width` on the `Window` | The window stays resizable (winit `is_resizable` true, `WS_THICKFRAME` set); Slint starts winit's `drag_resize_window` when the pointer is pressed within the border. `set_size` (+100, +50 px) measured; a resize by hand was not driven |
| Minimize, maximize, restore and close buttons | possible | The `Window`'s `minimized` and `maximized` properties and its `close()` function, from buttons the app draws | `IsIconic` and `IsZoomed` true after each, false after undoing it; in the template, a close request from outside (`CloseMainWindow`) ends the app. A double click on the bar maximizes (a `TouchArea` inside `WindowMoveArea`) |
| Shadow and rounded corners of the frameless window | possible with native code | winit's `with_undecorated_shadow(true)` (Windows extension) | Without it the corners are square (the corner pixel is the bar's colour) and there is no shadow (the pixel 3 px under the bottom edge is the background, `#191919`); with it the corner shows what is behind (`#1D1D1D`) and the pixel under the edge darkens to `#0F0F0F`. winit warns that its way of keeping the shadow can leave a 1 px dark line at the top |
| Snap layouts on hovering the maximize button | possible with native code, not tried | Answer `WM_NCHITTEST` with `HTMAXBUTTON` over the drawn button, by subclassing the window procedure; the button's clicks then arrive as non-client messages to handle in the same place | Slint and winit offer nothing for it; not tried |
| Mica, Mica Alt or Acrylic behind the content | possible with native code (Windows 11 22H2, build 22621, and later) | winit's `with_system_backdrop` when the window is created, `set_system_backdrop` to change it; a translucent `Window` background. Slint creates every window transparent on Windows and clears the window's bitmap, so the material shows through | `DWMWA_SYSTEMBACKDROP_TYPE` reads 2 (Mica), 4 (Mica Alt), and 3 after switching to Acrylic while running. A transparent pixel of the content reads `#231F21` with Mica (tinted by the wallpaper), `#140700` with Mica Alt, `#545454` with Acrylic and `#191919` with none. The look was not judged by eye |
| Light or dark tint of the material and the frame | possible with native code | winit's `set_theme` (`DWMWA_USE_IMMERSIVE_DARK_MODE`) | In the template, started with `theme = "dark"`, the attribute reads 1 |
| The app's icon on the window and in the taskbar | possible with native code | winit's `Icon::from_resource(1)` on the icon of the `.rc` file | In the template, `WM_GETICON` returns an icon |

## Linux (documentation only)

| Point | Answer | Source |
| --- | --- | --- |
| Window without the system frame | possible | `no-frame`; on Wayland it also drops winit's client-side decorations |
| Moving by the app's title bar | possible | `WindowMoveArea`'s documentation: winit on X11 and Wayland |
| Resizing from the edges | possible | `resize-border-width`: winit only |
| Minimize, maximize, close buttons | possible | `minimized`, `maximized`, `close()` |
| A system shadow for the frameless window | impossible | Neither Slint nor winit asks for one: the compositor decides (the app could draw its own inside a transparent margin) |
| Blur behind the window | possible with native code, on KDE Plasma under Wayland only | winit's `set_blur` (KWin's blur protocol); winit says it is unsupported on X11, and transparency needs a compositor |
| Mica, Acrylic | impossible | Materials of Windows 11 only |

## What the template does with it

The title bar is the app's own (`ui/shell/title-bar.slint`): `no-frame`, `WindowMoveArea`, `resize-border-width` and
the window's `minimized`, `maximized` and `close()`, all stable. The shadow and corners, the material, the frame's
tint and the icon go through winit (`src/platform.rs`), which is why `Cargo.toml` pins Slint to one version. Without
the winit calls (a later Slint that drops the feature, or another backend) the window still works: square, without
shadow, and solid, as on a system without materials.

## Running the trial again

The trial program is `docs/window-trial/` (left out of generated projects). From that folder, on Windows 11:

```bash
TRIAL_BACKDROP=mica cargo run      # also: tabbed (Mica Alt), acrylic, none
```

It opens a window on top of the others for about five seconds, prints one line per probe and quits. The pixel probes
read single pixels of the screen inside or just beside its own window.
