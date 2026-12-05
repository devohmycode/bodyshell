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
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

interface Allowance {
  readonly label: string;
  readonly value: number;
  readonly reset?: string;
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
    allowances: [{ label: "Weekly", value: 2, reset: "5d 7h", trend: "down" }],
  },
  {
    name: "Cursor",
    provider: "cursor",
    color: NEUTRAL,
    allowances: [
      { label: "Auto", value: 11, reset: "17d 10h", trend: "down" },
      { label: "API", value: 11, reset: "17d 10h", trend: "down" },
    ],
  },
  {
    name: "Droid",
    color: "#c2532f",
    allowances: [
      { label: "Session", value: 0, trend: "down" },
      { label: "Weekly", value: 10, reset: "6d 4h", trend: "down" },
      { label: "Monthly", value: 58, reset: "9d 8h", trend: "down" },
    ],
  },
  {
    name: "Antigravity",
    provider: "antigravity",
    color: PROVIDERS.antigravity.color,
    allowances: [{ label: "Session", value: 0, reset: "1h 39m" }],
  },
  {
    name: "Codex",
    provider: "codex",
    color: PROVIDERS.codex.color,
    allowances: [
      { label: "Session", value: 3, marker: 5, reset: "4h 45m", trend: "down" },
      { label: "Weekly", value: 27, marker: 80, reset: "1d 9h", trend: "down" },
    ],
  },
  {
    name: "Claude Code",
    provider: "claudecode",
    color: PROVIDERS.claudecode.color,
    allowances: [{ label: "Weekly", value: 36, marker: 9, reset: "6d 8h", trend: "up" }],
  },
];

function UsagePanel() {
  const { usage: usageLabels } = useI18n().t.ui;
  return (
    <Section title="Usage">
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
                key={allowance.label}
                label={allowance.label}
                value={allowance.value}
                caption="used"
                labels={usageLabels}
                {...(allowance.reset === undefined ? {} : { reset: allowance.reset })}
                {...(allowance.marker === undefined ? {} : { marker: allowance.marker })}
                {...(allowance.trend === undefined ? {} : { trend: allowance.trend })}
              />
            ))}
          </UsageGroup>
        ))}
      </div>
      <p className="max-w-prose text-xs text-muted-foreground">
        Sample figures. The vertical line marks the expected pace: the share of the period that
        has already passed.
      </p>
    </Section>
  );
}

function Bars() {
  const { usage: usageLabels } = useI18n().t.ui;
  const [value, setValue] = useState(42);
  return (
    <Section title="Usage bar">
      <Caption>On its own, in the accent colour, with its marker and reset time</Caption>
      <UsageBar value={value} marker={60} reset="2d 4h" label="Requests this month" labels={usageLabels} />
      <Row>
        <Button variant="outline" size="sm" onClick={() => setValue((before) => Math.min(before + 13, 100))}>
          Use some
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setValue(0)}>
          Reset to zero
        </Button>
      </Row>
      <Caption>One colour per use, without a reset time</Caption>
      {/* @bodyshell-example usage-meter */}
      <div className="grid gap-2 sm:grid-cols-3">
        <UsageBar value={18} color="var(--success)" label="Storage" labels={usageLabels} />
        <UsageBar value={74} color="var(--warning)" label="Bandwidth" labels={usageLabels} />
        <UsageBar value={96} color="var(--destructive)" label="Tokens" labels={usageLabels} />
      </div>
      {/* @bodyshell-example-end */}
    </Section>
  );
}

function Marks() {
  const ids = Object.keys(PROVIDERS) as ReadonlyArray<ProviderId>;
  return (
    <Section title="Provider icons">
      <Caption>In the text colour</Caption>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-x-3 gap-y-2.5 text-sm">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-2">
            <ProviderIcon provider={id} size={18} />
            <span className="truncate">{PROVIDERS[id].name}</span>
          </li>
        ))}
      </ul>
      <Caption>In the provider's colour, and the initial of an unknown provider</Caption>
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
  const { quota: quotaLabels } = useI18n().t.ui;
  const [used, setUsed] = useState(32);
  const limit = 50;
  return (
    <Section title="Quota banner">
      {/* @bodyshell-example quota-banner */}
      <QuotaBanner
        used={used}
        limit={limit}
        resetsIn="3h 12m"
        action="Upgrade to Pro"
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
          Send 7 messages
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setUsed(32)}>
          Start over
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
