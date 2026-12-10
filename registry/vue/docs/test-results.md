# Test results

A test run by the agent: how many tests passed, failed, were skipped or are running, a bar in the same shares, then each suite, which folds open to its tests. A suite with a failure starts open, and a failed test shows its error. After the Test Results of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/test-results`, or `npx create-bodyshell add test-results` in a project made by create-bodyshell
- **Import:** `import TestResults from '@/components/ui/bodyshell/TestResults.vue'`

## Example

```vue
<TestResults :suites="suites" :duration="t('gallery.agents.seconds', { value: n(1.42) })" />
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L420), where it builds and runs; the names it uses without defining them come from that page.

## TestResults

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `suites` | `TestSuite[]` | required |  |
| `duration` | `string` |  | How long the run took, written out: "2.4 s". |

## Types

The same file exports them.

### TestStatus

`'passed' | 'failed' | 'skipped' | 'running'`

### TestCase

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `status` | `TestStatus` |  |
| `duration?` | `string` | How long it took, written out: "12 ms". |
| `error?` | `string` | Why it failed: the assertion's message, the trace. |

### TestSuite

| Field | Type | Description |
| --- | --- | --- |
| `name` | `string` |  |
| `tests` | `TestCase[]` |  |

## Texts

It reads the vue-i18n keys `agents.tests.counts.…`, `agents.tests.score`, `agents.tests.states.…`, `agents.tests.summary`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
