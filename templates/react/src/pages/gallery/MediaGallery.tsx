// The gallery's media sections: the transport bar over a short melody made in
// the page (no media file needed), the same bar before any media has loaded,
// the keyboard shortcuts with their sheet and their commands in the palette,
// and the timeline over the same melody, then with a hundred clips.
import { useMemo, useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { type CommandGroup, CommandPalette } from "../../components/ui/command-palette.tsx";
import { mediaShortcuts } from "../../components/ui/lib/media-shortcuts.ts";
import {
  applyProposal,
  createTimelineStore,
  insertClips,
  type TimelineProject,
  type TimelineProposal,
} from "../../components/ui/lib/timeline.ts";
import { useElementClock } from "../../components/ui/lib/use-media-clock.ts";
import { MediaShortcuts } from "../../components/ui/media-shortcuts.tsx";
import { Timeline } from "../../components/ui/timeline.tsx";
import { TransportBar } from "../../components/ui/transport-bar.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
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

type Texts = Messages["gallery"]["mediaDemo"];

/** Three tracks over the twelve seconds of the melody. */
function demoProject(texts: Texts): TimelineProject {
  const { tracks, clips } = texts;
  return {
    tracks: [
      { id: "titles", label: tracks.titles, kind: "text" },
      { id: "video", label: tracks.video, kind: "video" },
      { id: "music", label: tracks.music, kind: "audio" },
    ],
    clips: [
      { id: "title", trackId: "titles", label: clips.title, startMs: 0, durationMs: 2500 },
      { id: "credits", trackId: "titles", label: clips.credits, startMs: 9500, durationMs: 2500 },
      { id: "wide", trackId: "video", label: clips.wide, startMs: 0, durationMs: 4000, sourceDurationMs: 6000 },
      {
        id: "close",
        trackId: "video",
        label: clips.close,
        startMs: 4000,
        durationMs: 5000,
        sourceStartMs: 1000,
        sourceDurationMs: 8000,
      },
      { id: "melody", trackId: "music", label: clips.melody, startMs: 0, durationMs: 12_000, sourceDurationMs: 12_000 },
    ],
  };
}

/** What an agent could propose: a shorter close-up, a logo over it, and no credits. */
function tighten(texts: Texts): TimelineProposal {
  return {
    id: "tighten",
    label: texts.tighten,
    clips: [
      {
        id: "close",
        trackId: "video",
        label: texts.clips.close,
        startMs: 4000,
        durationMs: 4000,
        sourceStartMs: 1500,
        sourceDurationMs: 8000,
      },
      { id: "logo", trackId: "titles", label: texts.clips.logo, startMs: 4000, durationMs: 2000 },
    ],
    removed: ["credits"],
  };
}

/** A hundred clips on four tracks, to try zoom and scrolling under load. */
function crowdedProject(texts: Texts): TimelineProject {
  const kinds = ["video", "video", "audio", "text"] as const;
  const tracks = kinds.map((kind, row) => ({ id: `t${row + 1}`, label: texts.track(row + 1), kind }));
  const clips = tracks.flatMap((track, row) =>
    Array.from({ length: 25 }, (_, index) => ({
      id: `${track.id}-${index + 1}`,
      trackId: track.id,
      label: texts.clip(row + 1, index + 1),
      startMs: index * 4000 + row * 500,
      durationMs: 3000 + ((index * 7 + row) % 4) * 250,
    })),
  );
  return { tracks, clips };
}

export function MediaGallery() {
  const { t } = useI18n();
  const texts = t.gallery.mediaDemo;
  const [element, setElement] = useState<HTMLAudioElement | null>(null);
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  const [sheet, setSheet] = useState(false);
  const [palette, setPalette] = useState(false);
  const clock = useElementClock(element);
  // The projects are named in the language in use: a new language starts them over.
  const timeline = useMemo(() => createTimelineStore(demoProject(texts)), [texts]);
  const crowded = useMemo(() => createTimelineStore(crowdedProject(texts)), [texts]);
  const [proposal, setProposal] = useState<TimelineProposal | null>(null);
  const shortcuts = useMemo(() => (clock === null ? [] : mediaShortcuts(clock, t.ui.shortcuts)), [clock, t]);
  const commands: CommandGroup[] = [
    { label: t.gallery.media, items: shortcuts.map(({ id, label, keys }) => ({ id, label, shortcut: keys })) },
  ];
  return (
    <>
      <Section title={texts.sections.transport}>
        {/* @bodyshell-example transport-bar */}
        {/* The clock follows an <audio> or <video> element: useElementClock makes it. */}
        <audio ref={setElement} src={melodyUrl()} preload="auto" />
        <TransportBar clock={clock} labels={t.ui.transport} />
        {/* @bodyshell-example-end */}
        <Caption>{texts.unknownLength}</Caption>
        <TransportBar clock={null} labels={t.ui.transport} />
      </Section>
      <Section title={texts.sections.shortcuts}>
        {/* @bodyshell-example media-shortcuts */}
        <div
          ref={setArea}
          role="group"
          aria-label={texts.player}
          tabIndex={0}
          className="grid gap-3 rounded-lg border border-dashed p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <p className="text-sm text-muted-foreground">{texts.keysHint}</p>
          <TransportBar clock={clock} labels={t.ui.transport} />
          <Row>
            <Button variant="outline" onClick={() => setSheet(true)}>
              {texts.shortcuts}
            </Button>
            <Button variant="outline" onClick={() => setPalette(true)}>
              {texts.commands}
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
      <Section title={texts.sections.timeline}>
        {/* @bodyshell-example timeline */}
        {/* Drag, trim at the edges, split with S; Ctrl and the wheel zoom. Files dropped on a track become clips. */}
        <TransportBar clock={clock} labels={t.ui.transport} />
        <Timeline
          store={timeline}
          clock={clock}
          labels={t.ui.timeline}
          proposal={proposal}
          onDropFiles={(files, at) =>
            timeline.apply(
              insertClips(
                timeline.getState().project,
                files.map((file, index) => ({
                  id: file.name,
                  trackId: at.trackId,
                  label: file.name,
                  startMs: at.timeMs + index * 3000,
                  durationMs: 3000,
                })),
              ),
              texts.insert,
            )
          }
        />
        <Row>
          <Button variant="outline" disabled={proposal !== null} onClick={() => setProposal(tighten(texts))}>
            {texts.propose}
          </Button>
          <Button
            variant="outline"
            disabled={proposal === null}
            onClick={() => {
              if (
                proposal !== null &&
                timeline.apply(applyProposal(timeline.getState().project, proposal), proposal.label).ok
              )
                setProposal(null);
            }}
          >
            {texts.accept}
          </Button>
          <Button variant="outline" disabled={proposal === null} onClick={() => setProposal(null)}>
            {texts.discard}
          </Button>
        </Row>
        {/* @bodyshell-example-end */}
        <Caption>{texts.crowded}</Caption>
        <Timeline store={crowded} labels={t.ui.timeline} />
      </Section>
    </>
  );
}
