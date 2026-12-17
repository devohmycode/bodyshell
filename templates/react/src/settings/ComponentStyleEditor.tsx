import { SaveIcon } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "../i18n/index.ts";
import { preferences, setPreferences } from "../preferences.ts";
import { THEMES } from "../theme/theme.ts";
import { previewStyle } from "../theme/componentStyleSheet.ts";
import type { StylePreferences } from "../theme/componentStyles.ts";
import {
  edited,
  keysFor,
  layer,
  observeAppearance,
  optionsFor,
  states,
  targets,
  type Property,
  type Target,
} from "../theme/styleEditor.ts";
import {
  EXCHANGE_LIMIT,
  exportStyles,
  importStyles,
  type ExchangeError,
  type ExchangeImport,
} from "../theme/styleExchange.ts";
import "./componentStyleEditor.css";

// React's own appearance settings in an exchanged file: the bundled themes, by id.
type ThemeChoice = { lightTheme?: string | null; darkTheme?: string | null };
const themeKeys = ["lightTheme", "darkTheme"] as const;
function readThemeChoice(raw: Record<string, unknown>): ThemeChoice {
  const choice: ThemeChoice = {};
  for (const key of themeKeys) {
    const id = raw[key];
    if (id === null || (typeof id === "string" && THEMES.some((theme) => theme.id === id))) choice[key] = id;
  }
  return choice;
}

function download(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "component-styles.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

export function ComponentStyleEditor() {
  const {
    t: { styleEditor: t },
  } = useI18n();
  const prefs = useSyncExternalStore(preferences.subscribe, preferences.get);
  const [pending, setPending] = useState<StylePreferences>();
  const [pendingThemes, setPendingThemes] = useState<ThemeChoice>();
  const [report, setReport] = useState<ExchangeImport | { error: ExchangeError }>();
  const picker = useRef<HTMLInputElement>(null);
  const [applied, setApplied] = useState(false);
  const [target, setTarget] = useState<Target>("button");
  const [property, setProperty] = useState<Property>("radius");
  const [, refresh] = useState(0);
  useEffect(() => observeAppearance(() => refresh((n) => n + 1)), []);
  const draft = pending ?? prefs.componentStyles;
  const local = layer(draft, target);
  const value = local?.[property];
  const themeId = document.documentElement.classList.contains("dark") ? prefs.darkTheme : prefs.lightTheme;
  const theme = THEMES.find((item) => item.id === themeId)?.componentStyles ?? {};
  const name = target === "global" ? (property === "secondaryRole" ? "card" : "button") : target;
  const sample = previewStyle(name, {
    theme,
    preferences: target === "global" ? { global: draft.global ?? {} } : draft,
  });
  const cancel = () => {
    setPending(undefined);
    setPendingThemes(undefined);
    setReport(undefined);
    setApplied(false);
  };
  function apply() {
    setPreferences({ componentStyles: draft, ...pendingThemes });
    setPending(undefined);
    setPendingThemes(undefined);
    setReport(undefined);
    setApplied(true);
  }
  // A refused file changes neither the draft nor the preferences.
  async function load(file: File) {
    const result =
      file.size > EXCHANGE_LIMIT
        ? { error: "size" as const }
        : importStyles(await file.text(), "react", readThemeChoice);
    setReport(result);
    if ("error" in result) return;
    setPending(result.styles);
    setPendingThemes(result.settings);
    setApplied(false);
  }
  return (
    <section
      className="style-editor"
      aria-label={t.title}
      onKeyDown={(event) => {
        if (event.key === "Escape" && pending && !event.nativeEvent.isComposing) {
          event.stopPropagation();
          cancel();
        }
      }}
    >
      <div>
        <h3 className="font-medium">{t.title}</h3>
        <p>{t.hint}</p>
      </div>
      <div className="style-editor__fields">
        <label>
          {t.target}
          <select
            value={target}
            onChange={(event) => {
              const next = event.target.value as Target;
              setTarget(next);
              if (!keysFor(next).includes(property)) setProperty("radius");
            }}
          >
            {targets.map((key) => (
              <option key={key} value={key}>
                {t[key]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.property}
          <select value={property} onChange={(event) => setProperty(event.target.value as Property)}>
            {keysFor(target).map((key) => (
              <option key={key} value={key}>
                {t[key]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.value}
          <select
            value={value ?? ""}
            onChange={(event) => setPending(edited(draft, target, property, event.target.value))}
          >
            <option value="">{t.inherit}</option>
            {optionsFor(property).map((key) => (
              <option key={key} value={key}>
                {typeof key === "number" ? key + " px" : t[key]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="style-editor__preview">
        <legend>
          {t.preview} · {t[name]}
        </legend>
        {states.map((state) => (
          <figure key={state}>
            <figcaption>{t[state]}</figcaption>
            <span className="style-sample" data-state={state} data-name={name} style={sample}>
              {name === "button" && <SaveIcon size={13} aria-hidden="true" />}
              {name === "text-field" ? (
                <small>{t.sample}</small>
              ) : (
                <span>{name === "button" ? t.action : t.sample}</span>
              )}
              {name !== "button" && name !== "text-field" && <small>{t.secondary}</small>}
            </span>
          </figure>
        ))}
      </fieldset>
      <div className="style-editor__reset">
        <button
          type="button"
          disabled={value === undefined}
          onClick={() => setPending(edited(draft, target, property))}
        >
          {t.resetProperty}
        </button>
        <button type="button" disabled={!local} onClick={() => setPending(edited(draft, target))}>
          {target === "global" ? t.resetGlobal : t.resetComponent}
        </button>
        <button type="button" disabled={!draft.components && !draft.global} onClick={() => setPending({})}>
          {t.resetTheme}
        </button>
      </div>
      <div className="style-editor__exchange">
        <button
          type="button"
          onClick={() =>
            download(
              exportStyles(
                draft,
                "react",
                pendingThemes ?? { lightTheme: prefs.lightTheme, darkTheme: prefs.darkTheme },
              ),
            )
          }
        >
          {t.exportStyles}
        </button>
        <button type="button" onClick={() => picker.current?.click()}>
          {t.importStyles}
        </button>
        <input
          ref={picker}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void load(file);
          }}
        />
      </div>
      {report &&
        ("error" in report ? (
          <p className="style-editor__report" role="alert">
            {t.importErrors[report.error]}
          </p>
        ) : (
          <div className="style-editor__report" role="status">
            <p>{t.imported}</p>
            {Object.keys(report.settings).length > 0 && (
              <p>
                {t.stackSettings(
                  themeKeys
                    .filter((key) => key in report.settings)
                    .map((key) => t.settingNames[key])
                    .join(", "),
                )}
              </p>
            )}
            {report.foreign && report.foreign.keys.length > 0 && (
              <p>{t.foreignSettings(report.foreign.stack ?? t.otherStack, report.foreign.keys.join(", "))}</p>
            )}
            {report.ignored.length > 0 && (
              <>
                <p>{t.ignored(report.ignored.length)}</p>
                <ul>
                  {report.ignored.slice(0, 20).map((path, index) => (
                    <li key={index}>
                      <code>{path}</code>
                    </li>
                  ))}
                  {report.ignored.length > 20 && <li>{t.more(report.ignored.length - 20)}</li>}
                </ul>
              </>
            )}
          </div>
        ))}
      <div className="style-editor__actions">
        <span role="status">{pending ? t.pending : applied ? t.saved : ""}</span>
        <button type="button" disabled={!pending} onClick={cancel}>
          {t.cancel}
        </button>
        <button className="style-editor__apply" type="button" disabled={!pending} onClick={apply}>
          {t.apply}
        </button>
      </div>
    </section>
  );
}
