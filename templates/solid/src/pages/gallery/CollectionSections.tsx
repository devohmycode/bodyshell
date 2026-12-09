// The gallery's section for collections: lists to pick items from, one or
// several, and a table whose rows sort by a column and get chosen.
import ArchiveIcon from "lucide-solid/icons/archive";
import FileTextIcon from "lucide-solid/icons/file-text";
import InboxIcon from "lucide-solid/icons/inbox";
import SendIcon from "lucide-solid/icons/send";
import TrashIcon from "lucide-solid/icons/trash";
import { createSignal, Show } from "solid-js";

import { List } from "../../components/ui/list.tsx";
import { Table } from "../../components/ui/table.tsx";
import { language, t } from "../../i18n/index.ts";
import { Caption, Section } from "./parts.tsx";

const FOLDERS = ["inbox", "drafts", "sent", "archive", "trash"] as const;
const FOLDER_ICONS = {
  inbox: InboxIcon,
  drafts: FileTextIcon,
  sent: SendIcon,
  archive: ArchiveIcon,
  trash: TrashIcon,
} as const;
const UNREAD = { inbox: 12, drafts: 3, sent: 0, archive: 248, trash: 0 } as const;

// Sample people and files: names, which no language translates.
const MEMBERS = [
  { name: "Lina Morel", role: "design" },
  { name: "Hugo Bernard", role: "development" },
  { name: "Aya Diallo", role: "product" },
  { name: "Noah Fabre", role: "development" },
  { name: "Inès Robin", role: "support" },
  { name: "Tom Garnier", role: "design" },
] as const;

interface File {
  readonly id: string;
  readonly name: string;
  readonly kind: "text" | "image" | "sheet" | "video" | "document";
  readonly owner: string;
  readonly bytes: number;
}

const FILES: ReadonlyArray<File> = [
  { id: "brief", name: "brief.md", kind: "text", owner: "Lina Morel", bytes: 12_400 },
  { id: "logo", name: "logo.svg", kind: "image", owner: "Tom Garnier", bytes: 48_200 },
  { id: "budget", name: "budget-2027.xlsx", kind: "sheet", owner: "Aya Diallo", bytes: 1_840_000 },
  { id: "demo", name: "demo.mp4", kind: "video", owner: "Hugo Bernard", bytes: 248_000_000 },
  { id: "notes", name: "meeting-notes.md", kind: "text", owner: "Noah Fabre", bytes: 6_100 },
  { id: "cover", name: "cover.png", kind: "image", owner: "Lina Morel", bytes: 2_350_000 },
  { id: "roadmap", name: "roadmap.pdf", kind: "document", owner: "Aya Diallo", bytes: 920_000 },
  { id: "export", name: "export.csv", kind: "sheet", owner: "Inès Robin", bytes: 310_000 },
  { id: "intro", name: "intro.mp4", kind: "video", owner: "Tom Garnier", bytes: 1_265_000_000 },
  { id: "terms", name: "terms.pdf", kind: "document", owner: "Inès Robin", bytes: 184_000 },
];

/** A size in the units of the language in use: "2.4 MB", "2,4 Mo". */
function size(bytes: number): string {
  const [value, unit] =
    bytes >= 1e9
      ? [bytes / 1e9, "gigabyte"]
      : bytes >= 1e6
        ? [bytes / 1e6, "megabyte"]
        : [bytes / 1e3, "kilobyte"];
  return new Intl.NumberFormat(language(), {
    style: "unit",
    unit,
    maximumFractionDigits: 1,
  }).format(value);
}

function Lists() {
  const [opened, setOpened] = createSignal<(typeof FOLDERS)[number]>();
  const [members, setMembers] = createSignal<ReadonlySet<string>>(new Set([MEMBERS[2].name]));
  return (
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="grid content-start gap-2">
        <Caption>{t().gallery.collections.oneList}</Caption>
        {/* @bodyshell-example list */}
        <List
          aria-label={t().gallery.collections.folders}
          defaultValue={["inbox"]}
          options={FOLDERS.map((folder) => ({
            value: folder,
            label: t().gallery.collections.folderNames[folder],
            icon: FOLDER_ICONS[folder],
            detail: UNREAD[folder] === 0 ? undefined : String(UNREAD[folder]),
            disabled: folder === "trash",
          }))}
          onOpen={(folder) => setOpened(folder as (typeof FOLDERS)[number])}
        />
        <p role="status" class="min-h-4 text-xs text-muted-foreground">
          <Show when={opened()} fallback={t().gallery.collections.openHint}>
            {(folder) => (
              <>{t().gallery.collections.opened(t().gallery.collections.folderNames[folder()])}</>
            )}
          </Show>
        </p>
        {/* @bodyshell-example-end */}
      </div>
      <div class="grid content-start gap-2">
        <Caption>{t().gallery.collections.severalList}</Caption>
        <List
          aria-label={t().gallery.collections.members}
          selectionMode="multiple"
          value={members()}
          onChange={setMembers}
          options={MEMBERS.map((member) => ({
            value: member.name,
            label: member.name,
            description: t().gallery.collections.roles[member.role],
          }))}
        />
        <p role="status" class="text-xs text-muted-foreground">
          {t().gallery.collections.chosen(members().size)}
        </p>
      </div>
    </div>
  );
}

function Files() {
  const [chosen, setChosen] = createSignal("budget");
  return (
    <div class="grid gap-2">
      <Caption>{t().gallery.collections.table}</Caption>
      {/* @bodyshell-example table */}
      <Table
        label={t().gallery.collections.files}
        class="max-h-56"
        rows={FILES}
        rowKey="id"
        defaultSort={{ key: "name", direction: "ascending" }}
        defaultSelected={chosen()}
        onSelect={setChosen}
        columns={[
          { key: "name", label: t().gallery.collections.name, sortable: true },
          {
            key: "kind",
            label: t().gallery.collections.kind,
            sortable: true,
            sortValue: (file) => t().gallery.collections.kinds[file.kind],
            cell: (file) => t().gallery.collections.kinds[file.kind],
          },
          { key: "owner", label: t().gallery.collections.owner, sortable: true },
          {
            key: "bytes",
            label: t().gallery.collections.size,
            align: "end",
            sortable: true,
            sortValue: (file) => file.bytes,
            cell: (file) => size(file.bytes),
          },
        ]}
        labels={t().ui.table}
      />
      <p role="status" class="text-xs text-muted-foreground">
        {t().gallery.collections.selected(FILES.find((file) => file.id === chosen())?.name ?? "")}
      </p>
      {/* @bodyshell-example-end */}
    </div>
  );
}

export function CollectionSections() {
  return (
    <Section title={t().gallery.sections.collections}>
      <Lists />
      <Files />
    </Section>
  );
}
