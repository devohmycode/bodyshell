// Copies a text and says so for a moment: `copied` turns true, then false
// again, so that a button swaps its sign and a live region speaks.
import { useCallback, useEffect, useRef, useState } from "react";

/** Where the clipboard of the page is out of reach: a field, selected and copied. */
function copyThroughField(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  let done = false;
  try {
    done = document.execCommand("copy");
  } catch {
    done = false;
  }
  field.remove();
  return done;
}

export function useCopied(resetAfter = 1600): readonly [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = useCallback(
    (text: string) => {
      const say = () => {
        setCopied(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setCopied(false), resetAfter);
      };
      const clipboard = navigator.clipboard as Clipboard | undefined;
      if (clipboard === undefined) {
        if (copyThroughField(text)) say();
        return;
      }
      clipboard.writeText(text).then(say, () => {
        if (copyThroughField(text)) say();
      });
    },
    [resetAfter],
  );

  return [copied, copy];
}
