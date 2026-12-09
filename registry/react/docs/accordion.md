# Accordion

A list of headings that each fold open onto their content, one at a time or several at once (`multiple`), by pointer or keyboard. After the AppAccordion of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/accordion`, or `npx create-bodyshell add accordion` in a project made by create-bodyshell
- **Import:** `import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/bodyshell/accordion"`

## Example

```tsx
<Accordion defaultValue={["shipping"]}>
  <AccordionItem value="shipping">
    <AccordionTrigger>{texts.shipping}</AccordionTrigger>
    <AccordionContent>{texts.shippingText}</AccordionContent>
  </AccordionItem>
  <AccordionItem value="returns">
    <AccordionTrigger>{texts.returns}</AccordionTrigger>
    <AccordionContent>{texts.returnsText}</AccordionContent>
  </AccordionItem>
  <AccordionItem value="support" disabled>
    <AccordionTrigger>{texts.support}</AccordionTrigger>
    <AccordionContent>{texts.supportText}</AccordionContent>
  </AccordionItem>
</Accordion>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L244), where it builds and runs; the names it uses without defining them come from that page.

## Accordion

It takes the props of `AccordionPrimitive.Root.Props` (from `@base-ui/react/accordion`).

## AccordionItem

It takes the props of `AccordionPrimitive.Item.Props` (from `@base-ui/react/accordion`).

## AccordionTrigger

It takes the props of `AccordionPrimitive.Trigger.Props` (from `@base-ui/react/accordion`).

## AccordionContent

It takes the props of `AccordionPrimitive.Panel.Props` (from `@base-ui/react/accordion`).
