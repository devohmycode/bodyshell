import { useRef, useState } from "react";
import { Button } from "../../components/ui/button.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";
import { examples, previewMotion } from "./preview-motion.ts";

export function MotionComparison() {
  const labels = useI18n().t.gallery.motionComparison;
  const [shown, setShown] = useState(false);
  const group = useRef<HTMLDivElement>(null);

  function toggle() {
    if (group.current) previewMotion(group.current, !shown);
    setShown(!shown);
  }

  return (
    <Section title={labels.title}>
      <Caption>{labels.hint}</Caption>
      <Row>
        <Button type="button" aria-pressed={shown} onClick={toggle}>
          {labels.toggle}
        </Button>
        <span className="text-sm">{shown ? labels.shown : labels.hidden}</span>
      </Row>
      <div ref={group} className="grid gap-4 sm:grid-cols-3">
        {examples.map((mode) => (
          <div className="grid gap-2 text-sm" key={mode}>
            {labels[mode]}
            <div className="overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div data-preview={mode} className="h-3 origin-left rounded-full bg-primary opacity-0" />
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
