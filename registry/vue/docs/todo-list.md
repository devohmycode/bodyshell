# Todo list

An agent's plan as a list of tasks: waiting, under way, done or dropped. The header counts the tasks done and fills a bar, and the list folds once they all are (with `collapseOnComplete`). After the Todo List of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/todo-list`, or `npx create-bodyshell add todo-list` in a project made by create-bodyshell
- **Import:** `import TodoList from '@/components/ui/bodyshell/TodoList.vue'`

## Example

```vue
<TodoList :title="t('gallery.agents.thinking.todoTitle')" :items="todos" />
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L307), where it builds and runs; the names it uses without defining them come from that page.

## TodoList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `items` | `TodoItem[]` | required |  |
| `collapseOnComplete` | `boolean` |  | Folds the list once every task is done. |
| `maxHeight` | `string` | `'248px'` | Any CSS length from which the list scrolls. |

## Types

The same file exports them.

### TodoStatus

`'pending' | 'in-progress' | 'completed' | 'cancelled'`

### TodoItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `text` | `string` |  |
| `status` | `TodoStatus` |  |

## Texts

It reads the vue-i18n keys `agents.todo.count`, `agents.todo.states.…`, `agents.todo.title`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
