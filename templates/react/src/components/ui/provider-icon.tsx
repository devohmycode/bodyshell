// The mark of a model provider or of a coding tool: OpenAI, Claude, Gemini,
// Cursor… beside a model's name, a usage bar or a menu entry. A provider
// the list does not know gets its initial in a small tile. After the Model
// logos of assistant-ui (MIT), with the marks of Lobe Icons (MIT).
import { cn } from "cn";

import { findProvider } from "./lib/providers.ts";

function ProviderIcon({
  provider,
  size = 16,
  colored = false,
  label,
  className,
}: {
  /** The provider's id in `lib/providers.ts`: "openai", "claudecode", "cursor"… */
  readonly provider: string;
  /** Side of the icon, in pixels. */
  readonly size?: number;
  /** Draws the mark in the provider's colour instead of the text's. */
  readonly colored?: boolean;
  /** Says the provider's name; without it, the icon is for the eye only. */
  readonly label?: string;
  readonly className?: string;
}) {
  const known = findProvider(provider);
  const naming = label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label };
  if (known === undefined) {
    return (
      <span
        data-slot="provider-icon"
        data-provider="unknown"
        {...naming}
        style={{ width: size, height: size, fontSize: size * 0.6 }}
        className={cn(
          "inline-flex shrink-0 items-center justify-center rounded-[28%] bg-muted leading-none font-semibold text-muted-foreground uppercase select-none",
          className,
        )}
      >
        {provider.trim().charAt(0)}
      </span>
    );
  }
  return (
    <svg
      data-slot="provider-icon"
      data-provider={provider}
      {...naming}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      fillRule="evenodd"
      style={colored && known.color !== null ? { color: known.color } : undefined}
      className={cn("shrink-0", className)}
    >
      {known.paths.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  );
}

export { ProviderIcon };
