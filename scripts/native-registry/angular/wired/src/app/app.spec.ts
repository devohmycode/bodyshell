// The registry's items in an app set up as the base item's docs say: every base component renders, in English and in
// French, with the texts the items put into the catalogues; the dialog opens and closes, the notification shows.
import { TestBed, type ComponentFixture } from '@angular/core/testing';

import { App } from './app';
import { Showcase } from './showcase';

async function render(language: 'en' | 'fr'): Promise<ComponentFixture<Showcase>> {
  await TestBed.configureTestingModule({ imports: [Showcase] }).compileComponents();
  const fixture = TestBed.createComponent(Showcase);
  fixture.componentRef.setInput('language', language);
  await fixture.whenStable();
  return fixture;
}

const page = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;

describe('the registry items', () => {
  it('the app shows the page of every component', async () => {
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(page(fixture).querySelector('app-showcase main')).not.toBeNull();
  });

  it('every base component renders', async () => {
    const root = page(await render('en'));
    for (const selector of [
      'button[data-slot="button"]',
      'app-text-field',
      'app-choice-field',
      'textarea[data-slot="textarea"]',
      'app-native-select select',
      'app-checkbox input[type="checkbox"]',
      'app-switch',
      'app-radio input[type="radio"]',
      'app-slider input[type="range"]',
      '[role="tablist"]',
      '[role="listbox"]',
      'app-table table',
      'app-confirm-dialog',
      'app-progress',
      'app-spinner',
      '[data-slot="alert"]',
      '[data-slot="badge"]',
      '[data-slot="card"]',
      '[data-slot="separator"]',
      '[data-slot="empty"]',
      '[data-slot="collapsible"]',
      'kbd',
      'app-toaster',
    ]) {
      expect(root.querySelector(selector), selector).not.toBeNull();
    }
  });

  it('the texts the items brought speak English and French', async () => {
    const english = page(await render('en'));
    expect(english.querySelector('app-text-field')?.textContent).toContain('(optional)');
    expect(english.querySelector('app-progress')?.getAttribute('aria-valuetext')).toBe('36%');
    expect(english.querySelector('app-spinner')?.getAttribute('aria-label')).toBe('Loading');
    TestBed.resetTestingModule();
    const french = page(await render('fr'));
    expect(french.querySelector('app-text-field')?.textContent).toContain('(facultatif)');
    expect(french.querySelector('app-progress')?.getAttribute('aria-valuetext')).toBe('36 %');
    expect(french.querySelector('app-spinner')?.getAttribute('aria-label')).toBe('Chargement');
  });

  it('the dialog opens over the page, with its close button named, and closes', async () => {
    const fixture = await render('fr');
    const trigger = [...page(fixture).querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Rename');
    trigger!.click();
    await fixture.whenStable();
    const dialog = document.querySelector('[role="dialog"]');
    expect(dialog?.textContent).toContain('Rename the project');
    expect(dialog?.querySelector('[data-slot="dialog-close"]')?.textContent).toContain('Fermer');
    (dialog?.querySelector('[data-slot="dialog-close"]') as HTMLElement).click();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('a notification shows in the region the toaster names', async () => {
    const fixture = await render('en');
    const save = [...page(fixture).querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Save');
    save!.click();
    await fixture.whenStable();
    const region = document.querySelector('[data-slot="toaster-region"]');
    expect(region?.getAttribute('aria-label')).toBe('Notifications');
    expect(region?.textContent).toContain('Saved');
  });
});
