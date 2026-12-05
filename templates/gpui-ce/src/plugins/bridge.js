// The bridge between a plugin's page and Bodyshell, run in the page before its own scripts.
//
// It is the page's only way out of its box: `window.bodyshell.request(method, params)` sends a JSON-RPC 2.0 message to
// the app, which answers only what the person granted the plugin. The messages follow MCP Apps where it has one
// (`ui/initialize`, `ui/message`, `ui/notifications/host-context-changed`); Bodyshell's own start with `bodyshell/`.
(() => {
  "use strict";
  if (window.bodyshell) return;
  const post = (message) => {
    try {
      window.ipc.postMessage(JSON.stringify(message));
    } catch (_) {}
  };
  const pending = new Map();
  let next = 1;
  const commandHandlers = [];
  const contextHandlers = [];
  let toolHandler = null;
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = next++;
      pending.set(id, { resolve, reject });
      post({ jsonrpc: "2.0", id, method, params: params === undefined ? {} : params });
    });
  const notify = (method, params) => post({ jsonrpc: "2.0", method, params: params || {} });
  const asText = (v) => {
    if (typeof v === "string") return v;
    if (v instanceof Error) return v.stack || v.message;
    try {
      return JSON.stringify(v);
    } catch (_) {
      return String(v);
    }
  };

  // the console and the errors reach the plugin's log (and the agent, through plugin_logs and plugin_preview)
  for (const level of ["log", "info", "warn", "error", "debug"]) {
    const original = console[level].bind(console);
    console[level] = (...args) => {
      notify("bodyshell/log", { level, text: args.map(asText).join(" ").slice(0, 2000) });
      original(...args);
    };
  }
  addEventListener("error", (e) => {
    const where = e.lineno ? " (" + String(e.filename || "").split("/").pop() + ":" + e.lineno + ")" : "";
    notify("bodyshell/log", { level: "error", uncaught: true, text: String(e.message || e) + where });
  });
  addEventListener("unhandledrejection", (e) => {
    const reason = e.reason && e.reason.message ? e.reason.message : asText(e.reason);
    notify("bodyshell/log", { level: "error", uncaught: true, text: "Unhandled rejection: " + reason });
  });
  // a policy violation (a host not granted, eval …) is said too
  addEventListener("securitypolicyviolation", (e) => {
    notify("bodyshell/log", { level: "warn", text: "Blocked by the plugin's policy: " + e.violatedDirective + " " + (e.blockedURI || "") });
  });

  const applyContext = (ctx) => {
    const root = document.documentElement;
    if (!root) return;
    const vars = (ctx && ctx.styles && ctx.styles.variables) || {};
    for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, value);
    if (ctx.theme) {
      root.dataset.theme = ctx.theme;
      root.style.colorScheme = ctx.theme;
    }
    if (ctx.locale) root.lang = ctx.locale;
  };

  const receive = async (message) => {
    if (!message || typeof message !== "object") return;
    if (message.method === undefined && message.id !== undefined) {
      const waiting = pending.get(message.id);
      if (!waiting) return;
      pending.delete(message.id);
      if (message.error) {
        const e = new Error(message.error.message);
        e.code = message.error.code;
        e.data = message.error.data;
        waiting.reject(e);
      } else waiting.resolve(message.result);
      return;
    }
    switch (message.method) {
      case "ui/notifications/host-context-changed":
        Object.assign(api.context, message.params || {});
        applyContext(api.context);
        for (const h of contextHandlers) {
          try {
            h(api.context);
          } catch (e) {
            console.error(e);
          }
        }
        return;
      case "bodyshell/command":
        for (const h of commandHandlers) {
          try {
            await h(message.params.command, message.params);
          } catch (e) {
            console.error(e);
          }
        }
        return;
      case "bodyshell/ping":
        notify("bodyshell/pong", {});
        return;
      case "bodyshell/tool.call":
        if (message.id === undefined) return;
        try {
          if (!toolHandler) throw new Error("this plugin's page has no tool handler (bodyshell.onTool)");
          const result = await toolHandler(message.params.name, message.params.arguments || {});
          post({ jsonrpc: "2.0", id: message.id, result: result === undefined ? null : result });
        } catch (e) {
          post({ jsonrpc: "2.0", id: message.id, error: { code: -32000, message: String((e && e.message) || e) } });
        }
        return;
    }
  };
  Object.defineProperty(window, "__bodyshellReceive", { value: (m) => void receive(m), writable: false, configurable: false });

  let markReady;
  const ready = new Promise((resolve) => (markReady = resolve));
  const api = {
    version: "1.0",
    /** The app's theme, language, colours and this plugin's granted permissions (after `ready`). */
    context: {},
    /** Resolves with the context once the app answered. */
    ready,
    request,
    storage: Object.freeze({
      get: (key) => request("bodyshell/storage.get", { key }).then((r) => r.value),
      set: (key, value) => request("bodyshell/storage.set", { key, value }).then(() => undefined),
      remove: (key) => request("bodyshell/storage.remove", { key }).then(() => undefined),
      keys: () => request("bodyshell/storage.keys").then((r) => r.keys),
    }),
    notify: (title, body) => request("bodyshell/notify", { title: String(title), body: body === undefined ? "" : String(body) }),
    clipboard: Object.freeze({
      writeText: (text) => request("bodyshell/clipboard.write", { text: String(text) }),
      readText: () => request("bodyshell/clipboard.read").then((r) => r.text),
    }),
    /** Asks the person to pick files: [{ name, size, text } or { name, size, base64 }]. */
    pickFiles: (options) => request("bodyshell/fs.pick", options || {}).then((r) => r.files),
    /** Shows a page of the app (`page.chat` …) or folds the pane (`pane.toggle`). */
    run: (action) => request("bodyshell/command.run", { action }),
    /** Puts a message into the conversation, labelled as this plugin's. */
    sendMessage: (text) => request("ui/message", { role: "user", content: [{ type: "text", text: String(text) }] }),
    conversation: () => request("bodyshell/agent.context").then((r) => r.messages),
    setSetting: (key, value) => request("bodyshell/settings.set", { key, value }),
    onCommand: (handler) => void commandHandlers.push(handler),
    onTool: (handler) => void (toolHandler = handler),
    onContextChange: (handler) => void contextHandlers.push(handler),
  };
  Object.defineProperty(window, "bodyshell", { value: Object.freeze(api), writable: false, configurable: false });

  request("ui/initialize", { protocolVersion: "2026-01-26", appInfo: { name: document.title || "plugin", version: "1" }, appCapabilities: {} })
    .then((r) => {
      Object.assign(api.context, r.hostContext || {});
      const apply = () => applyContext(api.context);
      if (document.documentElement) apply();
      else addEventListener("DOMContentLoaded", apply);
      notify("ui/notifications/initialized", {});
      markReady(api.context);
    })
    .catch((e) => console.error("Bodyshell's bridge did not start: " + e.message));
})();
