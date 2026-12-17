export const examples = ["full", "reduced", "off"] as const;

// Commit the result before playing. Read the current frame to reverse an
// interrupted transition without jumping to the previous destination.
export function previewMotion(group: HTMLElement, shown: boolean) {
  const preference = document.documentElement.dataset["motion"];
  const end = { opacity: shown ? "1" : "0" };
  const tracks = group.querySelectorAll<HTMLElement>("[data-preview]");
  const starts = Array.from(tracks, (track) => {
    const { opacity, transform } = getComputedStyle(track);
    return { opacity, transform: opacity === "0" ? "scaleX(0)" : transform };
  });
  tracks.forEach((track, i) => {
    const mode = track.dataset["preview"];
    for (const effect of track.getAnimations()) effect.cancel();
    Object.assign(track.style, end);
    const start = starts[i];
    if (!start || preference !== "full" || mode === "off") return;
    const fade = mode === "reduced";
    track.animate(
      [
        fade ? { opacity: start.opacity } : start,
        fade ? end : { ...end, transform: shown ? "scaleX(1)" : "scaleX(0)" },
      ],
      {
        id: "ui-motion",
        duration: fade ? 100 : shown ? 200 : 150,
        easing: fade ? "ease-out" : shown ? "cubic-bezier(.16,1,.3,1)" : "ease-in",
      },
    );
  });
}
