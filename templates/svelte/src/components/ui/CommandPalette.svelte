<script lang="ts" module>
  import type { LucideIcon } from '@lucide/svelte'

  export interface CommandEntry {
    id: string
    label: string
    icon?: LucideIcon
    /** The keys of the command's shortcut, shown at the end of its row. */
    shortcut?: string[]
    /** Other words the search finds the command by. */
    keywords?: string
    disabled?: boolean
  }

  export interface CommandGroup {
    label?: string
    items: CommandEntry[]
  }
</script>

<script lang="ts">
  // A searchable list of commands in a dialog, opened by a shortcut such as Ctrl+K. Typing filters the list,
  // arrow keys move, Enter runs the command, Escape closes; `onselect` hears the id of the command run.
  import { Search } from '@lucide/svelte'
  import { Command, Dialog } from 'bits-ui'
  import KbdKey from '@/components/ui/KbdKey.svelte'
  import { t } from '@/i18n/index.svelte'
  import './shared/dialog.css'
  import './shared/popup.css'

  interface Props {
    open: boolean
    groups: CommandGroup[]
    /** Names the palette for a screen reader. */
    title?: string
    placeholder?: string
    /** Shown when no command matches what was typed. */
    emptyText?: string
    onselect?: (id: string) => void
  }

  let { open = $bindable(), groups, title, placeholder, emptyText, onselect }: Props = $props()

  const titleText = $derived(title ?? t('controls.commandPalette.title'))

  function fold(text: string): string {
    return text
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
  }

  // A command matches when its label or keywords (handed as keywords) hold what was typed, whatever the case
  // and accents; every match ranks the same, so the list keeps its order.
  function matches(_value: string, search: string, keywords: string[] = []): number {
    const text = fold(keywords.join(' '))
    return fold(search.trim())
      .split(/\s+/)
      .every((word) => text.includes(word))
      ? 1
      : 0
  }

  function run(id: string) {
    open = false
    onselect?.(id)
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Portal>
    <Dialog.Overlay class="dialog__backdrop" />
    <Dialog.Content class="dialog__panel command">
      <Dialog.Title class="command__title">{titleText}</Dialog.Title>
      <!-- The list is always open: the dialog is what opens and closes. Ctrl+K stays free for the app. -->
      <Command.Root class="command__root" label={titleText} filter={matches} vimBindings={false}>
        <div class="command__search">
          <Search size={16} aria-hidden="true" />
          <Command.Input
            class="command__input"
            placeholder={placeholder ?? t('controls.commandPalette.placeholder')}
          />
        </div>
        <Command.List class="command__list" aria-label={titleText}>
          <Command.Viewport>
            <Command.Empty class="popup__empty">
              {emptyText ?? t('controls.commandPalette.empty')}
            </Command.Empty>
            {#each groups as group, index (index)}
              <Command.Group class="command__group" value="group-{index}">
                {#if group.label}
                  <Command.GroupHeading class="popup__label">{group.label}</Command.GroupHeading>
                {/if}
                <Command.GroupItems>
                  {#each group.items as item (item.id)}
                    <Command.Item
                      class="popup__item"
                      value={item.id}
                      keywords={[item.label, item.keywords ?? '']}
                      disabled={item.disabled}
                      onSelect={() => run(item.id)}
                    >
                      {#if item.icon}
                        <item.icon size={15} aria-hidden="true" />
                      {/if}
                      <span class="command__label">{item.label}</span>
                      {#if item.shortcut}
                        <span class="command__shortcut">
                          {#each item.shortcut as key (key)}
                            <KbdKey>{key}</KbdKey>
                          {/each}
                        </span>
                      {/if}
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>
            {/each}
          </Command.Viewport>
        </Command.List>
      </Command.Root>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>

<style>
  /* Global: these are bits-ui parts, drawn in a portal. `.dialog__panel.command` outweighs dialog.css. */
  :global(.dialog__panel.command) {
    --dialog-width: 560px;

    top: 16%;
    display: flex;
    overflow: hidden;
    max-height: min(460px, 68%);
    flex-direction: column;
    padding: 0;
    transform: translateX(-50%);
  }

  /* Named for a screen reader only. */
  :global(.command__title) {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    padding: 0;
    border: 0;
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
  }

  :global(.command__root) {
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
  }

  .command__search {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    padding: 0 14px;
    border-bottom: 1px solid hsl(var(--line));
    color: hsl(var(--icon));
    gap: 10px;
  }

  :global(.command__input) {
    min-width: 0;
    height: 46px;
    flex: 1;
    padding: 0;
    border: 0;
    background: transparent;
    color: hsl(var(--fg));
    font-size: 0.95rem;
    outline: none;
  }

  /* The search row shows the focus, with the accent under it. */
  :global(.command__input:focus-visible) {
    outline: none;
  }

  .command__search:focus-within {
    border-bottom-color: hsl(var(--accent));
  }

  :global(.command__input::placeholder) {
    color: hsl(var(--muted) / 75%);
  }

  :global(.command__list) {
    min-height: 0;
    flex: 1;
    padding: 6px;
    overflow: auto;
  }

  /* A rule between two groups in view; a group the search empties is hidden. */
  :global(.command__group:not([hidden]) ~ .command__group:not([hidden])) {
    padding-top: 6px;
    border-top: 1px solid hsl(var(--line));
    margin-top: 6px;
  }

  /* The command under the arrow keys or the pointer. */
  :global(.command .popup__item[data-selected]) {
    background: hsl(var(--accent) / 18%);
  }

  .command__label {
    min-width: 0;
    flex: 1;
  }

  .command__shortcut {
    display: inline-flex;
    flex: 0 0 auto;
    gap: 4px;
  }
</style>
