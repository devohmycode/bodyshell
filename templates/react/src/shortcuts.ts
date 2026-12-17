import { createShortcutRouter } from "./components/ui/lib/commands.ts";

// The layout listens once. Pages register their bindings only while mounted.
export const shortcuts = createShortcutRouter();
