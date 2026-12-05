// The About page: the app's name, its version (package.json's, set by
// vite.config.ts), what its interface is made of and its licence.
import { APP_MARK, APP_NAME } from "../app.ts";
import { t } from "../i18n/index.ts";

export function AboutPage() {
  return (
    <div class="h-full overflow-y-auto">
      <div class="mx-auto grid max-w-2xl gap-6 px-4 py-8">
        <header class="flex items-center gap-3">
          <span
            aria-hidden="true"
            class="grid size-12 place-items-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground"
          >
            {APP_MARK}
          </span>
          <div class="grid gap-0.5">
            <h1 class="text-2xl font-semibold tracking-tight">{APP_NAME}</h1>
            <p class="text-sm text-muted-foreground">{t().about.intro}</p>
          </div>
        </header>
        <dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded-xl border bg-card p-4 text-sm">
          <dt class="text-muted-foreground">{t().about.application}</dt>
          <dd>{APP_NAME}</dd>
          <dt class="text-muted-foreground">{t().about.version}</dt>
          <dd class="font-mono text-xs leading-5">{__APP_VERSION__}</dd>
          <dt class="text-muted-foreground">{t().about.interface}</dt>
          <dd>{t().about.interfaceValue}</dd>
          {/* @bodyshell:if desktop */}
          <dt class="text-muted-foreground">{t().about.shell}</dt>
          <dd>{t().about.shellValue}</dd>
          {/* @bodyshell:end */}
          <dt class="text-muted-foreground">{t().about.licence}</dt>
          <dd>{t().about.licenceValue}</dd>
        </dl>
      </div>
    </div>
  );
}
