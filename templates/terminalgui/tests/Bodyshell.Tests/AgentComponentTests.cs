using Bodyshell.Agents;
using Bodyshell.Localization;
using Terminal.Gui.Input;

namespace Bodyshell.Tests;

/// <summary>The Agent page's eleven components, each drawn alone on a simulated terminal, with Unicode and ASCII symbols.</summary>
public sealed class AgentComponentTests : IDisposable
{
    // The components draw in the language of the interface, which a test of the whole app may have left in French.
    private readonly Language _language = I18n.Current;

    public AgentComponentTests() => I18n.Current = Language.English;

    public void Dispose() => I18n.Current = _language;

    private static readonly DiffData Rename = new(
        "src/settings.rs",
        [
            new DiffLine(DiffKind.Context, 12, "pub struct Settings {"),
            new DiffLine(DiffKind.Remove, 13, "    pub theme: String,"),
            new DiffLine(DiffKind.Add, 13, "    pub theme: Theme,"),
            new DiffLine(DiffKind.Context, 14, "    pub language: String,"),
        ]);

    private static readonly PlanTask[] Tasks =
    [
        new PlanTask("Read the module", TaskState.Done),
        new PlanTask("Rename it", TaskState.Running),
        new PlanTask("Run the tests", TaskState.Waiting),
    ];

    private static string Row(string[] screen, int row) => screen[row].TrimEnd();

    [Theory]
    [InlineData(false, "▍")]
    [InlineData(true, "_")]
    public void Streaming_text_wraps_and_carries_its_mark_while_it_comes(bool ascii, string mark)
    {
        using ComponentHost<StreamingText> host = new(theme => new StreamingText(theme, "Text that arrives in pieces", streaming: true), width: 20, height: 4, ascii: ascii);
        string[] screen = host.Screen();
        Assert.Equal("Text that arrives in", Row(screen, 0));
        Assert.Equal("pieces" + mark, Row(screen, 1));
        Assert.Equal(host.Theme.Page.Accent, host.AttributeAt(6, 1));
        Assert.Equal(host.Theme.Page.Text, host.AttributeAt(0, 1));

        host.View.Show("Text that arrives in pieces.", streaming: false);
        Assert.Equal("pieces.", Row(host.Screen(), 1));
    }

    [Theory]
    [InlineData(false, "…")]
    [InlineData(true, "...")]
    public void A_code_block_names_its_language_and_numbers_its_lines(bool ascii, string ellipsis)
    {
        CodeData code = new("rust", "pub enum Theme {\n    System, Dark, Light, and a line much too long to fit\n}\n");
        using ComponentHost<CodeBlock> host = new(theme => new CodeBlock(theme, code), width: 30, height: 6, ascii: ascii);
        string[] screen = host.Screen();
        Assert.Equal("rust", Row(screen, 0));
        Assert.Equal("1  pub enum Theme {", Row(screen, 1));
        Assert.Equal(30, Row(screen, 2).Length);
        Assert.EndsWith(ellipsis, Row(screen, 2));
        Assert.Equal("3  }", Row(screen, 3));
        Assert.Equal("", Row(screen, 4));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(0, 1));

        // with a most, the first lines, then how many more
        using ComponentHost<CodeBlock> cut = new(theme => new CodeBlock(theme, new CodeData("", "a\nb\nc\nd"), most: 2), width: 30, height: 4, ascii: ascii);
        string[] rows = cut.Screen();
        Assert.Equal("1  a", Row(rows, 0));
        Assert.Equal("2  b", Row(rows, 1));
        Assert.Equal($"{ellipsis} 2 more lines", Row(rows, 2));
    }

    [Fact]
    public void A_diff_shows_its_path_its_counts_and_its_signed_lines()
    {
        using ComponentHost<Diff> host = new(theme => new Diff(theme, Rename), width: 40, height: 6);
        string[] screen = host.Screen();
        Assert.Equal("src/settings.rs  +1 -1", Row(screen, 0));
        Assert.Equal("12   pub struct Settings {", Row(screen, 1));
        Assert.Equal("13 -     pub theme: String,", Row(screen, 2));
        Assert.Equal("13 +     pub theme: Theme,", Row(screen, 3));
        Assert.Equal("14       pub language: String,", Row(screen, 4));
        // the signs carry the meaning; the colours repeat it
        Assert.Equal(host.Theme.Page.Success, host.AttributeAt(17, 0));
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(20, 0));
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(3, 2));
        Assert.Equal(host.Theme.Page.Success, host.AttributeAt(3, 3));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(0, 1));

        // without colours, the signs still say it
        using ComponentHost<Diff> plain = new(theme => new Diff(theme, Rename), width: 40, height: 6, ascii: true, depth: Platform.ColorDepth.NoColor);
        Assert.Equal("13 +     pub theme: Theme,", Row(plain.Screen(), 3));
    }

    [Theory]
    [InlineData(false, "✓", "●", "○")]
    [InlineData(true, "+", "*", "o")]
    public void A_plan_counts_what_is_done_and_marks_each_task(bool ascii, string done, string running, string waiting)
    {
        using ComponentHost<Plan> host = new(theme => new Plan(theme, Tasks), width: 30, height: 5, ascii: ascii);
        string[] screen = host.Screen();
        Assert.Equal("Plan 1/3", Row(screen, 0));
        Assert.Equal($"  {done} Read the module", Row(screen, 1));
        Assert.Equal($"  {running} Rename it", Row(screen, 2));
        Assert.Equal($"  {waiting} Run the tests", Row(screen, 3));
        Assert.Equal(host.Theme.Page.Success, host.AttributeAt(2, 1));
        Assert.Equal(host.Theme.Page.Accent, host.AttributeAt(2, 2));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(2, 3));
    }

    [Theory]
    [InlineData(false, "…", "▸", "▾")]
    [InlineData(true, "...", ">", "v")]
    public void Reasoning_counts_its_seconds_then_folds(bool ascii, string ellipsis, string folded, string unfolded)
    {
        ReasoningBlock thinking = new("The field is read in two places.", TimeSpan.Zero);
        using ComponentHost<Reasoning> host = new(theme => new Reasoning(theme, thinking, elapsed: 3), width: 40, height: 4, ascii: ascii);
        string[] screen = host.Screen();
        Assert.Equal($"Thinking{ellipsis} 3 s", Row(screen, 0));
        Assert.Equal("  The field is read in two places.", Row(screen, 1));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(0, 0));

        host.View.Show(thinking with { Seconds = 4 }, 0, selected: false);
        screen = host.Screen();
        Assert.Equal($"{folded} Thought for 4 s", Row(screen, 0));
        Assert.Equal("", Row(screen, 1));

        host.View.Show(thinking with { Seconds = 4, Folded = false }, 0, selected: true);
        screen = host.Screen();
        Assert.Equal($"{unfolded} Thought for 4 s", Row(screen, 0));
        Assert.Equal("  The field is read in two places.", Row(screen, 1));
        // chosen in the conversation, its header stands out from edge to edge
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(39, 0));
    }

    [Theory]
    [InlineData(false, "✓", "…")]
    [InlineData(true, "+", "...")]
    public void A_tool_call_is_one_line_that_unfolds(bool ascii, string done, string ellipsis)
    {
        ToolBlock read = new("read", "read_file", "src/settings.rs", State: TaskState.Done, Seconds: 0.2);
        using ComponentHost<ToolCall> host = new(theme => new ToolCall(theme, read), width: 60, height: 16, ascii: ascii);
        // the duration on the right edge
        Assert.Equal($"{done} read_file  src/settings.rs{new string(' ', 27)}0.2 s", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Success, host.AttributeAt(0, 0));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(59, 0));

        // a diff's counts after the summary, the approval's answer before the duration
        ToolBlock edit = new("edit", "edit_file", "src/settings.rs", State: TaskState.Done, Result: new DiffResult(Rename), Seconds: 0.1,
            Approval: new ApprovalRequest("edit_file", "src/settings.rs  +1 -1", Risk.Low, Decision.Once));
        string dot = ascii ? "-" : "·";
        host.View.Show(edit, selected: false);
        Assert.Equal($"{done} edit_file  src/settings.rs  +1 -1     allowed once {dot} 0.1 s", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Success, host.AttributeAt(30, 0));
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(33, 0));

        // unfolded: its arguments and its result
        host.View.Show(edit with { Arguments = "path: src/settings.rs", Folded = false }, selected: false);
        string[] screen = host.Screen();
        Assert.Equal("    path: src/settings.rs", Row(screen, 1));
        Assert.Equal("    src/settings.rs", Row(screen, 2));
        Assert.Equal("    13 +     pub theme: Theme,", Row(screen, 5));

        // a long result shows twelve lines, then how many more
        string output = string.Join('\n', Enumerable.Range(1, 20).Select(i => $"line {i}"));
        host.View.Show(read with { Result = new TextResult(output), Folded = false }, selected: false);
        screen = host.Screen();
        Assert.Equal("    line 12", Row(screen, 12));
        Assert.Equal($"    {ellipsis} 8 more lines", Row(screen, 13));

        // too narrow: the summary gives way first, the counts stay whole
        using ComponentHost<ToolCall> narrow = new(theme => new ToolCall(theme, edit with { Approval = null, Seconds = null, State = TaskState.Running }), width: 30, height: 2, ascii: ascii);
        string line = Row(narrow.Screen(), 0);
        Assert.EndsWith($"{ellipsis}  +1 -1", line);
        Assert.Equal(30, line.Length);
    }

    [Fact]
    public void An_approval_card_asks_and_answers_with_its_keys()
    {
        List<Decision> answers = [];
        ApprovalRequest request = new("edit_file", "src/settings.rs  +1 -1", Risk.Low);
        using ComponentHost<Approval> host = new(theme =>
        {
            Approval card = new(theme, request) { CanFocus = true };
            card.Answered += answers.Add;
            return card;
        }, width: 60, height: 5);
        string[] screen = host.Screen();
        Assert.Equal("┌ Allow edit_file? ───────────────────── low risk ─┐", Row(screen, 0));
        Assert.Equal("│ src/settings.rs  +1 -1                           │", Row(screen, 1));
        Assert.Equal("│ [ Allow once ]  [ Always allow ]  [ Deny ]       │", Row(screen, 2));
        Assert.Equal("└──────────────────────────────────────────────────┘", Row(screen, 3));
        Assert.Equal(host.Theme.Page.Warning, host.AttributeAt(0, 0));
        // the focused choice is drawn as a selection
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 2));
        Assert.Equal(host.Theme.Page.Text, host.AttributeAt(18, 2));

        host.Press(Key.CursorRight);
        Assert.Equal(1, host.View.Choice);
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(18, 2));
        host.Type("l");
        host.Press(Key.CursorRight);
        Assert.Equal(2, host.View.Choice);
        host.Press(Key.CursorLeft, Key.Enter);
        host.Type("y");
        host.Type("a");
        host.Type("n");
        Assert.Equal([Decision.Always, Decision.Once, Decision.Always, Decision.Deny], answers);
    }

    [Fact]
    public void An_approval_card_shows_a_high_risk_in_the_danger_colour_and_in_ascii()
    {
        ApprovalRequest request = new("run_tests", "cargo test", Risk.High);
        using ComponentHost<Approval> host = new(theme => new Approval(theme, request), width: 60, height: 5, ascii: true);
        string[] screen = host.Screen();
        Assert.Equal("+ Allow run_tests? -------------------- high risk -+", Row(screen, 0));
        Assert.Equal("| cargo test                                       |", Row(screen, 1));
        Assert.Equal("+--------------------------------------------------+", Row(screen, 3));
        int column = screen[0].IndexOf("high risk", StringComparison.Ordinal);
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(column, 0));
        // not focused: the choice under the pointer is in the accent
        Assert.Equal(host.Theme.Page.Accent, host.AttributeAt(2, 2));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public void A_message_says_who_speaks_and_indents_its_blocks(bool ascii)
    {
        Turn turn = new(Who.Assistant,
        [
            new ReasoningBlock("Hmm.", TimeSpan.Zero, Seconds: 4),
            new TextBlock("It is an enum:\n```rust\npub enum Theme {\n```\nDone."),
            new PlanBlock(Tasks),
            new ToolBlock("read", "read_file", "src/settings.rs", State: TaskState.Done, Seconds: 0.2),
            new NoteBlock(NoteKind.Stopped),
        ]);
        using ComponentHost<Message> host = new(theme => new Message(theme, turn), width: 56, height: 16, ascii: ascii);
        string[] screen = host.Screen();
        Assert.Equal("Assistant", Row(screen, 0));
        Assert.Equal(host.Theme.Page.Bold, host.AttributeAt(0, 0));
        Assert.Equal($"  {(ascii ? ">" : "▸")} Thought for 4 s", Row(screen, 1));
        Assert.Equal("  It is an enum:", Row(screen, 2));
        Assert.Equal("    rust", Row(screen, 3));
        Assert.Equal("    1  pub enum Theme {", Row(screen, 4));
        Assert.Equal("  Done.", Row(screen, 5));
        Assert.Equal("  Plan 1/3", Row(screen, 6));
        Assert.StartsWith($"  {(ascii ? "+" : "✓")} read_file  src/settings.rs", Row(screen, 10));
        Assert.Equal("  Stopped.", Row(screen, 11));

        using ComponentHost<Message> you = new(theme => new Message(theme, new Turn(Who.User, [new TextBlock("Rename the settings module.")])), width: 56, height: 3, ascii: ascii);
        Assert.Equal("You", Row(you.Screen(), 0));
        Assert.Equal("  Rename the settings module.", Row(you.Screen(), 1));
        Assert.Equal(you.Theme.Page.Accent, you.AttributeAt(0, 0));
    }

    [Theory]
    [InlineData(false, "↓")]
    [InlineData(true, "v")]
    public void The_conversation_follows_the_latest_line_lets_go_and_comes_back(bool ascii, string more)
    {
        Chat chat = new();
        for (int i = 1; i <= 6; i++)
        {
            chat = Events.Apply(chat, new TurnStarted(i % 2 == 1 ? Who.User : Who.Assistant, $"Line {i}"), TimeSpan.Zero);
        }

        using ComponentHost<Conversation> host = new(theme => new Conversation(theme) { Rows = 6 }, width: 30, height: 6, ascii: ascii);
        Conversation conversation = host.View;
        conversation.Show(chat, TimeSpan.Zero);
        // six turns of two rows, a blank row between them: 17 rows, the last six in view
        Assert.Equal(17, conversation.Total);
        Assert.Equal(11, conversation.Top);
        Assert.True(conversation.Following);
        Assert.Equal("  Line 6", Row(host.Screen(), 5));

        host.Press(Key.PageUp);
        Assert.False(conversation.Following);
        Assert.Equal(6, conversation.Top);
        chat = Events.Apply(chat, new TurnStarted(Who.User, "Line 7"), TimeSpan.Zero);
        conversation.Show(chat, TimeSpan.Zero);
        Assert.Equal(6, conversation.Top);
        Assert.True(conversation.Unseen);
        Assert.EndsWith($"{more} new", Row(host.Screen(), 5));

        host.Press(Key.End);
        Assert.True(conversation.Following);
        Assert.False(conversation.Unseen);
        Assert.Equal(conversation.Total - 6, conversation.Top);
        Assert.Equal("  Line 7", Row(host.Screen(), 5));

        // PgDn down to the bottom follows again
        host.Press(Key.PageUp, Key.PageUp, Key.PageDown, Key.PageDown, Key.PageDown);
        Assert.True(conversation.Following);
    }

    [Fact]
    public void The_conversation_chooses_among_the_blocks_that_fold()
    {
        Chat chat = new();
        foreach (AgentEvent e in new AgentEvent[]
        {
            new TurnStarted(Who.User, "Go"), new ReasoningPiece("Hmm."), new ReasoningEnded(), new ToolStarted("a", "read_file", "a.rs"),
            new ToolEnded("a", TaskState.Done, new TextResult("a"), 0.1), new ToolStarted("b", "edit_file", "b.rs"), new TurnDone(),
        })
        {
            chat = Events.Apply(chat, e, TimeSpan.Zero);
        }

        List<(int, int)> folded = [];
        using ComponentHost<Conversation> host = new(theme =>
        {
            Conversation view = new(theme) { Rows = 8 };
            view.Folded += folded.Add;
            return view;
        }, width: 40, height: 8);
        host.View.Show(chat, TimeSpan.Zero);
        // with the focus, the latest block is chosen first
        Assert.Equal((1, 2), host.View.Selected);
        Assert.Equal(host.Theme.Page.Selected(true), host.AttributeAt(2, 6));
        host.Press(Key.CursorUp);
        host.Type("k");
        host.Type("k");
        Assert.Equal((1, 0), host.View.Selected);
        host.Type("j");
        host.Press(Key.Enter);
        host.Press(Key.Space);
        Assert.Equal([(1, 1), (1, 1)], folded);
    }

    [Theory]
    [InlineData(false, "…")]
    [InlineData(true, "...")]
    public void The_composer_writes_sends_and_waits_while_the_agent_answers(bool ascii, string ellipsis)
    {
        List<string> sent = [];
        int stopped = 0;
        using ComponentHost<Composer> host = new(theme =>
        {
            Composer composer = new(theme, "Write a message");
            composer.Submitted += sent.Add;
            composer.Stopped += () => stopped++;
            return composer;
        }, width: 20, height: 6, ascii: ascii);
        Composer composer = host.View;
        Assert.Equal("> Write a message", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Accent, host.AttributeAt(0, 0));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(4, 0));

        // q and ? are text here; Enter with nothing written sends nothing
        host.Press(Key.Enter);
        host.Type("q?1 Hello");
        Assert.Equal("q?1 Hello", composer.Draft);
        Assert.Equal("> q?1 Hello", Row(host.Screen(), 0));
        host.Press(Key.Backspace, Key.CursorLeft, Key.Delete);
        Assert.Equal("q?1 Hel", composer.Draft);

        // Ctrl+J adds a line, the composer grows to five rows then scrolls
        host.Press(Key.J.WithCtrl);
        host.Type("second");
        Assert.Equal(2, composer.RowsFor(20));
        Assert.Equal("  second", Row(host.Screen(), 1));
        composer.Draft = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen";
        Assert.Equal(Composer.MostLines, composer.RowsFor(20));
        host.Press(Key.Enter);
        Assert.Equal(["one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen"], sent);

        // ↑ in an empty composer brings back the last message
        composer.Draft = string.Empty;
        composer.Recall = "First";
        host.Press(Key.CursorUp);
        Assert.Equal("First", composer.Draft);

        // while the agent answers: no text, a notice, and Esc stops
        composer.Draft = string.Empty;
        composer.Busy = true;
        composer.Notice = $"Waiting for your answer{ellipsis}";
        host.Type("abc");
        Assert.Equal(string.Empty, composer.Draft);
        Assert.StartsWith("> Waiting for you", Row(host.Screen(), 0));
        Assert.EndsWith(ellipsis, Row(host.Screen(), 0));
        host.Press(Key.Esc);
        Assert.Equal(1, stopped);
    }

    [Theory]
    [InlineData(false, "·")]
    [InlineData(true, "-")]
    public void The_status_line_names_the_model_the_context_and_the_state(bool ascii, string dot)
    {
        using ComponentHost<StatusLine> host = new(theme => new StatusLine(theme, "demo-model", 12_400, 200_000, AgentStatus.Approval), width: 60, height: 2, ascii: ascii);
        Assert.Equal($"demo-model {dot} 12.4k / 200k (6%) {dot} waiting for approval", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Muted, host.AttributeAt(13, 0));

        host.View.Show("demo-model", 160_000, 200_000, AgentStatus.Writing);
        Assert.Equal($"demo-model {dot} 160k / 200k (80%) {dot} writing{(ascii ? "..." : "…")}", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Warning, host.AttributeAt(13, 0));

        host.View.Show("demo-model", 190_000, 200_000, AgentStatus.Error);
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(13, 0));
        Assert.EndsWith("error", Row(host.Screen(), 0));
        Assert.Equal(host.Theme.Page.Danger, host.AttributeAt(Row(host.Screen(), 0).Length - 1, 0));
    }

    [Fact]
    public void The_marks_have_their_ascii_fallbacks()
    {
        Assert.Equal(["○", "●", "✓", "✗", "–"], Enum.GetValues<TaskState>().Select(AgentMarks.Unicode.Of));
        Assert.Equal(["o", "*", "+", "x", "-"], Enum.GetValues<TaskState>().Select(AgentMarks.Ascii.Of));
        Assert.Equal(("▸", "▾", "▍", "↓"), (AgentMarks.Unicode.Folded, AgentMarks.Unicode.Unfolded, AgentMarks.Unicode.Streaming, AgentMarks.Unicode.More));
        Assert.Equal((">", "v", "_", "v"), (AgentMarks.Ascii.Folded, AgentMarks.Ascii.Unfolded, AgentMarks.Ascii.Streaming, AgentMarks.Ascii.More));
        Assert.All(new[] { AgentMarks.Ascii.Waiting, AgentMarks.Ascii.Failed, AgentMarks.Ascii.Cancelled }, mark => Assert.True(mark.All(char.IsAscii)));
    }
}
