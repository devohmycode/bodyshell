// The About page: the app's name, its version (package.json's, read when the
// app is built), what its interface is made of and its licence.
import { Component } from "@angular/core";

import { APP_MARK, APP_NAME, APP_VERSION } from "../app";
import { t } from "../i18n/index";

@Component({
  host: { class: "block h-full overflow-y-auto" },
  template: `
    <div class="mx-auto grid max-w-2xl gap-6 px-4 py-8">
      <header class="flex items-center gap-3">
        <span
          aria-hidden="true"
          class="grid size-12 place-items-center rounded-xl bg-primary text-xl font-semibold text-primary-foreground"
          >{{ mark }}</span
        >
        <div class="grid gap-0.5">
          <h1 class="text-2xl font-semibold tracking-tight">{{ name }}</h1>
          <p class="text-sm text-muted-foreground">{{ t().about.intro }}</p>
        </div>
      </header>
      <dl
        class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 rounded-xl border bg-card p-4 text-sm"
      >
        <dt class="text-muted-foreground">{{ t().about.application }}</dt>
        <dd>{{ name }}</dd>
        <dt class="text-muted-foreground">{{ t().about.version }}</dt>
        <dd class="font-mono text-xs leading-5">{{ version }}</dd>
        <dt class="text-muted-foreground">{{ t().about.interface }}</dt>
        <dd>{{ t().about.interfaceValue }}</dd>
        <!-- @bodyshell:if desktop -->
        <dt class="text-muted-foreground">{{ t().about.shell }}</dt>
        <dd>{{ t().about.shellValue }}</dd>
        <!-- @bodyshell:end -->
        <dt class="text-muted-foreground">{{ t().about.licence }}</dt>
        <dd>{{ t().about.licenceValue }}</dd>
      </dl>
    </div>
  `,
})
export class AboutPage {
  protected readonly t = t;
  protected readonly mark = APP_MARK;
  protected readonly name = APP_NAME;
  protected readonly version = APP_VERSION;
}
