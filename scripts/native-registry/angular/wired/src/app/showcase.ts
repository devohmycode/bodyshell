// Every base component of the registry on one page, set up as the base item's docs say: each one imported where its
// template uses it, its texts given in its labels input from the catalogue of the language asked for (src/i18n), where
// the items put them. The other words on the page are the showcase's own.
import { Component, computed, input, signal } from '@angular/core';
import { Ellipsis, Info, Plus } from 'lucide';

import { Alert, AlertDescription, AlertTitle } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Checkbox } from '../components/ui/checkbox';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/ui/collapsible';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../components/ui/dialog';
import {
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Empty, EmptyActions, EmptyDescription, EmptyIcon, EmptyTitle } from '../components/ui/empty-state';
import { ChoiceField, TextField } from '../components/ui/form-field';
import { Icon } from '../components/ui/icon';
import { Kbd } from '../components/ui/kbd';
import { Label } from '../components/ui/label';
import { List, ListItem, ListItemMeta } from '../components/ui/list';
import { NativeSelect } from '../components/ui/native-select';
import { Progress, ProgressLabel, ProgressValue } from '../components/ui/progress';
import { Radio, RadioGroup } from '../components/ui/radio-group';
import { Separator } from '../components/ui/separator';
import { Slider } from '../components/ui/slider';
import { Spinner } from '../components/ui/spinner';
import { Switch } from '../components/ui/switch';
import { sortRows, Table, TableCell, TableHead, TableRow, type TableSort } from '../components/ui/table';
import { Tabs, TabsList, TabsPanel, TabsTab } from '../components/ui/tabs';
import { Textarea } from '../components/ui/textarea';
import { toast, Toaster } from '../components/ui/toast';
import { Tooltip } from '../components/ui/tooltip';
import { en } from '../i18n/en';
import { fr } from '../i18n/fr';

const FILES = [
  { name: 'notes.md', size: 12 },
  { name: 'budget.ods', size: 48 },
  { name: 'photo.png', size: 320 },
];

@Component({
  selector: 'app-showcase',
  imports: [
    Alert,
    AlertDescription,
    AlertTitle,
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    ChoiceField,
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
    ConfirmDialog,
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
    Empty,
    EmptyActions,
    EmptyDescription,
    EmptyIcon,
    EmptyTitle,
    Icon,
    Kbd,
    Label,
    List,
    ListItem,
    ListItemMeta,
    NativeSelect,
    Progress,
    ProgressLabel,
    ProgressValue,
    Radio,
    RadioGroup,
    Separator,
    Slider,
    Spinner,
    Switch,
    Table,
    TableCell,
    TableHead,
    TableRow,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
    Textarea,
    TextField,
    Toaster,
    Tooltip,
  ],
  template: `
    <main class="grid max-w-3xl gap-6 p-6">
      <section class="flex flex-wrap items-center gap-2">
        <button appButton (click)="notify()">Save</button>
        <button appButton variant="outline">Cancel</button>
        <button appButton variant="destructive">Delete</button>
        <button appButton variant="ghost" size="icon" appTooltip="More" aria-label="More" [appDropdownMenuTrigger]="actions">
          <svg [appIcon]="icons.more"></svg>
        </button>
        <ng-template #actions>
          <div appDropdownMenuContent>
            <button appDropdownMenuItem>Rename</button>
            <hr appDropdownMenuSeparator />
            <button appDropdownMenuCheckboxItem [(checked)]="grid">Grid</button>
          </div>
        </ng-template>
        <span appBadge>New</span>
        <span appBadge variant="success">Online</span>
        <kbd appKbd>Ctrl K</kbd>
        <app-spinner [labels]="labels().ui.spinner" />
      </section>

      <section class="grid gap-4">
        <app-text-field label="Name" optional [(value)]="name" [labels]="labels().ui.field" />
        <app-text-field label="Notes" multiline [labels]="labels().ui.field" />
        <app-choice-field legend="Plan" [options]="plans" [labels]="labels().ui.field" />
        <label appLabel for="showcase-notes">Notes, by hand</label>
        <textarea appTextarea id="showcase-notes"></textarea>
        <label appLabel for="showcase-size">Size</label>
        <app-native-select id="showcase-size" [(value)]="size" [options]="sizes" />
      </section>

      <section class="grid gap-4">
        <app-checkbox [(checked)]="agreed">I agree</app-checkbox>
        <app-switch [(checked)]="sounds">Sounds</app-switch>
        <div appRadioGroup [(value)]="frequency" aria-label="Frequency">
          <app-radio value="daily">Daily</app-radio>
          <app-radio value="weekly">Weekly</app-radio>
        </div>
        <app-slider [(value)]="volume" [step]="5">Volume</app-slider>
        <app-progress [value]="36" [labels]="labels().ui.progress">
          <span appProgressLabel>Download</span>
          <app-progress-value />
        </app-progress>
      </section>

      <div appTabs value="one">
        <div appTabsList aria-label="Views">
          <button appTabsTab="one">One</button>
          <button appTabsTab="two">Two</button>
        </div>
        <div appTabsPanel="one">First panel</div>
        <div appTabsPanel="two">Second panel</div>
      </div>

      <div appList [(value)]="chosen" aria-label="Files" class="h-40">
        @for (file of files; track file.name) {
          <div [appListItem]="file.name">
            {{ file.name }}
            <span appListItemMeta>{{ file.size }} kB</span>
          </div>
        }
      </div>

      <app-table [(sort)]="sort" [(selected)]="row" aria-label="Sizes" class="h-40">
        <thead>
          <tr>
            <th appTableHead="name">Name</th>
            <th appTableHead="size">Size</th>
          </tr>
        </thead>
        <tbody>
          @for (file of rows(); track file.name) {
            <tr [appTableRow]="file.name">
              <td appTableCell>{{ file.name }}</td>
              <td appTableCell>{{ file.size }}</td>
            </tr>
          }
        </tbody>
      </app-table>

      <section class="flex flex-wrap gap-2">
        <button appButton variant="outline" [appDialogTrigger]="rename">Rename</button>
        <ng-template appDialog #rename="appDialog">
          <app-dialog-content [labels]="labels().ui.dialog">
            <div appDialogHeader>
              <h2 appDialogTitle>Rename the project</h2>
              <p appDialogDescription>Its address stays the same.</p>
            </div>
            <div appDialogFooter>
              <button appButton appDialogClose>Done</button>
            </div>
          </app-dialog-content>
        </ng-template>
        <app-confirm-dialog
          trigger="Delete the project"
          title="Delete the project?"
          description="It cannot be undone."
          confirm="Delete"
          destructive
          [action]="remove"
          [labels]="labels().ui.confirm"
        />
      </section>

      <div appAlert>
        <svg [appIcon]="icons.info"></svg>
        <div appAlertTitle>Kept</div>
        <div appAlertDescription>Your changes are kept.</div>
      </div>

      <div appCard>
        <div appCardHeader>
          <h3 appCardTitle>Report</h3>
          <p appCardDescription>Today</p>
        </div>
        <div appCardContent>Nothing to report.</div>
        <div appCardFooter><button appButton size="sm">Open</button></div>
      </div>

      <hr appSeparator />

      <div appEmpty>
        <div appEmptyIcon><svg [appIcon]="icons.plus"></svg></div>
        <h3 appEmptyTitle>No project</h3>
        <p appEmptyDescription>Make one to start.</p>
        <div appEmptyActions><button appButton size="sm">New project</button></div>
      </div>

      <div appCollapsible class="rounded-lg border">
        <button appCollapsibleTrigger>Advanced</button>
        <div appCollapsibleContent><p>More settings.</p></div>
      </div>

      <app-toaster [labels]="labels().ui.toast" />
    </main>
  `,
})
export class Showcase {
  /** The language the components' texts come in. */
  readonly language = input<'en' | 'fr'>('en');

  protected readonly labels = computed(() => (this.language() === 'fr' ? fr : en));
  protected readonly icons = { more: Ellipsis, info: Info, plus: Plus };
  protected readonly files = FILES;
  protected readonly plans = [
    { id: 'free', label: 'Free', checked: true },
    { id: 'team', label: 'Team', checked: false },
  ];
  protected readonly sizes = [
    { value: 's', label: 'Small' },
    { value: 'm', label: 'Medium' },
  ];

  protected readonly name = signal('');
  protected readonly size = signal('s');
  protected readonly agreed = signal(false);
  protected readonly sounds = signal(true);
  protected readonly grid = signal(false);
  protected readonly frequency = signal('daily');
  protected readonly volume = signal(40);
  protected readonly chosen = signal<readonly string[]>([]);
  protected readonly row = signal<string | undefined>(undefined);
  protected readonly sort = signal<TableSort | undefined>(undefined);
  protected readonly rows = computed(() =>
    sortRows(FILES, this.sort(), (file, key) => (key === 'size' ? file.size : file.name)),
  );

  protected readonly remove = async (): Promise<boolean> => true;

  protected notify(): void {
    toast({ title: 'Saved', variant: 'success' });
  }
}
