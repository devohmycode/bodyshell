# Card

The card a screen is built from: a header with a title, a quiet line and an action, the content and a footer. After the Card of affectUI (MIT) and of shadcn/ui.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/card`, or `npx create-bodyshell add card` in a project made by create-bodyshell
- **Import:** `import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from "@/components/ui/bodyshell/card"`

## Example

```tsx
<Card>
  <CardHeader>
    <CardTitle>{texts.report}</CardTitle>
    <CardDescription>{texts.reportWhen}</CardDescription>
    <CardAction>
      <Button variant="ghost" size="icon-sm" aria-label={texts.actions} title={texts.actions}>
        <MoreHorizontalIcon />
      </Button>
    </CardAction>
  </CardHeader>
  <CardContent>
    <p className="text-muted-foreground">{texts.reportText}</p>
  </CardContent>
  <CardFooter>
    <Button size="sm">{texts.open}</Button>
    <Button size="sm" variant="ghost">
      {texts.pause}
    </Button>
  </CardFooter>
</Card>
```

From [`templates/react/src/pages/gallery/MoreSections.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MoreSections.tsx#L109), where it builds and runs; the names it uses without defining them come from that page.

## Card

It takes the props of `React.ComponentProps<"div">`.

## CardHeader

It takes the props of `React.ComponentProps<"div">`.

## CardTitle

It takes the props of `React.ComponentProps<"h3">`.

## CardDescription

It takes the props of `React.ComponentProps<"p">`.

## CardAction

It takes the props of `React.ComponentProps<"div">`.

## CardContent

It takes the props of `React.ComponentProps<"div">`.

## CardFooter

It takes the props of `React.ComponentProps<"div">`.
