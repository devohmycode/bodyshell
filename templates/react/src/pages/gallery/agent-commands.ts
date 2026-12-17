import { createCommandCatalog } from "../../components/ui/lib/commands.ts";

type Labels = { title: string; call: string; request: string; compare: string };

// Inspect only the mounted gallery. The palette never owns or replays agent decisions.
export function agentCommands(labels: Labels) {
  const request = document.querySelector<HTMLElement>('[data-agent-request="pending"]');
  const compare = document.querySelector<HTMLButtonElement>('[data-slot="reply-session"] button[aria-pressed]');
  const sources = document.querySelectorAll<HTMLButtonElement>('[data-slot="answer-context"] button[aria-expanded]');
  const calls = document.querySelector<HTMLElement>("[data-agent-calls]");
  const common = { scope: "agent", group: labels.title, surfaces: ["palette"] } as const;
  function reveal(target: HTMLElement) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "center", behavior: "instant" });
  }

  return createCommandCatalog<never>([
    ...(calls
      ? [
          {
            ...common,
            id: "agent:call",
            label: labels.call,
            available: () => calls.isConnected,
            run() {
              const group = calls.querySelector<HTMLButtonElement>("[data-slot=tool-call-group] > button");
              if (group?.getAttribute("aria-expanded") === "false") group.click();
              requestAnimationFrame(() => {
                const trigger = calls.querySelector<HTMLButtonElement>("[data-slot=tool-call] > button");
                if (!trigger) return;
                if (trigger.getAttribute("aria-expanded") === "false") trigger.click();
                reveal(trigger);
              });
            },
          },
        ]
      : []),
    ...(request
      ? [
          {
            ...common,
            id: "agent:request",
            label: labels.request,
            available: () => request.isConnected && request.dataset["agentRequest"] === "pending",
            run: () => reveal(request),
          },
        ]
      : []),
    ...(compare
      ? [
          {
            ...common,
            id: "agent:compare",
            label: labels.compare,
            available: () => compare.isConnected,
            run() {
              if (compare.getAttribute("aria-pressed") === "false") compare.click();
              reveal(compare);
            },
          },
        ]
      : []),
    ...Array.from(sources, (source, index) => ({
      ...common,
      id: "agent:source:" + index,
      label: source.getAttribute("aria-label")!,
      available: () => source.isConnected,
      run() {
        if (source.getAttribute("aria-expanded") === "false") source.click();
        reveal(source);
      },
    })),
  ]);
}

// The toolkit returns focus to the opener on dismissal. Move it only once the portal is gone.
export function afterPalette(run: () => void) {
  const panel = document.querySelector("[data-slot=command-palette]");
  if (!panel) {
    run();
    return () => {};
  }
  let frame = 0;
  const observer = new MutationObserver(() => {
    if (panel.isConnected) return;
    observer.disconnect();
    frame = requestAnimationFrame(run);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
