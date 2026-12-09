// The gallery's family for providers and allowances: a usage panel with
// one group per provider, the bar on its own, the providers' marks and the
// quota banner. The figures are examples: nothing is read from an account.
import { BotIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { PROVIDERS, type ProviderId } from "../../components/ui/lib/providers.ts";
import { ProviderIcon } from "../../components/ui/provider-icon.tsx";
import { QuotaBanner } from "../../components/ui/quota-banner.tsx";
import { UsageBar, UsageCard, UsageGroup, type UsageTrend } from "../../components/ui/usage-meter.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

type Texts = Messages["gallery"]["usageDemo"];

/** A time left before a reset: days and hours, or hours and minutes. */
type Span = { readonly days: number; readonly hours: number } | { readonly hours: number; readonly minutes: number };

const spanText = (texts: Texts, span: Span): string =>
  "days" in span ? texts.days(span.days, span.hours) : texts.hours(span.hours, span.minutes);

interface Allowance {
  readonly kind: keyof Texts["allowances"];
  readonly value: number;
  readonly reset?: Span;
  readonly marker?: number;
  readonly trend?: UsageTrend;
}

interface Account {
  readonly name: string;
  /** A provider the icon knows; without it, the group shows another icon. */
  readonly provider?: ProviderId;
  readonly color: string;
  readonly allowances: ReadonlyArray<Allowance>;
}

// A neutral provider (Cursor) takes the text's colour, softened.
const NEUTRAL = "color-mix(in oklch, var(--foreground) 60%, transparent)";

const ACCOUNTS: ReadonlyArray<Account> = [
  {
    name: "Grok",
    provider: "grok",
    color: PROVIDERS.grok.color,
    allowances: [{ kind: "weekly", value: 2, reset: { days: 5, hours: 7 }, trend: "down" }],
  },
  {
    name: "Cursor",
    provider: "cursor",
    color: NEUTRAL,
    allowances: [
      { kind: "auto", value: 11, reset: { days: 17, hours: 10 }, trend: "down" },
      { kind: "api", value: 11, reset: { days: 17, hours: 10 }, trend: "down" },
    ],
  },
  {
    name: "Droid",
    color: "#c2532f",
    allowances: [
      { kind: "session", value: 0, trend: "down" },
      { kind: "weekly", value: 10, reset: { days: 6, hours: 4 }, trend: "down" },
      { kind: "monthly", value: 58, reset: { days: 9, hours: 8 }, trend: "down" },
    ],
  },
  {
    name: "Antigravity",
    provider: "antigravity",
    color: PROVIDERS.antigravity.color,
    allowances: [{ kind: "session", value: 0, reset: { hours: 1, minutes: 39 } }],
  },
  {
    name: "Codex",
    provider: "codex",
    color: PROVIDERS.codex.color,
    allowances: [
      { kind: "session", value: 3, marker: 5, reset: { hours: 4, minutes: 45 }, trend: "down" },
      { kind: "weekly", value: 27, marker: 80, reset: { days: 1, hours: 9 }, trend: "down" },
    ],
  },
  {
    name: "Claude Code",
    provider: "claudecode",
    color: PROVIDERS.claudecode.color,
    allowances: [{ kind: "weekly", value: 36, marker: 9, reset: { days: 6, hours: 8 }, trend: "up" }],
  },
];

function UsagePanel() {
  const { t } = useI18n();
  const usageLabels = t.ui.usage;
  const texts = t.gallery.usageDemo;
  return (
    <Section title={texts.sections.usage}>
      <div className="grid gap-5">
        {ACCOUNTS.map((account) => (
          <UsageGroup
            key={account.name}
            name={account.name}
            color={account.color}
            icon={
              account.provider === undefined ? (
                <BotIcon aria-hidden />
              ) : (
                <ProviderIcon provider={account.provider} />
              )
            }
          >
            {account.allowances.map((allowance) => (
              <UsageCard
                key={allowance.kind}
                label={texts.allowances[allowance.kind]}
                value={allowance.value}
                caption={texts.used}
                labels={usageLabels}
                {...(allowance.reset === undefined ? {} : { reset: spanText(texts, allowance.reset) })}
                {...(allowance.marker === undefined ? {} : { marker: allowance.marker })}
                {...(allowance.trend === undefined ? {} : { trend: allowance.trend })}
              />
            ))}
          </UsageGroup>
        ))}
      </div>
      <p className="max-w-prose text-xs text-muted-foreground">{texts.note}</p>
    </Section>
  );
}

function Bars() {
  const { t } = useI18n();
  const usageLabels = t.ui.usage;
  const texts = t.gallery.usageDemo;
  const [value, setValue] = useState(42);
  return (
    <Section title={texts.sections.bar}>
      <Caption>{texts.barCaption}</Caption>
      <UsageBar value={value} marker={60} reset={texts.days(2, 4)} label={texts.requests} labels={usageLabels} />
      <Row>
        <Button variant="outline" size="sm" onClick={() => setValue((before) => Math.min(before + 13, 100))}>
          {texts.useSome}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setValue(0)}>
          {texts.resetZero}
        </Button>
      </Row>
      <Caption>{texts.colours}</Caption>
      {/* @bodyshell-example usage-meter */}
      <div className="grid gap-2 sm:grid-cols-3">
        <UsageBar value={18} color="var(--success)" label={texts.storage} labels={usageLabels} />
        <UsageBar value={74} color="var(--warning)" label={texts.bandwidth} labels={usageLabels} />
        <UsageBar value={96} color="var(--destructive)" label={texts.tokens} labels={usageLabels} />
      </div>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Marks() {
  const texts = useI18n().t.gallery.usageDemo;
  const ids = Object.keys(PROVIDERS) as ReadonlyArray<ProviderId>;
  return (
    <Section title={texts.sections.icons}>
      <Caption>{texts.textColour}</Caption>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-2.5 text-sm">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2">
            <ProviderIcon provider={id} size={18} />
            <span className="truncate">{PROVIDERS[id].name}</span>
          </li>
        ))}
      </ul>
      <Caption>{texts.providerColour}</Caption>
      {/* @bodyshell-example provider-icon */}
      <Row>
        {ids
          .filter((id) => PROVIDERS[id].color !== null)
          .map((id) => (
            <ProviderIcon key={id} provider={id} size={22} colored label={PROVIDERS[id].name} />
          ))}
        <ProviderIcon provider="Droid" size={22} label="Droid" />
        <ProviderIcon provider="Zed" size={22} label="Zed" />
      </Row>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Quota() {
  const { t } = useI18n();
  const quotaLabels = t.ui.quota;
  const texts = t.gallery.usageDemo;
  const [used, setUsed] = useState(32);
  const limit = 50;
  return (
    <Section title={texts.sections.quota}>
      {/* @bodyshell-example quota-banner */}
      <QuotaBanner
        used={used}
        limit={limit}
        resetsIn={texts.hours(3, 12)}
        action={texts.upgrade}
        labels={quotaLabels}
        className="max-w-md"
      />
      {/* @bodyshell-example-end */}
      <Row>
        <Button
          variant="outline"
          size="sm"
          disabled={used >= limit}
          onClick={() => setUsed((before) => Math.min(before + 7, limit))}
        >
          {texts.send(7)}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setUsed(32)}>
          {texts.startOver}
        </Button>
      </Row>
    </Section>
  );
}

export function UsageGallery() {
  return (
    <>
      <UsagePanel />
      <Bars />
      <Marks />
      <Quota />
    </>
  );
}
