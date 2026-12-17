using System.Runtime.CompilerServices;
using Bodyshell.Agents;
using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Shell;

namespace Bodyshell.Pages;

/// <summary>
/// Agent: a conversation with an AI agent and what it does. The conversation takes the room on top and follows the
/// latest line; the composer is pinned to the bottom, under a rule, with the status line. The composer is the first
/// stop of the focus in the page, an approval takes the focus while it waits, and Tab goes between the composer, the
/// conversation and the approval. The events come from the demo (<see cref="DemoAgent"/>) until an app plugs in its
/// own agent (<see cref="IAgentSource"/>).
/// </summary>
public sealed class AgentPage : Page
{
    // The session of each shell: it outlives the page's views, which the shell makes anew when the theme, the language
    // or the symbols change, and lasts as long as the app.
    private static readonly ConditionalWeakTable<AppShell, AgentSession> Sessions = new();

    private readonly AgentSession _session;
    private readonly Conversation _conversation;
    private readonly Composer _composer;
    private readonly StatusLine _status;
    private bool _asking;

    public AgentPage(AppShell shell)
        : base(shell)
    {
        _session = SessionOf(shell);
        // @bodyshell-example conversation, message, plan, reasoning, streaming, tool-call, approval, diff, code-block
        _conversation = Append(new Conversation(Theme));
        // @bodyshell-example-end
        Append(new Rule(Theme));
        // @bodyshell-example composer
        _composer = Append(new Composer(Theme, I18n.T("agent.placeholder")) { Draft = _session.Draft });
        // @bodyshell-example-end
        // @bodyshell-example status-line
        _status = Append(new StatusLine(Theme, _session.Source.Model), indent: 2);
        // @bodyshell-example-end
        Control(_composer);
        Control(_conversation);

        _composer.Submitted += Send;
        _composer.DraftChanged += text => _session.Draft = text;
        _composer.Stopped += _session.Stop;
        _composer.Scrolled += _conversation.ScrollPage;
        _conversation.Folded += _session.Toggle;
        _conversation.Answered += _session.Answer;
        _conversation.Stopped += _session.Stop;
        _session.Changed += ShowSession;
        _asking = _session.Chat.Asking() is not null;
        // A page made anew while an approval waits gives the card the keys when the focus comes to the conversation.
        _conversation.ApprovalFocused = _asking;
        ShowSession();
    }

    // @bodyshell-example agent-demo
    /// <summary>The session of the app: the conversation, and the agent that answers (the demo, on the app's timers).</summary>
    public static AgentSession SessionOf(AppShell shell) => Sessions.GetValue(shell, owner =>
    {
        AppClock clock = new(() => owner.App);
        return new AgentSession(new DemoAgent(clock), clock);
    });
    // @bodyshell-example-end

    /// <summary>
    /// Gives the app another session before the page opens: your own agent, or, in the tests, the demo on a clock they
    /// move by hand.
    /// </summary>
    public static void Use(AppShell shell, AgentSession session) => Sessions.AddOrUpdate(shell, session);

    /// <summary>The conversation, as a view.</summary>
    public Conversation Conversation => _conversation;

    /// <summary>The composer, as a view.</summary>
    public Composer Composer => _composer;

    /// <summary>The session the page draws.</summary>
    public AgentSession Session => _session;

    // Tab and Shift+Tab: the composer, the conversation, and the approval while one waits.
    public override bool MoveFocus(int direction)
    {
        bool asking = _session.Chat.Asking() is not null;
        int stops = asking ? 3 : 2;
        int at = _composer.HasFocus ? 0 : !_conversation.HasFocus ? -1 : _conversation.ApprovalFocused ? 2 : 1;
        if (at < 0)
        {
            return false;
        }

        Focus((at + direction + stops) % stops);
        return true;
    }

    public override IReadOnlyList<Hint>? Hints()
    {
        string updown = Theme.Symbols.UpDown;
        string enter = I18n.T("key.enter");
        string esc = I18n.T("key.esc");
        Chat chat = _session.Chat;
        if (_conversation.HasFocus && _conversation.ApprovalFocused)
        {
            return
            [
                new Hint(Theme.Symbols.LeftRight, I18n.T("hint.choose"), 7),
                new Hint(enter, I18n.T("agent.hint.answer"), 8),
                new Hint("y", I18n.T("agent.hint.once"), 6),
                new Hint("a", I18n.T("agent.hint.always"), 6),
                new Hint("n", I18n.T("agent.hint.deny"), 6),
                new Hint("?", I18n.T("hint.help"), 9),
            ];
        }

        if (_conversation.HasFocus)
        {
            List<Hint> hints =
            [
                new Hint(updown, I18n.T("hint.move"), 7),
                new Hint(enter, I18n.T("agent.hint.fold"), 6),
                new Hint("PgUp PgDn", I18n.T("hint.scroll"), 5),
                new Hint(I18n.T("agent.key.end"), I18n.T("agent.hint.latest"), 4),
                new Hint("Tab", I18n.T("agent.hint.composer"), 5),
            ];
            if (chat.Busy)
            {
                hints.Add(new Hint(esc, I18n.T("agent.hint.stop"), 6));
            }
            else if (Shell.PaneShown)
            {
                hints.Add(new Hint(esc, I18n.T("hint.back"), 3));
            }

            hints.Add(new Hint("Ctrl+B", I18n.T("hint.pane"), 2));
            hints.Add(new Hint("?", I18n.T("hint.help"), 8));
            hints.Add(new Hint("q", I18n.T("hint.quit"), 9));
            return hints;
        }

        if (!_composer.HasFocus)
        {
            return null;
        }

        if (chat.Busy)
        {
            return
            [
                new Hint(esc, I18n.T("agent.hint.stop"), 9),
                new Hint("Tab", I18n.T("agent.hint.conversation"), 6),
                new Hint("PgUp PgDn", I18n.T("hint.scroll"), 5),
                new Hint("Ctrl+B", I18n.T("hint.pane"), 3),
                new Hint("?", I18n.T("hint.help"), 8),
            ];
        }

        List<Hint> composing =
        [
            new Hint(enter, I18n.T("hint.send"), 7),
            new Hint("Ctrl+J", I18n.T("agent.hint.new-line"), 5),
            new Hint("Tab", I18n.T("agent.hint.conversation"), 6),
        ];
        if (Shell.PaneShown)
        {
            composing.Add(new Hint(esc, I18n.T("hint.back"), 4));
        }

        composing.Add(new Hint("Ctrl+C", I18n.T("hint.quit"), 9));
        return composing;
    }

    public override bool Wheel(int rows)
    {
        _conversation.ScrollBy(rows);
        return true;
    }

    // The conversation takes the rows the composer, its rule and the status line leave.
    protected override void Arranging(int width)
    {
        int rows = SuperView?.Viewport.Height ?? 0;
        _conversation.Rows = Math.Max(1, rows - _composer.RowsFor(width) - 2);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            _session.Changed -= ShowSession;
        }

        base.Dispose(disposing);
    }

    internal void Send(string text)
    {
        if (_session.Send(text))
        {
            _composer.Draft = string.Empty;
        }
    }

    private void Focus(int stop)
    {
        if (stop == 0)
        {
            _composer.SetFocus();
            return;
        }

        _conversation.ApprovalFocused = stop == 2;
        _conversation.SetFocus();
    }

    // Draws the session as it stands; an approval takes the focus when it comes, and gives it back once answered.
    private void ShowSession()
    {
        // @bodyshell-example agent-model
        Chat chat = _session.Chat;
        _conversation.Show(chat, _session.Clock.Now);
        _composer.Busy = chat.Busy;
        _composer.Notice = chat.Status == AgentStatus.Approval ? I18n.T("agent.waiting", ("ellipsis", Theme.Symbols.Ellipsis)) : null;
        _composer.Recall = _session.History.Count > 0 ? _session.History[^1] : null;
        _status.Show(_session.Source.Model, chat.Used, chat.Limit, chat.Status);
        // @bodyshell-example-end
        bool asking = chat.Asking() is not null;
        bool here = Shell.Page == this && !Shell.DialogOpen;
        if (asking && !_asking)
        {
            // Off screen or under a dialog, the card still has the keys once the focus comes to the conversation.
            _conversation.ApprovalFocused = true;
            if (here)
            {
                _conversation.SetFocus();
            }
        }
        else if (!asking && _asking && here && _conversation.HasFocus)
        {
            _conversation.ApprovalFocused = false;
            _composer.SetFocus();
        }

        _asking = asking;
        SetNeedsLayout();
        Shell.Refresh();
    }
}
