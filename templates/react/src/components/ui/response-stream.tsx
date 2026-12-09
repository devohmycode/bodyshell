// An answer as it arrives: the text so far, in paragraphs, with the newest
// words fading in and a caret at the end while it streams. A screen reader
// hears it once, when it is complete. After the Streaming Response of beUI
// (MIT), in CSS.
import { cn } from "cn";
import { useState } from "react";

type ResponseStatus = "streaming" | "complete" | "error";

function ResponseStream({
  text,
  status = "complete",
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** The answer so far; paragraphs are parted by an empty line. */
  readonly text: string;
  readonly status?: ResponseStatus;
}) {
  // Where the text stood before it last grew: what follows is new, and fades
  // in. Kept in state and moved while rendering, as the text is a property.
  const [marks, setMarks] = useState({ length: text.length, from: text.length });
  if (marks.length !== text.length) {
    setMarks({ length: text.length, from: Math.min(marks.length, text.length) });
  }
  const from = status === "streaming" ? Math.min(marks.from, text.length) : text.length;

  let seen = 0;
  const paragraphs = text.split(/\n{2,}/).map((paragraph, index, all) => {
    const start = text.indexOf(paragraph, seen);
    seen = start + paragraph.length;
    return { paragraph, start, last: index === all.length - 1 };
  });

  return (
    <div
      data-slot="response-stream"
      data-status={status}
      aria-busy={status === "streaming"}
      aria-live="polite"
      className={cn(
        "grid grid-cols-[minmax(0,1fr)] gap-3 text-sm leading-6 wrap-anywhere whitespace-pre-wrap",
        className,
      )}
      {...props}
    >
      {paragraphs.map(({ paragraph, start, last }) => {
        const cut = Math.min(Math.max(from - start, 0), paragraph.length);
        return (
          <p key={start}>
            {paragraph.slice(0, cut)}
            {cut < paragraph.length && (
              <span key={from} className="duration-300 animate-in fade-in">
                {paragraph.slice(cut)}
              </span>
            )}
            {last && status === "streaming" && (
              <span
                aria-hidden
                className="ml-0.5 inline-block h-[1.05em] w-0.5 translate-y-[0.18em] animate-caret-blink rounded-full bg-current"
              />
            )}
          </p>
        );
      })}
    </div>
  );
}

export { ResponseStream, type ResponseStatus };
