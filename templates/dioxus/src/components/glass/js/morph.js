// The Dropdown Menu and the Popover: a glass button whose glass grows over it into the surface, and folds back
// (`MorphPopup`, popup.js). The menu comes down from above (its press throws the button down), the popover up
// from below. Values from the liquid-glass kit (glass-popup.tsx, its MORPH).

/** Mounts a morphing popup on `root` (`data-glass-<name>` marks its elements, see popupElements). */
function morph(stage, root, way, radius) {
  const part = new MorphPopup(stage, popupElements(root), way, radius);
  const remove = stage.add(part);
  return {
    dispose() {
      remove();
      part.dispose();
    },
  };
}

// A dropdown menu (`[data-slot=glass-dropdown-menu]`): its items' clicks are Rust's.
define("dropdown", (stage, root) => morph(stage, root, 1, 24));

// A popover (`[data-slot=glass-popover]`): its buttons marked `data-glass-close` close it.
define("popover", (stage, root) => morph(stage, root, -1, 26));
