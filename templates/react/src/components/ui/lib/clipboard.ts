// Copies a text and says so for a moment: `copied` turns true, then false
// again, so that a button swaps its sign and a live region speaks.
import { CheckIcon, CircleAlertIcon, CopyIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/** Where the clipboard of the page is out of reach: a field, selected and copied. */
function copyThroughField(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  const previous = document.activeElement;
  document.body.append(field);
  field.select();
  let done = false;
  try {
    done = document.execCommand("copy");
  } catch {
    done = false;
  }
  field.remove();
  if (previous instanceof HTMLElement && previous.isConnected) previous.focus({ preventScroll: true });
  return done;
}

/** Draw the check only when it enters. Repeating a copy keeps the same mark and announcement. */
const copyMark =
  "text-success motion-safe:[clip-path:inset(0)] motion-safe:starting:[clip-path:inset(0_100%_0_0)] motion-safe:transition-[clip-path] motion-safe:duration-420 motion-safe:ease-[cubic-bezier(0.65,0,0.35,1)]";

/** Keep the action's accessible name stable. Only the live region reports the outcome. */
export function useCopyFeedback(labels: { readonly copied: string; readonly copyFailed?: string }) {
  const [copied, copy, failed] = useCopyState();
  return {
    copy,
    Icon: copied ? CheckIcon : failed ? CircleAlertIcon : CopyIcon,
    iconClass: copied ? copyMark : failed ? "text-destructive" : undefined,
    notice: copied ? labels.copied : failed ? (labels.copyFailed ?? "") : "",
  };
}

export function useCopied(resetAfter = 1600): readonly [boolean, (text: string) => void] {
  const [copied, copy] = useCopyState(resetAfter);
  return [copied, copy];
}

function useCopyState(resetAfter = 1600): readonly [boolean, (text: string) => void, boolean] {
  const [result, setResult] = useState<"copied" | "failed">();
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef(0);

  useEffect(
    () => () => {
      latest.current++;
      window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = useCallback(
    async (text: string) => {
      const request = ++latest.current;
      let done = true;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // An older request must never overwrite the new text via the fallback.
        if (request !== latest.current) return;
        done = copyThroughField(text);
      }
      if (request !== latest.current) return;
      setResult(done ? "copied" : "failed");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setResult(undefined), resetAfter);
    },
    [resetAfter],
  );

  return [result === "copied", copy, result === "failed"];
}
