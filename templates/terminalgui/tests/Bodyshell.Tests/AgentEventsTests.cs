using Bodyshell.Agents;
using Bodyshell.Localization;

namespace Bodyshell.Tests;

/// <summary>
/// The Agent page's conversation as data: each event through <see cref="Events.Apply"/>, with no clock and no terminal;
/// then the demo, played on a clock the test moves by hand.
/// </summary>
public class AgentEventsTests
{
    private static readonly TimeSpan Zero = TimeSpan.Zero;

    private static TimeSpan Seconds(double seconds) => TimeSpan.FromSeconds(seconds);

    private static Chat Play(params AgentEvent[] events) => Play(new Chat { Limit = 200_000 }, events);

    private static Chat Play(Chat chat, params AgentEvent[] events) => events.Aggregate(chat, (c, e) => Events.Apply(c, e, Zero));

    private static IReadOnlyList<Block> Last(Chat chat) => chat.Turns[^1].Blocks;

    private static ToolBlock Tool(Chat chat, string id) => chat.Turns[^1].Blocks.OfType<ToolBlock>().Single(tool => tool.Id == id);

    [Fact]
    public void A_message_starts_a_turn()
    {
        Chat chat = Play(new TurnStarted(Who.User, "Hello"));
        Turn turn = Assert.Single(chat.Turns);
        Assert.Equal(Who.User, turn.Who);
        Assert.Equal(new TextBlock("Hello"), Assert.Single(turn.Blocks));
        Assert.Equal(AgentStatus.Thinking, chat.Status);
        Assert.True(chat.Busy);
        Assert.Equal(1, chat.Version);

        // the agent's first event opens its own turn
        chat = Play(chat, new TextPiece("Hi"));
        Assert.Equal([Who.User, Who.Assistant], chat.Turns.Select(t => t.Who));
    }

    [Fact]
    public void Reasoning_grows_then_folds_with_how_long_it_took()
    {
        Chat chat = Events.Apply(new Chat(), new ReasoningPiece("The field is read "), Seconds(1));
        chat = Events.Apply(chat, new ReasoningPiece("in two places."), Seconds(2));
        ReasoningBlock reasoning = Assert.IsType<ReasoningBlock>(Assert.Single(Last(chat)));
        Assert.Equal("The field is read in two places.", reasoning.Text);
        Assert.True(reasoning.Running);
        Assert.Equal(AgentStatus.Thinking, chat.Status);

        chat = Events.Apply(chat, new ReasoningEnded(), Seconds(5.2));
        reasoning = Assert.IsType<ReasoningBlock>(Assert.Single(Last(chat)));
        Assert.Equal(4, reasoning.Seconds);
        Assert.True(reasoning.Folded);
    }

    [Fact]
    public void Text_grows_and_ends_a_reasoning_still_running()
    {
        Chat chat = Events.Apply(new Chat(), new ReasoningPiece("Hmm."), Seconds(0));
        chat = Events.Apply(chat, new TextPiece("I'll "), Seconds(3));
        chat = Events.Apply(chat, new TextPiece("do it."), Seconds(3));
        Assert.Equal(3, Assert.IsType<ReasoningBlock>(Last(chat)[0]).Seconds);
        Assert.Equal(new TextBlock("I'll do it.", Streaming: true), Last(chat)[1]);
        Assert.Equal(AgentStatus.Writing, chat.Status);

        // the next block stops the text from streaming
        chat = Play(chat, new ToolStarted("t", "read_file", "a.txt"));
        Assert.False(Assert.IsType<TextBlock>(Last(chat)[1]).Streaming);
    }

    [Fact]
    public void The_plan_is_replaced_where_it_stands()
    {
        Chat chat = Play(
            new PlanSet([new PlanTask("Read", TaskState.Running), new PlanTask("Write", TaskState.Waiting)]),
            new TextPiece("Reading."),
            new PlanSet([new PlanTask("Read", TaskState.Done), new PlanTask("Write", TaskState.Running)]));
        PlanBlock plan = Assert.IsType<PlanBlock>(Last(chat)[0]);
        Assert.Equal([TaskState.Done, TaskState.Running], plan.Tasks.Select(task => task.State));
        Assert.Equal(1, plan.Done);
        Assert.Equal(2, Last(chat).Count);
    }

    [Fact]
    public void A_tool_call_starts_running_and_ends_with_its_result()
    {
        Chat chat = Play(new ToolStarted("t1", "read_file", "src/settings.rs", "path: src/settings.rs"));
        Assert.Equal(TaskState.Running, Tool(chat, "t1").State);
        Assert.Equal(AgentStatus.Tool, chat.Status);

        DiffData diff = new("a.rs", [new DiffLine(DiffKind.Remove, 1, "old"), new DiffLine(DiffKind.Add, 1, "new"), new DiffLine(DiffKind.Add, 2, "more")]);
        chat = Play(chat, new ToolEnded("t1", TaskState.Done, new DiffResult(diff), 0.2));
        ToolBlock tool = Tool(chat, "t1");
        Assert.Equal(TaskState.Done, tool.State);
        Assert.Equal(0.2, tool.Seconds);
        Assert.Equal((2, 1), (diff.Added, diff.Removed));
        Assert.Equal(AgentStatus.Thinking, chat.Status);

        // an unknown call changes nothing
        Assert.Equal(chat with { Version = chat.Version + 1 }, Play(chat, new ToolEnded("nope", TaskState.Failed, null, 1)));
    }

    [Fact]
    public void An_approval_waits_then_takes_the_answer()
    {
        Chat chat = Play(new ApprovalAsked("t2", "edit_file", "src/settings.rs  +1 -1", Risk.Low));
        ToolBlock tool = Tool(chat, "t2");
        Assert.True(tool.Asking);
        Assert.Equal(TaskState.Waiting, tool.State);
        Assert.Equal(AgentStatus.Approval, chat.Status);
        Assert.Same(tool, chat.Asking());
        Assert.DoesNotContain((0, 0), chat.Foldable());

        chat = Play(chat, new ApprovalAnswered("t2", Decision.Once), new ToolStarted("t2", "edit_file", "src/settings.rs"));
        tool = Tool(chat, "t2");
        Assert.Equal(Decision.Once, tool.Approval!.Answer);
        Assert.Equal(TaskState.Running, tool.State);
        Assert.Null(chat.Asking());
        Assert.Empty(chat.Always);
    }

    [Fact]
    public void Deny_cancels_the_call()
    {
        Chat chat = Play(new ApprovalAsked("t2", "edit_file", "a.rs", Risk.High), new ApprovalAnswered("t2", Decision.Deny));
        ToolBlock tool = Tool(chat, "t2");
        Assert.Equal(TaskState.Cancelled, tool.State);
        Assert.Equal(Decision.Deny, tool.Approval!.Answer);
        Assert.Equal(AgentStatus.Thinking, chat.Status);
    }

    [Fact]
    public void Always_allow_spares_the_next_question()
    {
        Chat chat = Play(new ApprovalAsked("t2", "edit_file", "a.rs", Risk.Low), new ApprovalAnswered("t2", Decision.Always), new TurnDone());
        Assert.Contains("edit_file", chat.Always);

        chat = Play(chat, new TurnStarted(Who.User, "Again"), new ApprovalAsked("t4", "edit_file", "b.rs", Risk.Low));
        Assert.Null(chat.Asking());
        Assert.Equal(Decision.Always, Tool(chat, "t4").Approval!.Answer);
        Assert.Equal(AgentStatus.Tool, chat.Status);

        // another tool still asks
        chat = Play(chat, new ApprovalAsked("t5", "run_tests", "cargo test", Risk.Medium));
        Assert.Equal("t5", chat.Asking()!.Id);
    }

    [Fact]
    public void Usage_moves_the_meter()
    {
        Chat chat = Play(new UsageSet(12_400, 200_000));
        Assert.Equal((12_400, 200_000), (chat.Used, chat.Limit));
    }

    [Fact]
    public void Done_ends_the_turn()
    {
        Chat chat = Play(new TurnStarted(Who.User, "Hi"), new TextPiece("Hello"), new TurnDone());
        Assert.Equal(AgentStatus.Ready, chat.Status);
        Assert.False(chat.Busy);
        Assert.False(Assert.IsType<TextBlock>(Assert.Single(Last(chat))).Streaming);
    }

    [Fact]
    public void Stopped_cancels_what_runs_and_what_waits()
    {
        Chat chat = Play(
            new PlanSet([new PlanTask("Read", TaskState.Done), new PlanTask("Write", TaskState.Running)]),
            new ToolStarted("t1", "run_tests", "cargo test"),
            new ApprovalAsked("t2", "edit_file", "a.rs", Risk.Low),
            new TurnStopped());
        Assert.Equal(AgentStatus.Stopped, chat.Status);
        Assert.False(chat.Busy);
        Assert.Equal(TaskState.Cancelled, Tool(chat, "t1").State);
        Assert.Equal(TaskState.Cancelled, Tool(chat, "t2").State);
        Assert.Equal([TaskState.Done, TaskState.Cancelled], Assert.IsType<PlanBlock>(Last(chat)[0]).Tasks.Select(task => task.State));
        Assert.Equal(new NoteBlock(NoteKind.Stopped), Last(chat)[^1]);
        Assert.Null(chat.Asking());
    }

    [Fact]
    public void An_error_ends_the_turn_with_its_message()
    {
        Chat chat = Play(new ToolStarted("t1", "run_tests", "cargo test"), new TurnFailed("network down"));
        Assert.Equal(AgentStatus.Error, chat.Status);
        Assert.Equal(TaskState.Failed, Tool(chat, "t1").State);
        Assert.Equal(new NoteBlock(NoteKind.Error, "network down"), Last(chat)[^1]);
    }

    [Fact]
    public void Blocks_fold_and_unfold()
    {
        Chat chat = Events.Apply(new Chat(), new ReasoningPiece("Hmm."), Zero);
        // a reasoning still running does not fold yet
        Assert.Empty(chat.Foldable());
        chat = Play(chat, new ReasoningEnded(), new TextPiece("Ok."), new ToolStarted("t1", "read_file", "a.rs"));
        Assert.Equal([(0, 0), (0, 2)], chat.Foldable());

        Chat open = chat.Toggled((0, 2));
        Assert.False(Tool(open, "t1").Folded);
        Assert.True(Tool(open.Toggled((0, 2)), "t1").Folded);
        Assert.False(Assert.IsType<ReasoningBlock>(chat.Toggled((0, 0)).Turns[0].Blocks[0]).Folded);
        // a text does not fold, and a place out of the conversation changes nothing
        Assert.Same(chat, chat.Toggled((3, 0)));
        Assert.Equal(chat.Turns[0].Blocks[1], chat.Toggled((0, 1)).Turns[0].Blocks[1]);
    }

    [Fact]
    public void A_text_is_cut_at_its_fences_of_code()
    {
        IReadOnlyList<AgentText.Segment> parts = AgentText.SplitFences("It is an enum:\n```rust\npub enum Theme {\n    Dark,\n}\n```\nThat's all.");
        Assert.Equal(3, parts.Count);
        Assert.Equal(new AgentText.Segment(false, "It is an enum:"), parts[0]);
        Assert.Equal(new AgentText.Segment(true, "pub enum Theme {\n    Dark,\n}", "rust"), parts[1]);
        Assert.Equal(new AgentText.Segment(false, "That's all."), parts[2]);

        // a fence still open is code still arriving
        AgentText.Segment open = Assert.Single(AgentText.SplitFences("```py\nprint(1)"));
        Assert.True(open.Code);
        Assert.False(open.Closed);
    }

    [Fact]
    public void Durations_and_counts_of_tokens_are_written_in_the_language_of_the_interface()
    {
        Language before = I18n.Current;
        try
        {
            I18n.Current = Language.English;
            Assert.Equal("0.2 s", AgentText.Seconds(0.2));
            Assert.Equal("12 s", AgentText.Seconds(12.3));
            Assert.Equal("950", AgentText.Tokens(950));
            Assert.Equal("12.4k", AgentText.Tokens(12_400));
            Assert.Equal("200k", AgentText.Tokens(200_000));
            Assert.Equal("… 8 more lines", AgentText.MoreLines("…", 8));
            Assert.Equal("... 1 more line", AgentText.MoreLines("...", 1));
            I18n.Current = Language.French;
            Assert.Equal("3,4 s", AgentText.Seconds(3.4));
            Assert.Equal("12,4k", AgentText.Tokens(12_400));
            Assert.Equal("… 8 lignes de plus", AgentText.MoreLines("…", 8));
        }
        finally
        {
            I18n.Current = before;
        }
    }

    [Fact]
    public void The_demo_plays_its_script_and_waits_for_the_approval()
    {
        ManualClock clock = new();
        AgentSession session = new(new DemoAgent(clock), clock);
        Assert.Equal((0, 200_000), (session.Chat.Used, session.Chat.Limit));
        Assert.True(session.Send("Rename the settings module and update its tests."));
        Assert.False(session.Send("Another one"));
        clock.Advance(Seconds(2));
        Assert.Equal(AgentStatus.Thinking, session.Chat.Status);

        clock.Advance(Seconds(60));
        Chat chat = session.Chat;
        Assert.Equal(AgentStatus.Approval, chat.Status);
        Assert.Equal("edit", chat.Asking()!.Id);
        Assert.Equal(4, Assert.IsType<ReasoningBlock>(Last(chat)[0]).Seconds);
        Assert.Equal("I'll rename the module, then run the tests.", Assert.IsType<TextBlock>(Last(chat)[1]).Text);
        Assert.Equal(TaskState.Done, Tool(chat, "read").State);
        Assert.Equal(12_400, chat.Used);
        Assert.Equal(0, clock.Waiting);

        session.Answer("edit", Decision.Once);
        clock.Advance(Seconds(60));
        chat = session.Chat;
        Assert.Equal(AgentStatus.Ready, chat.Status);
        Assert.Equal(TaskState.Done, Tool(chat, "tests").State);
        Assert.EndsWith("the 12 tests pass.", Assert.IsType<TextBlock>(Last(chat)[^1]).Text);
        Assert.Equal(["Rename the settings module and update its tests."], session.History);
    }

    [Fact]
    public void Deny_makes_the_demo_close_the_turn()
    {
        ManualClock clock = new();
        AgentSession session = new(new DemoAgent(clock), clock);
        session.Send("Rename it");
        clock.Advance(Seconds(60));
        session.Answer("edit", Decision.Deny);
        clock.Advance(Seconds(60));
        Chat chat = session.Chat;
        Assert.Equal(AgentStatus.Ready, chat.Status);
        Assert.Equal(TaskState.Cancelled, Tool(chat, "edit").State);
        Assert.Equal([TaskState.Done, TaskState.Cancelled, TaskState.Cancelled], Last(chat).OfType<PlanBlock>().Single().Tasks.Select(task => task.State));
        Assert.DoesNotContain(Last(chat), block => block is ToolBlock { Id: "tests" });
    }

    [Fact]
    public void Stop_drops_the_rest_of_the_script()
    {
        ManualClock clock = new();
        AgentSession session = new(new DemoAgent(clock), clock);
        session.Send("Rename it");
        clock.Advance(Seconds(5.5));
        session.Stop();
        Assert.Equal(AgentStatus.Stopped, session.Chat.Status);
        int version = session.Chat.Version;
        clock.Advance(Seconds(60));
        Assert.Equal(version, session.Chat.Version);
        Assert.Equal(new NoteBlock(NoteKind.Stopped), Last(session.Chat)[^1]);
        // and the next message plays again
        Assert.True(session.Send("Show me the new type."));
    }

    [Fact]
    public void The_second_exchange_runs_the_same_tool_without_asking_once_always_allowed()
    {
        ManualClock clock = new();
        AgentSession session = new(new DemoAgent(clock), clock);
        session.Send("Rename it");
        clock.Advance(Seconds(60));
        session.Answer("edit", Decision.Always);
        clock.Advance(Seconds(60));
        session.Send("Show me the new type.");
        for (int i = 0; i < 40; i++)
        {
            clock.Advance(Seconds(0.5));
            Assert.Null(session.Chat.Asking());
        }

        Chat chat = session.Chat;
        Assert.Equal(AgentStatus.Ready, chat.Status);
        ToolBlock tool = Assert.Single(Last(chat).OfType<ToolBlock>());
        Assert.Equal(("edit_file", Decision.Always, TaskState.Done), (tool.Name, tool.Approval!.Answer!.Value, tool.State));
        Assert.Contains(Last(chat), block => block is TextBlock text && text.Text.Contains("```rust", StringComparison.Ordinal));
    }
}
