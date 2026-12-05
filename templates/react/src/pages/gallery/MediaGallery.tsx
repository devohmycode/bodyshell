// The gallery's media sections: the transport bar over a short melody made in
// the page (no media file needed), the same bar before any media has loaded,
// and the keyboard shortcuts with their sheet and their commands in the
// palette.
import { useMemo, useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { type CommandGroup, CommandPalette } from "../../components/ui/command-palette.tsx";
import { mediaShortcuts } from "../../components/ui/lib/media-shortcuts.ts";
import { useElementClock } from "../../components/ui/lib/use-media-clock.ts";
import { MediaShortcuts } from "../../components/ui/media-shortcuts.tsx";
import { TransportBar } from "../../components/ui/transport-bar.tsx";
import { useI18n } from "../../i18n/index.ts";
import { Caption, Row, Section } from "./parts.tsx";

let melody: string | undefined;

/** Twelve seconds of a C major scale, two notes a second, as a WAV file made once. */
function melodyUrl(): string {
  if (melody !== undefined) return melody;
  const rate = 22_050;
  const notes = [262, 294, 330, 349, 392, 440, 494, 523];
  const samples = new Int16Array(rate * 12);
  for (let index = 0; index < samples.length; index++) {
    const time = index / rate;
    const note = notes[Math.floor(time * 2) % notes.length] ?? 440;
    const within = (time * 2) % 1;
    const envelope = Math.min(1, within * 40) * (1 - within);
    samples[index] = Math.round(Math.sin(2 * Math.PI * note * time) * envelope * 0.3 * 32_767);
  }
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const text = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index++) view.setUint8(offset + index, value.charCodeAt(index));
  };
  // The 44-byte header of a WAV file: mono, 16-bit PCM.
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVE");
  text(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  new Int16Array(bytes, 44).set(samples);
  melody = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  return melody;
}

export function MediaGallery() {
  const { t } = useI18n();
  const [element, setElement] = useState<HTMLAudioElement | null>(null);
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const [sheet, setSheet] = useState(false);
  const [palette, setPalette] = useState(false);
  const clock = useElementClock(element);
  const shortcuts = useMemo(() => (clock === null ? [] : mediaShortcuts(clock, t.ui.shortcuts)), [clock, t]);
  const commands: CommandGroup[] = [
    { label: t.gallery.media, items: shortcuts.map(({ id, label, keys }) => ({ id, label, shortcut: keys })) },
  ];
  return (
    <>
      <Section title="Transport bar">
        {/* @bodyshell-example transport-bar */}
        {/* The clock follows an <audio> or <video> element: useElementClock makes it. */}
        <audio ref={setElement} src={melodyUrl()} preload="auto" />
        <TransportBar clock={clock} labels={t.ui.transport} />
        {/* @bodyshell-example-end */}
        <Caption>While the length is unknown, the time controls stay disabled</Caption>
        <TransportBar clock={null} labels={t.ui.transport} />
      </Section>
      <Section title="Keyboard shortcuts">
        {/* @bodyshell-example media-shortcuts */}
        <div
          ref={setArea}
          role="group"
          aria-label="Player"
          tabIndex={0}
          className="grid gap-3 rounded-lg border border-dashed p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <p className="text-sm text-muted-foreground">
            Click here, then: Space plays, J and L move ten seconds, I and O set a loop, ? lists every key.
          </p>
          <TransportBar clock={clock} labels={t.ui.transport} />
          <Row>
            <Button variant="outline" onClick={() => setSheet(true)}>
              Shortcuts
            </Button>
            <Button variant="outline" onClick={() => setPalette(true)}>
              Commands
            </Button>
          </Row>
          <MediaShortcuts clock={clock} target={area} labels={t.ui.shortcuts} open={sheet} onOpenChange={setSheet} />
          <CommandPalette
            groups={commands}
            open={palette}
            onOpenChange={setPalette}
            onSelect={(id) => shortcuts.find((entry) => entry.id === id)?.run()}
            labels={t.ui.commandPalette}
          />
        </div>
        {/* @bodyshell-example-end */}
      </Section>
    </>
  );
}
