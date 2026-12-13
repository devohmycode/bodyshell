import { Component } from '@angular/core';

import { Showcase } from './showcase';

@Component({
  selector: 'app-root',
  imports: [Showcase],
  template: `<app-showcase />`,
})
export class App {}
