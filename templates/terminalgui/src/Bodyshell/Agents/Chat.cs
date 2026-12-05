namespace Bodyshell.Agents;

/// <summary>Who speaks in a turn.</summary>
public enum Who
{
    User,
    Assistant,
}

/// <summary>The state of a task of the plan and of a tool call; each has its mark (<see cref="AgentMarks"/>).</summary>
public enum TaskState
{
    Waiting,
    Running,
    Done,
    Failed,
    Cancelled,
}

/// <summary>How much a tool call the agent asks for may break.</summary>
public enum Risk
{
    Low,
    Medium,
    High,
}

/// <summary>The person's answer to an approval. Always allow holds until the app closes; it is never saved.</summary>
public enum Decision
{
    Once,
    Always,
    Deny,
}

/// <summary>What the agent is doing, as the status line says it.</summary>
public enum AgentStatus
{
    Ready,
    Thinking,
    Writing,
    Tool,
    Approval,
    Stopped,
    Error,
}

/// <summary>A task of the agent's plan.</summary>
public sealed record PlanTask(string Title, TaskState State);

/// <summary>What a line of a diff is.</summary>
public enum DiffKind
{
    Context,
    Add,
    Remove,
}

/// <summary>A line of a diff: its number in the old file for a removed line, in the new one otherwise.</summary>
public sealed record DiffLine(DiffKind Kind, int Number, string Text);

/// <summary>A change to a file.</summary>
public sealed record DiffData(string Path, IReadOnlyList<DiffLine> Lines)
{
    public int Added => Lines.Count(line => line.Kind == DiffKind.Add);

    public int Removed => Lines.Count(line => line.Kind == DiffKind.Remove);
}

/// <summary>Code, and the name of its language.</summary>
public sealed record CodeData(string Language, string Text);

/// <summary>What a tool call gives back: a text, a diff or code.</summary>
public abstract record ToolResult;

public sealed record TextResult(string Text) : ToolResult;

public sealed record DiffResult(DiffData Diff) : ToolResult;

public sealed record CodeResult(CodeData Code) : ToolResult;

/// <summary>A block of a turn, in the order it came.</summary>
public abstract record Block;

/// <summary>Text of the answer; <paramref name="Streaming"/> while more is still arriving (its end then carries a mark).</summary>
public sealed record TextBlock(string Text, bool Streaming = false) : Block;

/// <summary>The model's reasoning: <see cref="Seconds"/> is how long it took, null while the model still thinks.</summary>
public sealed record ReasoningBlock(string Text, TimeSpan Started, int? Seconds = null, bool Folded = true) : Block
{
    public bool Running => Seconds is null;
}

/// <summary>The agent's plan.</summary>
public sealed record PlanBlock(IReadOnlyList<PlanTask> Tasks) : Block
{
    public int Done => Tasks.Count(task => task.State == TaskState.Done);
}

/// <summary>An approval the agent asked for, and the person's answer once given.</summary>
public sealed record ApprovalRequest(string Tool, string Touches, Risk Risk, Decision? Answer = null);

/// <summary>A tool call: its line, and what it unfolds (its arguments and its result).</summary>
public sealed record ToolBlock(
    string Id,
    string Name,
    string Summary,
    string Arguments = "",
    TaskState State = TaskState.Running,
    ToolResult? Result = null,
    double? Seconds = null,
    ApprovalRequest? Approval = null,
    bool Folded = true) : Block
{
    /// <summary>Whether the call waits for the person's answer: its line is then the approval's card.</summary>
    public bool Asking => Approval is { Answer: null } && State is TaskState.Waiting or TaskState.Running;
}

/// <summary>What closes a turn that did not end well.</summary>
public enum NoteKind
{
    Stopped,
    Error,
}

/// <summary>A note at the end of a turn: it was stopped, or it failed with a message.</summary>
public sealed record NoteBlock(NoteKind Kind, string Message = "") : Block;

/// <summary>One turn: who speaks, and the blocks in the order they came.</summary>
public sealed record Turn(Who Who, IReadOnlyList<Block> Blocks);

/// <summary>
/// The whole conversation, as plain data: the page draws it, and <see cref="Events.Apply"/> gives the next one when an
/// event comes. Nothing in it reads a clock or touches a terminal.
/// </summary>
public sealed record Chat
{
    public IReadOnlyList<Turn> Turns { get; init; } = [];

    public AgentStatus Status { get; init; } = AgentStatus.Ready;

    /// <summary>The tokens of the context used, and how many it holds.</summary>
    public int Used { get; init; }

    public int Limit { get; init; }

    /// <summary>The tools the person always allows, until the app closes (never saved).</summary>
    public IReadOnlySet<string> Always { get; init; } = new HashSet<string>(StringComparer.Ordinal);

    /// <summary>Grows with every event: what the conversation compares to tell that something new came.</summary>
    public int Version { get; init; }

    /// <summary>Whether the agent answers or waits for an approval: the composer takes no text then.</summary>
    public bool Busy => Status is AgentStatus.Thinking or AgentStatus.Writing or AgentStatus.Tool or AgentStatus.Approval;

    /// <summary>The tool call that waits for the person's answer, if one does.</summary>
    public ToolBlock? Asking() =>
        Turns.Count == 0 ? null : Turns[^1].Blocks.OfType<ToolBlock>().FirstOrDefault(tool => tool.Asking);

    /// <summary>
    /// The blocks that fold (a reasoning that ended, a tool call that does not wait for an answer), as (turn, block)
    /// positions, in reading order.
    /// </summary>
    public IReadOnlyList<(int Turn, int Block)> Foldable()
    {
        List<(int, int)> found = [];
        for (int t = 0; t < Turns.Count; t++)
        {
            IReadOnlyList<Block> blocks = Turns[t].Blocks;
            for (int b = 0; b < blocks.Count; b++)
            {
                if (blocks[b] is ReasoningBlock { Running: false } or ToolBlock { Asking: false })
                {
                    found.Add((t, b));
                }
            }
        }

        return found;
    }

    /// <summary>The chat with the block at <paramref name="position"/> unfolded if it was folded, folded otherwise.</summary>
    public Chat Toggled((int Turn, int Block) position)
    {
        (int t, int b) = position;
        if (t < 0 || t >= Turns.Count || b < 0 || b >= Turns[t].Blocks.Count)
        {
            return this;
        }

        Block block = Turns[t].Blocks[b] switch
        {
            ReasoningBlock reasoning => reasoning with { Folded = !reasoning.Folded },
            ToolBlock tool => tool with { Folded = !tool.Folded },
            Block other => other,
        };
        Turn turn = Turns[t] with { Blocks = Events.Replace(Turns[t].Blocks, b, block) };
        return this with { Turns = Events.Replace(Turns, t, turn) };
    }
}
