// The gallery's generation sections: the composer with its models, its
// parameters and its presets, and the queue of jobs it feeds. Every model runs
// on the offline adapter, which goes through every state without a provider or
// a key. The jobs are kept in the browser: reload the page while one runs and
// it resumes.
import { useEffect, useState } from "react";

import { Button } from "../../components/ui/button.tsx";
import { GenerationComposer } from "../../components/ui/generation-composer.tsx";
import { GenerationParams } from "../../components/ui/generation-params.tsx";
import { CameraPresets, type StyleOption, StylePresets } from "../../components/ui/generation-presets.tsx";
import { createJobQueue, GenerationQueue, offlineAdapter, useJobs } from "../../components/ui/generation-queue.tsx";
import {
  defaultSettings,
  fitSettings,
  type GenerationModel,
  type GenerationSettings,
  takes,
} from "../../components/ui/lib/generation.ts";
import { type GenerationRequest, isTerminal } from "../../components/ui/lib/jobs.ts";
import {
  isSending,
  type ReferenceMode,
  type ReferenceRole,
  type ReferenceSet,
  withReferences,
} from "../../components/ui/lib/references.ts";
import { ModelPicker } from "../../components/ui/model-picker.tsx";
import { REFERENCE_DRAG_TYPE, type ReferenceImage, ReferenceSlots } from "../../components/ui/reference-slots.tsx";
import { Switch } from "../../components/ui/switch.tsx";
import { type Messages, useI18n } from "../../i18n/index.ts";
import { JOBS_KEY } from "../../preferences.ts";
import { Caption, Row, Section } from "./parts.tsx";

type Texts = Messages["gallery"]["generateDemo"];

/** A catalogue of made-up models, all run by the offline adapter; their names stay as they are in every language. */
const studioVideo = (texts: Texts): GenerationModel => ({
  id: "studio-video",
  label: "Studio Video",
  provider: texts.provider,
  adapter: "offline",
  description: texts.models.studioVideo,
  modes: ["text-to-video", "image-to-video"],
  aspectRatios: ["16:9", "9:16", "1:1"],
  resolutions: ["720p", "1080p"],
  durations: [4, 6, 8],
  seed: true,
  frameRates: [24, 30],
  camera: true,
  references: ["start", "end", "character", "style", "subject"],
  maxPromptLength: 400,
  pricing: { amount: 12, unit: "credits", per: "second", resolutionFactors: { "1080p": 2 } },
});

const modelsOf = (texts: Texts): ReadonlyArray<GenerationModel> => [
  studioVideo(texts),
  {
    id: "studio-video-fast",
    label: "Studio Video Fast",
    provider: texts.provider,
    adapter: "offline",
    description: texts.models.fast,
    modes: ["text-to-video"],
    aspectRatios: ["16:9", "9:16"],
    resolutions: ["480p", "720p"],
    durations: [4, 5],
    references: ["start"],
    pricing: { amount: 4, unit: "credits", per: "second" },
  },
  {
    id: "legacy-video",
    label: "Legacy Video",
    provider: texts.provider,
    adapter: "offline",
    status: "deprecated",
    modes: ["text-to-video"],
    aspectRatios: ["16:9"],
    durations: [5, 10],
    pricing: { amount: 8, unit: "credits", per: "second" },
  },
  {
    id: "cinema-video",
    label: "Cinema Video",
    provider: texts.provider,
    adapter: "offline",
    status: "paid",
    modes: ["text-to-video"],
    durations: [8, 15],
  },
  {
    id: "retired-video",
    label: "Retired Video",
    provider: texts.provider,
    adapter: "offline",
    status: "unavailable",
    modes: ["text-to-video"],
  },
  {
    id: "studio-image",
    label: "Studio Image",
    provider: texts.provider,
    adapter: "offline",
    description: texts.models.studioImage,
    modes: ["text-to-image", "image-to-image"],
    aspectRatios: ["21:9", "16:9", "4:3", "1:1", "3:4", "9:16"],
    maxCount: 4,
    seed: true,
    styles: true,
    references: ["character", "style", "subject"],
    pricing: { amount: 1, unit: "credits", per: "output" },
  },
  {
    id: "studio-voice",
    label: "Studio Voice",
    provider: texts.provider,
    adapter: "offline",
    modes: ["text-to-speech"],
    pricing: { amount: 0.5, unit: "credits", per: "output" },
  },
];

const stylesOf = (texts: Texts["styles"]): ReadonlyArray<StyleOption> => [
  { id: "watercolour", label: texts.watercolour },
  { id: "film-noir", label: texts.filmNoir },
  { id: "grain", label: texts.grain },
  { id: "pastel", label: texts.pastel },
  { id: "neon", label: texts.neon },
];

const imageOf = (texts: Texts["prompts"]): GenerationRequest => ({
  kind: "image",
  modelId: "offline-image",
  prompt: texts.image,
  params: { aspect_ratio: "1:1" },
});
const videoOf = (texts: Texts["prompts"]): GenerationRequest => ({
  kind: "video",
  modelId: "offline-video",
  prompt: texts.video,
  params: { aspect_ratio: "16:9" },
});
const speechOf = (texts: Texts["prompts"]): GenerationRequest => ({
  kind: "speech",
  modelId: "offline-voice",
  prompt: texts.speech,
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** A drawing to drag into a slot, as a gallery of results would give one. */
function sample(hue: number, wide: boolean): string {
  const [width, height] = wide ? [160, 90] : [120, 120];
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="hsl(${hue} 50% 40%)"/>` +
    `<circle cx="${width * 0.7}" cy="${height * 0.35}" r="${height * 0.12}" fill="hsl(${(hue + 40) % 360} 70% 70%)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const PICTURES = { harbour: sample(200, true), lantern: sample(20, false), portrait: sample(280, false) } as const;

// The face check below looks for "portrait" in a name: the portrait's name holds it in every language.
const samplesOf = (names: Texts["samples"]): ReadonlyArray<ReferenceImage> => [
  { url: PICTURES.harbour, name: names.harbour, type: "image/svg+xml" },
  { url: PICTURES.lantern, name: names.lantern, type: "image/svg+xml" },
  { url: PICTURES.portrait, name: names.portrait, type: "image/svg+xml" },
];

export function GenerateGallery() {
  const { t } = useI18n();
  const texts = t.gallery.generateDemo;
  const models = modelsOf(texts);
  const imageJob = imageOf(texts.prompts);
  const videoJob = videoOf(texts.prompts);
  // In an app, the adapters of fal, Replicate or ElevenLabs run where the keys are; the page
  // reaches them with bridgeAdapter.
  const [queue] = useState(() =>
    createJobQueue({
      adapters: [offlineAdapter()],
      ...(typeof localStorage === "undefined" ? {} : { storage: localStorage }),
      key: JOBS_KEY,
    }),
  );
  useEffect(() => {
    queue.resume();
    return () => queue.dispose();
  }, [queue]);
  const jobs = useJobs(queue);
  const [settings, setSettings] = useState<GenerationSettings>(() => ({
    ...defaultSettings(studioVideo(texts)),
    prompt: texts.prompts.start,
  }));
  const [refuse, setRefuse] = useState(false);
  const [references, setReferences] = useState<ReferenceSet>([]);
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>("images");
  const [sent, setSent] = useState<string | null>(null);
  const model = models.find((candidate) => candidate.id === settings.modelId);
  const last = jobs.find((job) => job.id === sent);
  const refusal = last?.snapshot.state === "blocked" ? last.snapshot.error : undefined;
  const errors: Readonly<Partial<Record<string, string>>> = t.ui.generationQueue.errors;
  const blocked =
    refusal === undefined ? null : ((refusal.code === undefined ? undefined : errors[refusal.code]) ?? refusal.message);
  const paramLabels = { ...t.ui.generationParams, number: t.ui.number };

  /** An image made for a slot by the offline adapter: its job goes through the queue. */
  const generateReference = (role: ReferenceRole) =>
    new Promise<ReferenceImage>((resolve, reject) => {
      const frame = role === "start" || role === "end";
      const id = queue.submit(
        {
          kind: "image",
          modelId: "offline-image",
          prompt: `${t.ui.referenceSlots.roles[role]}: ${settings.prompt}`,
          params: { aspect_ratio: frame ? "16:9" : "1:1" },
        },
        "offline",
      );
      const leave = queue.subscribe(() => {
        const job = queue.getJobs().find((candidate) => candidate.id === id);
        if (job === undefined || !isTerminal(job.snapshot.state)) return;
        leave();
        const output = job.snapshot.outputs?.[0];
        if (job.snapshot.state === "succeeded" && output !== undefined) {
          resolve({
            url: output.url,
            name: `${role}.svg`,
            ...(output.mediaType === undefined ? {} : { type: output.mediaType }),
          });
        } else reject(new Error(job.snapshot.error?.message ?? job.snapshot.state));
      });
    });

  return (
    <>
      <Section title={texts.sections.composer}>
        {/* @bodyshell-example generation-composer */}
        <GenerationComposer
          models={models}
          settings={settings}
          onSettingsChange={setSettings}
          onGenerate={(request, chosen) => {
            const guided = withReferences(request, references, referenceMode, chosen.references ?? []);
            const sentRequest = refuse ? { ...guided, params: { ...guided.params, outcome: "blocked" } } : guided;
            setSent(
              queue.submit(
                sentRequest,
                chosen.adapter,
                chosen.expectedMs === undefined ? {} : { expectedMs: chosen.expectedMs },
              ),
            );
          }}
          busy={isSending(references, referenceMode)}
          onImprove={async (prompt) => {
            await wait(600);
            return texts.improve(prompt.trim());
          }}
          blocked={blocked}
          balance={{ amount: 150, unit: "credits" }}
          labels={t.ui.generationComposer}
          modelLabels={t.ui.modelPicker}
          paramLabels={paramLabels}
        />
        {/* @bodyshell-example-end */}
        <Row>
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={refuse} onCheckedChange={setRefuse} />
            {texts.refuse}
          </label>
        </Row>
        <Caption>{texts.balance}</Caption>
      </Section>
      <Section title={texts.sections.references}>
        {/* @bodyshell-example reference-slots */}
        <ReferenceSlots
          value={references}
          onValueChange={setReferences}
          mode={referenceMode}
          onModeChange={setReferenceMode}
          roles={model?.references ?? []}
          model={model?.label ?? ""}
          rules={{ accept: ["image/*"], maxSize: 5 * 1024 * 1024, noFaces: ["start", "end"] }}
          detectFace={async (image) => {
            await wait(500);
            return /portrait|face|selfie/i.test(image.name);
          }}
          onGenerate={generateReference}
          labels={t.ui.referenceSlots}
        />
        {/* @bodyshell-example-end */}
        <Caption>{texts.drag}</Caption>
        <Row>
          {samplesOf(texts.samples).map((image) => (
            <img
              key={image.name}
              src={image.url}
              alt={image.name}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData(REFERENCE_DRAG_TYPE, JSON.stringify(image));
                event.dataTransfer.setData("text/uri-list", image.url);
                event.dataTransfer.effectAllowed = "copy";
              }}
              className="h-14 cursor-grab rounded-md border"
            />
          ))}
        </Row>
        <Caption>{texts.ready}</Caption>
      </Section>
      <Section title={texts.sections.models}>
        {/* @bodyshell-example model-picker */}
        <ModelPicker
          models={models}
          value={settings.modelId}
          onValueChange={(id) => {
            const chosen = models.find((candidate) => candidate.id === id);
            if (chosen !== undefined) setSettings((current) => fitSettings(current, chosen).settings);
          }}
          labels={t.ui.modelPicker}
        />
        {/* @bodyshell-example-end */}
        <Caption>{texts.catalogue}</Caption>
      </Section>
      {model !== undefined && (
        <Section title={texts.sections.params}>
          {/* @bodyshell-example generation-params */}
          <GenerationParams
            model={model}
            settings={settings}
            onChange={(change) => setSettings((current) => ({ ...current, ...change }))}
            labels={paramLabels}
          />
          {/* @bodyshell-example-end */}
          <Caption>{texts.greyed(model.label)}</Caption>
        </Section>
      )}
      {model !== undefined && (
        <Section title={texts.sections.presets}>
          {/* @bodyshell-example generation-presets */}
          <CameraPresets
            value={settings.camera}
            onValueChange={(camera) => setSettings((current) => ({ ...current, camera }))}
            disabled={!takes(model, "camera")}
            labels={t.ui.cameraPresets}
          />
          <StylePresets
            options={stylesOf(texts.styles)}
            value={settings.styles}
            onValueChange={(styles) => setSettings((current) => ({ ...current, styles }))}
            disabled={!takes(model, "styles")}
            labels={t.ui.stylePresets}
            sortLabels={t.ui.sortable}
          />
          {/* @bodyshell-example-end */}
          <Caption>{texts.pairs}</Caption>
        </Section>
      )}
      <Section title={texts.sections.queue}>
        {/* @bodyshell-example generation-queue */}
        <Row>
          <Button variant="outline" onClick={() => queue.submit(imageJob, "offline")}>
            {texts.jobs.image}
          </Button>
          <Button variant="outline" onClick={() => queue.submit(videoJob, "offline")}>
            {texts.jobs.video}
          </Button>
          <Button variant="outline" onClick={() => queue.submit(speechOf(texts.prompts), "offline")}>
            {texts.jobs.speech}
          </Button>
          <Button
            variant="outline"
            onClick={() => queue.submit({ ...videoJob, params: { ...videoJob.params, outcome: "failed" } }, "offline")}
          >
            {texts.jobs.fails}
          </Button>
          <Button
            variant="outline"
            onClick={() => queue.submit({ ...imageJob, params: { ...imageJob.params, outcome: "blocked" } }, "offline")}
          >
            {texts.jobs.blocked}
          </Button>
          <Button variant="outline" onClick={() => queue.create(imageJob, "offline")}>
            {texts.jobs.draft}
          </Button>
        </Row>
        <GenerationQueue queue={queue} labels={t.ui.generationQueue} />
        {/* @bodyshell-example-end */}
        <Caption>{texts.reload}</Caption>
      </Section>
    </>
  );
}
