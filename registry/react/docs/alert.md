# Alert

A notice set apart in the page that informs or reports a success, a warning or an error, each in its colour: an icon, a title, a description and room for an action in its corner. A screen reader announces it as it appears.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/alert`, or `npx create-bodyshell add alert` in a project made by create-bodyshell
- **Import:** `import { Alert, AlertTitle, AlertDescription, AlertAction } from "@/components/ui/bodyshell/alert"`

## Example

```tsx
<Alert>
  <InfoIcon />
  <AlertTitle>{texts.info.title}</AlertTitle>
  <AlertDescription>{texts.info.text}</AlertDescription>
</Alert>
<Alert variant="success">
  <CircleCheckIcon aria-hidden />
  <AlertTitle>{texts.success.title}</AlertTitle>
  <AlertDescription>{texts.success.text}</AlertDescription>
</Alert>
<Alert variant="warning">
  <TriangleAlertIcon aria-hidden />
  <AlertTitle>{texts.warning.title}</AlertTitle>
  <AlertDescription>{texts.warning.text}</AlertDescription>
</Alert>
<Alert variant="destructive">
  <CircleAlertIcon />
  <AlertTitle>{texts.failure.title}</AlertTitle>
  <AlertDescription>{texts.failure.text}</AlertDescription>
</Alert>
```

From [`templates/react/src/pages/ComponentsPage.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/ComponentsPage.tsx#L288), where it builds and runs; the names it uses without defining them come from that page.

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
