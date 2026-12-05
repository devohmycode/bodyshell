using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// The marks of the Agent page, in Unicode and in ASCII: one set for the state of a task and of a tool call, and the
/// marks of folding, of text still arriving and of more below.
/// </summary>
public sealed record AgentMarks
{
    public required string Waiting { get; init; }

    public required string Running { get; init; }

    public required string Done { get; init; }

    public required string Failed { get; init; }

    public required string Cancelled { get; init; }

    /// <summary>A block that unfolds.</summary>
    public required string Folded { get; init; }

    public required string Unfolded { get; init; }

    /// <summary>At the end of text still arriving.</summary>
    public required string Streaming { get; init; }

    /// <summary>Before "new", when something arrived below the part on screen.</summary>
    public required string More { get; init; }

    public static AgentMarks Unicode { get; } = new()
    {
        Waiting = "○",
        Running = "●",
        Done = "✓",
        Failed = "✗",
        Cancelled = "–",
        Folded = "▸",
        Unfolded = "▾",
        Streaming = "▍",
        More = "↓",
    };

    public static AgentMarks Ascii { get; } = new()
    {
        Waiting = "o",
        Running = "*",
        Done = "+",
        Failed = "x",
        Cancelled = "-",
        Folded = ">",
        Unfolded = "v",
        Streaming = "_",
        More = "v",
    };

    /// <summary>The marks that go with the theme's symbols.</summary>
    public static AgentMarks For(Theme theme) => ReferenceEquals(theme.Symbols, Symbols.Ascii) ? Ascii : Unicode;

    /// <summary>The mark of a state.</summary>
    public string Of(TaskState state) => state switch
    {
        TaskState.Waiting => Waiting,
        TaskState.Running => Running,
        TaskState.Done => Done,
        TaskState.Failed => Failed,
        _ => Cancelled,
    };

    /// <summary>The colour of a state's mark: waiting and cancelled muted, running in the accent, done green, failed red.</summary>
    public static Attribute Tone(Theme.Ground ground, TaskState state) => state switch
    {
        TaskState.Running => ground.Accent,
        TaskState.Done => ground.Success,
        TaskState.Failed => ground.Danger,
        _ => ground.Muted,
    };
}
