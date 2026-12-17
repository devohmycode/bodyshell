# Context menu

A menu opened by right click, long press, Menu or Shift+F10. It supports submenus, checkboxes, radio groups and explanations for disabled actions.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/context-menu`, or `npx create-bodyshell add context-menu` in a project made by create-bodyshell
- **Import:** `import { ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuSubmenu, ContextMenuSubmenuTrigger, ContextMenuCheckboxItem, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuGroup, ContextMenuLabel, ContextMenuSeparator, ContextMenuShortcut } from "@/components/ui/bodyshell/context-menu"`

## Example

```tsx
<ContextMenu
  disabled={!files.length}
  onOpenChange={(open, { event }) => {
    if (!open) {
      setTarget(undefined);
      return;
    }
    const button =
      event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-file-id]") : null;
    const id = files.find((file) => file === button?.dataset.fileId);
    const next = id && !selected.includes(id) ? [id] : selected;
    opener.current = button ?? fallback.current;
    setSelected(next);
    setTarget(next);
  }}
>
  {files.length > 0 && (
    <ContextMenuTrigger tabIndex={-1} className="space-y-2 rounded-lg border border-dashed p-3 text-sm">
      <p className="font-medium">{texts.rightClick}</p>
      <p className="text-xs text-muted-foreground">{texts.selectionHint}</p>
      <div ref={fileList} className={layout === "grid" ? "grid grid-cols-3 gap-1" : "grid gap-1"}>
        {files.map((id) => (
          <Button
            key={id}
            ref={id === selected[0] ? fallback : undefined}
            data-file-id={id}
            variant={selected.includes(id) ? "secondary" : "ghost"}
            aria-pressed={selected.includes(id)}
            className={layout === "grid" ? "h-auto min-w-0 flex-col" : "justify-start"}
            onClick={() => {
              if (target) return;
              if (!selected.includes(id)) setSelected([...selected, id]);
              else if (selected.length > 1) setSelected(selected.filter((file) => file !== id));
            }}
          >
            {selected.includes(id) ? <CheckIcon /> : <FileTextIcon />}
            <span className="truncate">{extensions ? texts.samples[id] : texts.samples[id].split(".")[0]}</span>
          </Button>
        ))}
      </div>
    </ContextMenuTrigger>
  )}
  <ContextMenuContent finalFocus={() => (pending ? false : finalFocus())}>
    <ContextMenuGroup>
      <ContextMenuLabel>{names(target ?? selected)}</ContextMenuLabel>
      <ContextMenuSubmenu>
        <ContextMenuSubmenuTrigger>{texts.view}</ContextMenuSubmenuTrigger>
        <ContextMenuContent aria-label={texts.view}>
          <ContextMenuCheckboxItem checked={extensions} onCheckedChange={setExtensions} closeOnClick={false}>
            {texts.extensions}
          </ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuRadioGroup value={layout} onValueChange={setLayout} aria-label={texts.view}>
            <ContextMenuRadioItem value="list">{texts.list}</ContextMenuRadioItem>
            <ContextMenuRadioItem value="grid">{texts.grid}</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenuSubmenu>
      {catalog.items("files", "context").map((item) => (
        <Fragment key={item.id}>
          {item.separated && <ContextMenuSeparator />}
          <ContextMenuItem
            disabled={item.disabled}
            disabledReason={item.id === "pin" ? texts.pinReason : texts.oneFile}
            variant={item.danger ? "destructive" : "default"}
            onClick={() => {
              if (target !== selected) notify(texts.stale, "warning");
              else catalog.run("files", "context", item.id);
            }}
          >
            {item.icon}
            {item.label}
            {item.shortcut && (
              <ContextMenuShortcut>{shortcutText(item.shortcut, { names: keyNames })}</ContextMenuShortcut>
            )}
          </ContextMenuItem>
        </Fragment>
      ))}
    </ContextMenuGroup>
  </ContextMenuContent>
</ContextMenu>
<Dialog open={!!pending} onOpenChange={(open) => !open && setPending(undefined)}>
  <DialogContent labels={t.ui.dialog} finalFocus={finalFocus}>
    <DialogHeader>
      <DialogTitle>{texts.confirmDelete}</DialogTitle>
      <DialogDescription>{texts.deleteWarning(names(pending ?? []))}</DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <DialogClose render={<Button variant="outline" />}>{t.ui.confirm.cancel}</DialogClose>
      <Button
        variant="destructive"
        onClick={() => {
          setPending(undefined);
          if (pending !== selected) {
            notify(texts.stale, "warning");
            return;
          }
          const remaining = files.filter((file) => !pending.includes(file));
          const index = files.indexOf(selected[0]!);
          const next = remaining.find((file) => files.indexOf(file) > index) ?? remaining.at(-1);
          setFiles(remaining);
          setSelected(next ? [next] : []);
          notify(texts.deleted);
        }}
      >
        {texts.delete}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
{files.length < samples.length && (
  <Button
    variant="outline"
    ref={files.length ? undefined : fallback}
    onClick={() => {
      setFiles(samples);
      setSelected([samples[0]]);
      requestAnimationFrame(() => fallback.current?.focus());
    }}
  >
    {texts.restore}
  </Button>
)}
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L452), where it builds and runs; the names it uses without defining them come from that page.

## ContextMenu

It takes the props of `ContextMenuPrimitive.Root.Props` (from `@base-ui/react/context-menu`).

## ContextMenuTrigger

It takes the props of `ContextMenuPrimitive.Trigger.Props` (from `@base-ui/react/context-menu`).

## ContextMenuContent

It takes the props of `ContextMenuPrimitive.Popup.Props` (from `@base-ui/react/context-menu`).

## ContextMenuItem

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "destructive"` | `"default"` |  |
| `disabledReason` | `string` |  | Visible explanation when the item is disabled. |

It also takes the props of `ContextMenuPrimitive.Item.Props` (from `@base-ui/react/context-menu`).

## ContextMenuSubmenu

It takes the props of `ContextMenuPrimitive.SubmenuRoot.Props` (from `@base-ui/react/context-menu`).

## ContextMenuSubmenuTrigger

It takes the props of `ContextMenuPrimitive.SubmenuTrigger.Props` (from `@base-ui/react/context-menu`).

## ContextMenuCheckboxItem

It takes the props of `ContextMenuPrimitive.CheckboxItem.Props` (from `@base-ui/react/context-menu`).

## ContextMenuRadioGroup

It takes the props of `ContextMenuPrimitive.RadioGroup.Props` (from `@base-ui/react/context-menu`).

## ContextMenuRadioItem

It takes the props of `ContextMenuPrimitive.RadioItem.Props` (from `@base-ui/react/context-menu`).

## ContextMenuGroup

It takes the props of `ContextMenuPrimitive.Group.Props` (from `@base-ui/react/context-menu`).

## ContextMenuLabel

It takes the props of `ContextMenuPrimitive.GroupLabel.Props` (from `@base-ui/react/context-menu`).

## ContextMenuSeparator

It takes the props of `ContextMenuPrimitive.Separator.Props` (from `@base-ui/react/context-menu`).

## ContextMenuShortcut

It takes the props of `ComponentProps<"span">` (from `react`).
