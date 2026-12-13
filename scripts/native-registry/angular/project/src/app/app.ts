import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-root',
  template: `<h1 class="text-2xl font-semibold">Hello, {{ title() }}</h1>`,
})
export class App {
  protected readonly title = signal('native-app');
}
