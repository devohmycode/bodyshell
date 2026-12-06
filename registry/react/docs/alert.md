# Alert

A notice set apart in the page that informs or reports a success, a warning or an error, each in its colour: an icon, a title, a description and room for an action in its corner. A screen reader announces it as it appears.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/alert`, or `npx create-bodyshell add alert` in a project made by create-bodyshell
- **Import:** `import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/ui/bodyshell/alert"`

## Example

```tsx
<Alert>
  <InfoIcon />
  <AlertTitle>Settings stay in this browser</AlertTitle>
  <AlertDescription>
    Nothing is sent anywhere: the appearance is kept in local storage.
  </AlertDescription>
</Alert>
<Alert variant="success">
  <CircleCheckIcon aria-hidden />
  <AlertTitle>Changes saved</AlertTitle>
  <AlertDescription>The project is up to date on every device.</AlertDescription>
</Alert>
<Alert variant="warning">
  <TriangleAlertIcon aria-hidden />
  <AlertTitle>Storage almost full</AlertTitle>
  <AlertDescription>
    Nine tenths of the space is used: the oldest versions go first.
  </AlertDescription>
</Alert>
<Alert variant="destructive">
  <CircleAlertIcon />
  <AlertTitle>Saving failed</AlertTitle>
  <AlertDescription>The file is open in another application.</AlertDescription>
</Alert>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L285), where it builds and runs; the names it uses without defining them come from that page.

## Alert

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `"default" \| "destructive" \| "success" \| "warning"` | `"default"` |  |

It also takes the props of `React.ComponentProps<"div">` (from `react`).

## AlertTitle

It takes the props of `React.ComponentProps<"div">` (from `react`).

## AlertDescription

It takes the props of `React.ComponentProps<"div">` (from `react`).

## AlertAction

It takes the props of `React.ComponentProps<"div">` (from `react`).
