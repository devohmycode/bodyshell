using Bodyshell.Agents;
using Bodyshell.Pages;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Terminal.Gui.Input;

namespace Bodyshell.Tests;

/// <summary>The Agent page in the shell: its drawing, its keys, and the demo played on a clock the test moves by hand.</summary>
public class AgentPageTests
{
    private const string Message = "Rename the settings module and update its tests.";

    // docs/tui-agent.md, the page at 80 × 24 waiting for an approval: the content area (from column 20). The content box
    // of this template keeps a blank row under its top line, so the conversation starts a row lower.
    private static readonly string[] Waiting =
    [
        "┌──────────────────────────────────────────────────────────┐",
        "│                                                          │",
        "│ You                                                      │",
        "│   Rename the settings module and update its tests.       │",
        "│                                                          │",
        "│ Assistant                                                │",
        "│   ▸ Thought for 4 s                                      │",
        "│   I'll rename the module, then run the tests.            │",
        "│   Plan 1/3                                               │",
        "│     ✓ Read the module                                    │",
        "│     ● Rename it                                          │",
        "│     ○ Run the tests                                      │",
        "│   ✓ read_file  src/settings.rs                     0.2 s │",
        "│   ┌ Allow edit_file? ───────────────────── low risk ─┐   │",
        "│   │ src/settings.rs  +1 -1                           │   │",
        "│   │ [ Allow once ]  [ Always allow ]  [ Deny ]       │   │",
        "│   └──────────────────────────────────────────────────┘   │",
        "│                                                          │",
        "│ ──────────────────────────────────────────────────────── │",
        "│ > Waiting for your answer…                               │",
        "│   demo-model · 12.4k / 200k (6%) · waiting for approval  │",
        "└──────────────────────────────────────────────────────────┘",
    ];

    [Fact]
    public void The_page_at_80_by_24_waiting_for_an_approval_follows_the_drawing()
    {
        using AgentTerminal agent = new();
        agent.Send();
        string[] screen = agent.Terminal.Screen();
        Assert.Equal(Waiting, screen[1..23].Select(row => row[20..]));
        Assert.Contains("▸ Agent", screen[4]);
        Assert.Equal(" ←→ choose  Enter answer  y once  a always  n deny  ? help", screen[23].TrimEnd());
        // the focused choice is drawn as a selection
        Assert.Equal(agent.Terminal.Shell.Theme.Page.Selected(true), agent.Terminal.AttributeAt(26, 16));
    }

    [Fact]
    public void The_focused_choice_is_in_reverse_video_with_the_terminal_s_16_colours()
    {
        using AgentTerminal agent = new(env: TerminalEnv.Plain with { Depth = ColorDepth.Ansi16 });
        agent.Send();
        Assert.Equal(agent.Terminal.Shell.Theme.Page.Selected(true), agent.Terminal.AttributeAt(26, 16));
        Assert.True(agent.Terminal.AttributeAt(26, 16).Style.HasFlag(Terminal.Gui.Drawing.TextStyle.Reverse));
    }

    [Fact]
    public void The_page_at_60_by_20_keeps_the_composer_at_the_bottom()
    {
        using AgentTerminal agent = new(60, 20);
        string[] screen = agent.Terminal.Screen();
        // the pane folds by itself below 70 columns
        Assert.StartsWith("┌───", screen[1]);
        Assert.StartsWith("│ ─────", screen[15]);
        Assert.StartsWith("│ > Write a message", screen[16]);
        Assert.StartsWith("│   demo-model · 0 / 200k (0%) · ready", screen[17]);
        Assert.StartsWith("└", screen[18]);
        Assert.Equal(" Enter send  Ctrl+J new line  Tab conversation  Ctrl+C quit", screen[19].TrimEnd());

        agent.Send();
        agent.Terminal.Type("y");
        agent.Advance(60);
        screen = agent.Terminal.Screen();
        Assert.StartsWith("│ > Write a message", screen[16]);
        // the conversation follows the latest line, which shows just above the composer
        Assert.Contains(screen[12..15], row => row.Contains("tests pass.", StringComparison.Ordinal));
        Assert.All(screen, row => Assert.Equal(60, row.Length));
    }

    [Fact]
    public void A_path_by_keyboard_sends_waits_for_the_approval_and_ends_the_turn()
    {
        using AgentTerminal agent = new(100, 30);
        AgentPage page = agent.Page;
        Assert.True(page.Composer.HasFocus);
        Assert.Equal(" Enter send  Ctrl+J new line  Tab conversation  Esc back  Ctrl+C quit", agent.Terminal.Screen()[29].TrimEnd());
        agent.Terminal.Type(Message);
        agent.Terminal.Press(Key.Enter);
        // sent: the composer takes no text while the agent answers
        Assert.Equal(string.Empty, page.Composer.Draft);
        Assert.True(page.Composer.Busy);
        Assert.Equal(" Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help", agent.Terminal.Screen()[29].TrimEnd());
        agent.Advance(2);
        Assert.Contains("Thinking… 1 s", agent.Terminal.Text());

        agent.Advance(60);
        // the approval takes the focus
        Assert.True(page.Conversation.HasFocus && page.Conversation.ApprovalFocused);
        agent.Terminal.Type("y");
        // and gives it back
        Assert.True(page.Composer.HasFocus);
        agent.Advance(60);
        Assert.Equal(AgentStatus.Ready, page.Session.Chat.Status);
        Assert.False(page.Composer.Busy);
        string text = agent.Terminal.Text();
        Assert.Contains("allowed once · 0.1 s", text);
        Assert.Contains("the 12 tests pass.", text);
        Assert.Contains("· ready", text);
        agent.Terminal.Type("Thanks");
        Assert.Equal("Thanks", page.Composer.Draft);
    }

    [Fact]
    public void Esc_stops_a_turn()
    {
        using AgentTerminal agent = new(100, 30);
        agent.Terminal.Type(Message);
        agent.Terminal.Press(Key.Enter);
        agent.Advance(5.5);
        agent.Terminal.Press(Key.Esc);
        Chat chat = agent.Page.Session.Chat;
        Assert.Equal(AgentStatus.Stopped, chat.Status);
        Assert.False(chat.Busy);
        Assert.True(agent.Page.Composer.HasFocus);
        Assert.False(agent.Page.Composer.Busy);
        agent.Advance(60);
        // nothing more arrives
        Assert.Equal(chat.Version, agent.Page.Session.Chat.Version);
        string text = agent.Terminal.Text();
        Assert.Contains("· stopped", text);
        Assert.Contains("Stopped.", text);
    }

    [Fact]
    public void Esc_on_the_approval_cancels_the_call()
    {
        using AgentTerminal agent = new(100, 30);
        agent.Send();
        agent.Terminal.Press(Key.Esc);
        Assert.True(agent.Page.Composer.HasFocus);
        Chat chat = agent.Page.Session.Chat;
        Assert.Equal(AgentStatus.Stopped, chat.Status);
        Assert.Equal(TaskState.Cancelled, chat.Turns[^1].Blocks.OfType<ToolBlock>().Single(tool => tool.Name == "edit_file").State);
    }

    [Fact]
    public void Deny_cancels_the_call_and_closes_the_turn()
    {
        using AgentTerminal agent = new(100, 30);
        agent.Send();
        agent.Terminal.Type("n");
        agent.Advance(60);
        Chat chat = agent.Page.Session.Chat;
        Assert.Equal(AgentStatus.Ready, chat.Status);
        Assert.Equal(TaskState.Cancelled, chat.Turns[^1].Blocks.OfType<ToolBlock>().Single(tool => tool.Name == "edit_file").State);
        Assert.Equal([TaskState.Done, TaskState.Cancelled, TaskState.Cancelled], chat.Turns[^1].Blocks.OfType<PlanBlock>().Single().Tasks.Select(task => task.State));
        string text = agent.Terminal.Text();
        Assert.Contains("– edit_file", text);
        Assert.Contains("denied", text);
    }

    [Fact]
    public void Always_allow_spares_the_second_question()
    {
        using AgentTerminal agent = new(100, 30);
        agent.Send();
        agent.Terminal.Type("a");
        agent.Advance(60);
        agent.Terminal.Type("Show me the new type.");
        agent.Terminal.Press(Key.Enter);
        for (int i = 0; i < 40; i++)
        {
            agent.Advance(0.5);
            // no question this time
            Assert.Null(agent.Page.Conversation.Messages[^1].Card);
            Assert.False(agent.Page.Conversation.ApprovalFocused);
        }

        Chat chat = agent.Page.Session.Chat;
        Assert.Equal(AgentStatus.Ready, chat.Status);
        ToolBlock tool = Assert.Single(chat.Turns[^1].Blocks.OfType<ToolBlock>());
        Assert.Equal(("edit_file", Decision.Always), (tool.Name, tool.Approval!.Answer!.Value));
        Assert.Contains("always allowed", agent.Terminal.Text());
        Assert.True(agent.Page.Composer.HasFocus);
    }

    [Fact]
    public void The_conversation_follows_lets_go_and_comes_back()
    {
        using AgentTerminal agent = new(80, 20);
        Conversation conversation = agent.Page.Conversation;
        agent.Send();
        agent.Terminal.Type("y");
        agent.Advance(60);
        agent.Terminal.Screen();
        Assert.True(conversation.Total > conversation.Rows);
        Assert.Equal(conversation.Total - conversation.Rows, conversation.Top);
        Assert.True(conversation.Following);

        // PgUp from the composer: the conversation scrolls up and lets go
        agent.Terminal.Press(Key.PageUp);
        Assert.False(conversation.Following);
        agent.Terminal.Type("Show me the new type.");
        agent.Terminal.Press(Key.Enter);
        agent.Advance(1);
        // the conversation's last row, just above the composer's rule
        string[] screen = agent.Terminal.Screen();
        Assert.EndsWith("↓ new", screen[14].TrimEnd(' ', '│'));
        Assert.StartsWith("│ ───", screen[15][20..]);

        agent.Terminal.Press(Key.Tab);
        Assert.True(conversation.HasFocus);
        agent.Terminal.Press(Key.End);
        Assert.True(conversation.Following);
        Assert.Equal(conversation.Total - conversation.Rows, conversation.Top);
        Assert.DoesNotContain("new", agent.Terminal.Screen()[14], StringComparison.Ordinal);

        // the wheel scrolls it too
        agent.Terminal.Wheel(40, 8, down: false);
        Assert.False(conversation.Following);
        agent.Terminal.Wheel(40, 8, down: true);
        Assert.True(conversation.Following);
    }

    [Fact]
    public void Letters_digits_and_the_question_mark_are_text_in_the_composer()
    {
        using AgentTerminal agent = new();
        agent.Terminal.Type("q1?");
        Assert.Equal("q1?", agent.Page.Composer.Draft);
        Assert.False(agent.Terminal.Shell.Quitting);
        Assert.Equal(PageId.Agent, agent.Terminal.Shell.Current);
        Assert.False(agent.Terminal.Shell.DialogOpen);
        agent.Terminal.Press(Key.C.WithCtrl);
        Assert.True(agent.Terminal.Shell.Quitting);
    }

    [Fact]
    public void The_composer_grows_and_the_conversation_gives_it_room()
    {
        using AgentTerminal agent = new();
        Assert.Equal(16, agent.Page.Conversation.Rows);
        agent.Terminal.Type("first line");
        agent.Terminal.Press(Key.J.WithCtrl);
        agent.Terminal.Type("second line");
        string[] screen = agent.Terminal.Screen();
        Assert.Equal(15, agent.Page.Conversation.Rows);
        Assert.StartsWith("│ ─────", screen[18][20..]);
        Assert.StartsWith("│ > first line", screen[19][20..]);
        Assert.StartsWith("│   second line", screen[20][20..]);
        Assert.StartsWith("│   demo-model", screen[21][20..]);
        Assert.StartsWith("└", screen[22][20..]);

        // sent, it shrinks back to one line
        agent.Terminal.Press(Key.Enter);
        Assert.StartsWith("│ ─────", agent.Terminal.Screen()[19][20..]);
        Assert.Equal(["first line\nsecond line"], agent.Page.Session.History);
    }

    [Fact]
    public void Tab_esc_and_the_last_message()
    {
        using AgentTerminal agent = new(100, 30);
        AgentPage page = agent.Page;
        agent.Send("First");
        agent.Terminal.Type("y");
        agent.Advance(60);
        Assert.True(page.Composer.HasFocus);
        // ↑ in an empty composer: the last message sent
        agent.Terminal.Press(Key.CursorUp);
        Assert.Equal("First", page.Composer.Draft);

        agent.Terminal.Press(Key.Tab);
        Assert.True(page.Conversation.HasFocus);
        Assert.False(page.Conversation.ApprovalFocused);
        Assert.Equal(" ↑↓ move  Enter fold  PgUp PgDn scroll  End latest  Tab composer  Esc back  ? help  q quit", agent.Terminal.Screen()[29].TrimEnd());
        // ↑ goes from run_tests to edit_file, Enter unfolds it: its diff shows
        agent.Terminal.Press(Key.CursorUp, Key.Enter);
        Assert.Contains("13 +     pub theme: Theme,", agent.Terminal.Text());
        agent.Terminal.Press(Key.Tab);
        Assert.True(page.Composer.HasFocus);

        // Shift+Tab goes the other way, and the composer comes back
        agent.Terminal.Press(Key.Tab.WithShift);
        Assert.True(page.Conversation.HasFocus);
        agent.Terminal.Press(Key.Tab.WithShift);
        Assert.True(page.Composer.HasFocus);

        // nothing to stop: Esc goes back to the pane
        page.Composer.Draft = string.Empty;
        agent.Terminal.Press(Key.Esc);
        Assert.True(agent.Terminal.Shell.PaneFocused);
    }

    [Fact]
    public void The_conversation_and_the_approval_survive_a_change_of_language()
    {
        using AgentTerminal agent = new(100, 30);
        agent.Send();
        agent.Terminal.Shell.Change(settings => settings with { Language = LanguageChoice.French });
        AgentPage page = agent.Page;
        string text = agent.Terminal.Text();
        Assert.Contains("Autoriser edit_file ?", text);
        Assert.Contains("Rename the settings module", text);
        page.Conversation.SetFocus();
        Assert.True(page.Conversation.ApprovalFocused);
        agent.Terminal.Type("y");
        agent.Advance(60);
        Assert.Equal(AgentStatus.Ready, page.Session.Chat.Status);
        Assert.Contains("autorisé une fois", agent.Terminal.Text());
    }

    [Fact]
    public void The_page_in_french()
    {
        using AgentTerminal agent = new(100, 30, new AppSettings { Language = LanguageChoice.French });
        string text = agent.Terminal.Text();
        Assert.Contains("> Écrivez un message", text);
        Assert.Contains("· prêt", text);
        agent.Send();
        text = agent.Terminal.Text();
        foreach (string words in new[] { "Vous", "Assistant", "Réflexion de 4 s", "Plan 1/3", "Autoriser edit_file ?", "risque faible" })
        {
            Assert.Contains(words, text);
        }

        Assert.Contains("[ Autoriser une fois ]  [ Toujours autoriser ]", text);
        Assert.Contains("[ Refuser ]", text);
        Assert.Contains("En attente de votre réponse…", text);
        Assert.Contains("attend votre accord", text);
        Assert.Contains("12,4k / 200k (6 %)", text);
        Assert.Contains("répondre", agent.Terminal.Screen()[29]);
    }

    [Fact]
    public void The_demo_plays_on_the_app_s_own_timers()
    {
        // no clock given: the page's session plays the demo on the app's timers, which the test's clock moves
        using TestTerminal terminal = new(width: 100, height: 30);
        terminal.Type((PageList.IndexOf(PageId.Agent) + 1).ToString(System.Globalization.CultureInfo.InvariantCulture));
        terminal.Press(Key.Tab);
        terminal.Type(Message);
        terminal.Press(Key.Enter);
        terminal.Advance(TimeSpan.FromSeconds(30));
        AgentPage page = Assert.IsType<AgentPage>(terminal.Shell.Page);
        Assert.Equal(AgentStatus.Approval, page.Session.Chat.Status);
        Assert.True(page.Conversation.ApprovalFocused);
        terminal.Type("y");
        terminal.Advance(TimeSpan.FromSeconds(30));
        Assert.Equal(AgentStatus.Ready, page.Session.Chat.Status);
        Assert.Contains("the 12 tests pass.", terminal.Text());
    }

    [Fact]
    public void The_page_in_ascii()
    {
        using AgentTerminal agent = new(80, 24, new AppSettings { Symbols = SymbolsChoice.Ascii });
        agent.Send();
        string[] screen = agent.Terminal.Screen();
        Assert.All(screen, row => Assert.True(row.All(char.IsAscii), row));
        string text = agent.Terminal.Text();
        Assert.Contains("> Thought for 4 s", text);
        Assert.Contains("+ read_file  src/settings.rs", text);
        Assert.Contains("+ Allow edit_file? ---", text);
        Assert.Contains("demo-model - 12.4k / 200k (6%) - waiting for approval", text);
    }

    /// <summary>The app on the Agent page, its demo on a clock the test moves, the focus in the composer.</summary>
    [Theory]
    [InlineData(80, 24, LanguageChoice.English, "failure", "resume")]
    [InlineData(120, 40, LanguageChoice.French, "erreur", "reprendre")]
    public void ActionsRestoreDraft(int width, int height, LanguageChoice language, string failure, string resume)
    {
        using AgentTerminal agent = new(width, height, new AppSettings { Language = language, Symbols = SymbolsChoice.Ascii });
        var terminal = agent.Terminal;
        terminal.Type("draft");
        terminal.Press(Key.P.WithCtrl);
        Assert.True(terminal.Shell.DialogOpen);
        terminal.Type("zzzz");
        terminal.Press(Key.Esc);
        Assert.True(agent.Page.Composer.HasFocus);
        Assert.Equal("draft", agent.Page.Composer.Draft);
        terminal.Press(Key.P.WithCtrl);
        terminal.Press(Key.Enter);
        Assert.True(agent.Page.Session.Chat.Busy);
        terminal.Press(Key.P.WithCtrl);
        terminal.Type(failure);
        terminal.Press(Key.Enter);
        Assert.Equal(AgentStatus.Error, agent.Page.Session.Chat.Status);
        terminal.Type("next");
        terminal.Press(Key.P.WithCtrl);
        terminal.Type(resume);
        terminal.Press(Key.Enter);
        Assert.True(agent.Page.Session.Chat.Busy);
        Assert.Equal("next", agent.Page.Composer.Draft);
    }

    private sealed class AgentTerminal : IDisposable
    {
        public AgentTerminal(int width = 80, int height = 24, AppSettings? settings = null, TerminalEnv? env = null)
        {
            Terminal = new TestTerminal(settings, env, width, height);
            AgentPage.Use(Terminal.Shell, new AgentSession(new DemoAgent(Clock), Clock));
            Terminal.Screen();
            // the page with its number; from the pane, Tab goes to its first stop, the composer
            Terminal.Type((PageList.IndexOf(PageId.Agent) + 1).ToString(System.Globalization.CultureInfo.InvariantCulture));
            if (!Page.Composer.HasFocus)
            {
                Terminal.Press(Key.Tab);
            }

            Terminal.Screen();
        }

        public TestTerminal Terminal { get; }

        public ManualClock Clock { get; } = new();

        public AgentPage Page => Assert.IsType<AgentPage>(Terminal.Shell.Page);

        public void Advance(double seconds)
        {
            Clock.Advance(TimeSpan.FromSeconds(seconds));
            Terminal.Screen();
        }

        /// <summary>Writes a message, sends it, and lets the demo play up to its approval.</summary>
        public void Send(string text = Message)
        {
            Terminal.Type(text);
            Terminal.Press(Key.Enter);
            Advance(60);
        }

        public void Dispose() => Terminal.Dispose();
    }
}
