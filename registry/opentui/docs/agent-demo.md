# Agent demo

An AgentSource that plays a sample exchange from a script on the clock (reasoning, a plan, tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/agent-demo.json   # in any @opentui/core 0.9.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/demo.ts`
- the components it uses: [agent-model](agent-model.md)

## Example

From `src/pages/agent.tsx`, line 19:

```tsx
/** The page's session, which the shell keeps around every page: it plays the demo until <AgentOptions> gives a source. */
export const AgentCommands = createContext<{
  lineBreak: RefObject<(() => void) | null>;
  conversation: RefObject<{ selected: string | null; latest(): void } | null>;
} | null>(null);

export function DemoSession({ children }: { children?: ReactNode }) {
  const lineBreak = useRef<(() => void) | null>(null);
  const conversation = useRef<{ selected: string | null; latest(): void } | null>(null);
  return (
    <AgentCommands.Provider value={{ lineBreak, conversation }}>
      <AgentSession source={createDemoSource}>{children}</AgentSession>
    </AgentCommands.Provider>
  );
}
```
