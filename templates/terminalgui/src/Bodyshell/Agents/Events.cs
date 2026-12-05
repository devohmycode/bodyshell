namespace Bodyshell.Agents;

/// <summary>
/// What an agent sends while it answers; the page adds <see cref="ApprovalAnswered"/>, the person's answer.
/// <list type="table">
/// <item><term><see cref="TurnStarted"/> (who, text)</term><description>a turn starts</description></item>
/// <item><term><see cref="ReasoningPiece"/> (text), <see cref="ReasoningEnded"/></term><description>the reasoning grows; then it folds, with how long it took</description></item>
/// <item><term><see cref="TextPiece"/> (text)</term><description>the answer grows</description></item>
/// <item><term><see cref="PlanSet"/> (tasks)</term><description>the plan is replaced where it stands</description></item>
/// <item><term><see cref="ToolStarted"/> (id, name, summary, arguments)</term><description>a tool call appears, running</description></item>
/// <item><term><see cref="ApprovalAsked"/> (id, tool, touches, risk)</term><description>the agent waits for an answer (none when the tool is always allowed)</description></item>
/// <item><term><see cref="ToolEnded"/> (id, state, result, seconds)</term><description>the call takes its final state; its result is a text, a diff or code</description></item>
/// <item><term><see cref="UsageSet"/> (used, limit)</term><description>the context meter moves</description></item>
/// <item><term><see cref="TurnDone"/>, <see cref="TurnStopped"/>, <see cref="TurnFailed"/> (message)</term><description>the turn ends and the composer takes text again</description></item>
/// </list>
/// </summary>
public abstract record AgentEvent;

public sealed record TurnStarted(Who Who, string Text = "") : AgentEvent;

public sealed record ReasoningPiece(string Text) : AgentEvent;

public sealed record ReasoningEnded : AgentEvent;

public sealed record TextPiece(string Text) : AgentEvent;

public sealed record PlanSet(IReadOnlyList<PlanTask> Tasks) : AgentEvent;

public sealed record ToolStarted(string Id, string Name, string Summary, string Arguments = "") : AgentEvent;

public sealed record ApprovalAsked(string Id, string Tool, string Touches, Risk Risk) : AgentEvent;

/// <summary>The person's answer to an approval: the page sends it, not the agent.</summary>
public sealed record ApprovalAnswered(string Id, Decision Decision) : AgentEvent;

public sealed record ToolEnded(string Id, TaskState State, ToolResult? Result, double Seconds) : AgentEvent;

public sealed record UsageSet(int Used, int Limit) : AgentEvent;

public sealed record TurnDone : AgentEvent;

public sealed record TurnStopped : AgentEvent;

public sealed record TurnFailed(string Message) : AgentEvent;

/// <summary>
/// The one function that changes the conversation: <see cref="Apply"/>. It is pure: the time an event came is one of
/// its arguments, so that the tests feed it events and look at the result, with no clock and no terminal.
/// </summary>
public static class Events
{
    /// <summary>The conversation once <paramref name="e"/> has come, at <paramref name="now"/>.</summary>
    public static Chat Apply(Chat chat, AgentEvent e, TimeSpan now) => Next(chat, e, now) with { Version = chat.Version + 1 };

    /// <summary>The list with its item at <paramref name="index"/> replaced.</summary>
    public static IReadOnlyList<T> Replace<T>(IReadOnlyList<T> items, int index, T item)
    {
        T[] copy = [.. items];
        copy[index] = item;
        return copy;
    }

    private static Chat Next(Chat chat, AgentEvent e, TimeSpan now)
    {
        switch (e)
        {
            case TurnStarted started:
            {
                IReadOnlyList<Turn> turns = chat.Turns.Count == 0 ? [] : Replace(chat.Turns, chat.Turns.Count - 1, Settle(chat.Turns[^1], now));
                Turn turn = new(started.Who, started.Text.Length > 0 ? [new TextBlock(started.Text)] : []);
                return chat with { Turns = [.. turns, turn], Status = AgentStatus.Thinking };
            }

            case ReasoningPiece piece:
            {
                chat = Assistant(chat);
                IReadOnlyList<Block> blocks = Blocks(chat);
                blocks = blocks.Count > 0 && blocks[^1] is ReasoningBlock { Running: true } last
                    ? Replace(blocks, blocks.Count - 1, last with { Text = last.Text + piece.Text })
                    : [.. Settle(blocks, now), new ReasoningBlock(piece.Text, now)];
                return WithBlocks(chat, blocks) with { Status = AgentStatus.Thinking };
            }

            case ReasoningEnded:
                return chat.Turns.Count == 0 ? chat : WithBlocks(chat, [.. Blocks(chat).Select(block => EndReasoning(block, now))]);

            case TextPiece piece:
            {
                chat = Assistant(chat);
                IReadOnlyList<Block> blocks = Blocks(chat);
                blocks = blocks.Count > 0 && blocks[^1] is TextBlock { Streaming: true } last
                    ? Replace(blocks, blocks.Count - 1, last with { Text = last.Text + piece.Text })
                    : [.. Settle(blocks, now), new TextBlock(piece.Text, Streaming: true)];
                return WithBlocks(chat, blocks) with { Status = AgentStatus.Writing };
            }

            case PlanSet plan:
            {
                chat = Assistant(chat);
                IReadOnlyList<Block> blocks = Blocks(chat);
                int index = IndexOf(blocks, block => block is PlanBlock);
                return WithBlocks(chat, index < 0 ? [.. Settle(blocks, now), new PlanBlock(plan.Tasks)] : Replace(blocks, index, new PlanBlock(plan.Tasks)));
            }

            case ToolStarted started:
            {
                chat = Assistant(chat);
                IReadOnlyList<Block> blocks = Blocks(chat);
                int index = ToolIndex(blocks, started.Id);
                blocks = index < 0
                    ? [.. Settle(blocks, now), new ToolBlock(started.Id, started.Name, started.Summary, started.Arguments)]
                    : Replace(blocks, index, (ToolBlock)blocks[index] with
                    {
                        Name = started.Name,
                        Summary = started.Summary,
                        Arguments = started.Arguments,
                        State = TaskState.Running,
                    });
                return WithBlocks(chat, blocks) with { Status = AgentStatus.Tool };
            }

            case ApprovalAsked asked:
            {
                chat = Assistant(chat);
                // A tool always allowed is answered at once: no card, no question.
                Decision? answer = chat.Always.Contains(asked.Tool) ? Decision.Always : null;
                ApprovalRequest approval = new(asked.Tool, asked.Touches, asked.Risk, answer);
                IReadOnlyList<Block> blocks = Blocks(chat);
                int index = ToolIndex(blocks, asked.Id);
                blocks = index < 0
                    ? [.. Settle(blocks, now), new ToolBlock(asked.Id, asked.Tool, asked.Touches, State: TaskState.Waiting, Approval: approval)]
                    : Replace(blocks, index, (ToolBlock)blocks[index] with { Approval = approval });
                return WithBlocks(chat, blocks) with { Status = answer is null ? AgentStatus.Approval : AgentStatus.Tool };
            }

            case ApprovalAnswered answered:
            {
                IReadOnlyList<Block> blocks = Blocks(chat);
                int index = ToolIndex(blocks, answered.Id);
                if (index < 0 || blocks[index] is not ToolBlock { Approval: { Answer: null } approval } tool)
                {
                    return chat;
                }

                ToolBlock next = tool with { Approval = approval with { Answer = answered.Decision } };
                if (answered.Decision == Decision.Deny)
                {
                    next = next with { State = TaskState.Cancelled };
                }

                IReadOnlySet<string> always = answered.Decision == Decision.Always
                    ? new HashSet<string>(chat.Always, StringComparer.Ordinal) { approval.Tool }
                    : chat.Always;
                return WithBlocks(chat, Replace(blocks, index, next)) with
                {
                    Always = always,
                    Status = answered.Decision == Decision.Deny ? AgentStatus.Thinking : AgentStatus.Tool,
                };
            }

            case ToolEnded ended:
            {
                IReadOnlyList<Block> blocks = Blocks(chat);
                int index = ToolIndex(blocks, ended.Id);
                if (index < 0)
                {
                    return chat;
                }

                ToolBlock tool = (ToolBlock)blocks[index] with { State = ended.State, Result = ended.Result, Seconds = ended.Seconds };
                return WithBlocks(chat, Replace(blocks, index, tool)) with { Status = chat.Busy ? AgentStatus.Thinking : chat.Status };
            }

            case UsageSet usage:
                return chat with { Used = usage.Used, Limit = usage.Limit };

            case TurnDone:
                return EndTurn(chat, now, AgentStatus.Ready, null, null);

            case TurnStopped:
                return EndTurn(chat, now, AgentStatus.Stopped, TaskState.Cancelled, new NoteBlock(NoteKind.Stopped));

            case TurnFailed failed:
                return EndTurn(chat, now, AgentStatus.Error, TaskState.Failed, new NoteBlock(NoteKind.Error, failed.Message));

            default:
                return chat;
        }
    }

    private static IReadOnlyList<Block> Blocks(Chat chat) => chat.Turns.Count == 0 ? [] : chat.Turns[^1].Blocks;

    private static Chat WithBlocks(Chat chat, IReadOnlyList<Block> blocks) =>
        chat with { Turns = Replace(chat.Turns, chat.Turns.Count - 1, chat.Turns[^1] with { Blocks = blocks }) };

    // The chat whose last turn is the assistant's, starting one when needed.
    private static Chat Assistant(Chat chat) =>
        chat.Turns.Count > 0 && chat.Turns[^1].Who == Who.Assistant ? chat : chat with { Turns = [.. chat.Turns, new Turn(Who.Assistant, [])] };

    private static int IndexOf(IReadOnlyList<Block> blocks, Func<Block, bool> match)
    {
        for (int i = 0; i < blocks.Count; i++)
        {
            if (match(blocks[i]))
            {
                return i;
            }
        }

        return -1;
    }

    private static int ToolIndex(IReadOnlyList<Block> blocks, string id) => IndexOf(blocks, block => block is ToolBlock tool && tool.Id == id);

    // A thought still going ends now, with how long it took.
    private static Block EndReasoning(Block block, TimeSpan now) => block is ReasoningBlock { Running: true } reasoning
        ? reasoning with { Seconds = (int)Math.Round(Math.Max(0, (now - reasoning.Started).TotalSeconds), MidpointRounding.AwayFromZero), Folded = true }
        : block;

    // What was still arriving ends: the text loses its mark, the reasoning folds with its time.
    private static IReadOnlyList<Block> Settle(IReadOnlyList<Block> blocks, TimeSpan now) =>
        [.. blocks.Select(block => block is TextBlock { Streaming: true } text ? text with { Streaming = false } : EndReasoning(block, now))];

    private static Turn Settle(Turn turn, TimeSpan now) => turn with { Blocks = Settle(turn.Blocks, now) };

    // The turn ends: nothing streams, a thought ends, what runs or waits takes `running`, a note may close it.
    private static Chat EndTurn(Chat chat, TimeSpan now, AgentStatus status, TaskState? running, NoteBlock? note)
    {
        if (chat.Turns.Count == 0 || chat.Turns[^1].Who != Who.Assistant)
        {
            return chat with { Status = status };
        }

        List<Block> blocks = [.. Settle(Blocks(chat), now).Select(block => (block, running) switch
        {
            (ToolBlock { State: TaskState.Running or TaskState.Waiting } tool, { } state) => tool with { State = state },
            (PlanBlock plan, { } state) => new PlanBlock([.. plan.Tasks.Select(task => task.State == TaskState.Running ? task with { State = state } : task)]),
            _ => block,
        })];
        if (note is not null)
        {
            blocks.Add(note);
        }

        return WithBlocks(chat, blocks) with { Status = status };
    }
}
