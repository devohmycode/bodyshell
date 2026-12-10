# Todo list

An agent's plan as a list of tasks: waiting, under way, done or dropped. A ring in the header fills as tasks are done, and the list folds once they all are. After the Todo List of beUI (MIT), on this folder's collapsible.

- **Module:** `agents` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/todo-list`, or `npx create-bodyshell add todo-list` in a project made by create-bodyshell
- **Import:** `import { TodoList } from "@/components/ui/bodyshell/todo-list"`
- **Brings along:** `collapsible`, `progress`

## Example

```tsx
<TodoList title={texts.progression.planTitle} items={todos} labels={todoLabels} />
```

From [`templates/react/src/pages/gallery/AgentsGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/AgentsGallery.tsx#L393), where it builds and runs; the names it uses without defining them come from that page.

## TodoList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `items` | `ReadonlyArray<TodoItem>` | required |  |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` | `true` |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `collapseOnComplete` | `boolean` | `true` | Folds the list once every task is done or dropped. |
| `maxHeight` | `number` | `248` | Height, in pixels, from which the list scrolls. |
| `labels` | `{ /** The header's count: "2 of 5". */ readonly progress: (completed: number, total: numb…` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TodoItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `status` | `TodoStatus` |  |
| `detail?` | `string` | A second, quiet line: what the task is at. |

### TodoStatus

`"pending" | "in-progress" | "completed" | "cancelled"`

## Texts

Its `labels` property takes `progress`, `status`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
