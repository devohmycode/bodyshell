using System.Text;
using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Pages;
using Bodyshell.Settings;
using Terminal.Gui.Input;
// @bodyshell:if agents
using Bodyshell.Agents;
// @bodyshell:end

namespace Bodyshell.Shell;

/// <summary>A snapshot of the commands for the focused control, the page and the application.</summary>
internal sealed class ActionList : Modal
{
    private sealed record Row(string Scope, string Label, string Key, Action Run, Func<bool>? Enabled = null);

    private readonly List<Row> _rows = [];
    private readonly List<Paragraph> _lines = [];
    private readonly int _width;
    private readonly int _count;
    private int _index;
    private string _query = string.Empty;

    public ActionList(AppShell shell, int cursor) : base(shell.Theme, I18n.T("actions.title"))
    {
        string item = I18n.T("actions.item");
        string page = I18n.T("actions.page");
        string app = I18n.T("actions.app");
        if (shell.PaneFocused)
        {
            PageId target = PageList.All[cursor];
            _rows.Add(new(item, PageList.Title(target), "Enter", () => shell.Open(target)));
        }
        // @bodyshell:if agents
        else if (shell.Page is AgentPage agent)
        {
            AddAgent(agent, item, page);
        }
        // @bodyshell:end

        _rows.Add(new(page, I18n.T("help.focus"), "Tab", () => shell.MoveFocus(1)));
        foreach (PageId target in PageList.All)
        {
            _rows.Add(new(app, PageList.Title(target), (PageList.IndexOf(target) + 1).ToString(System.Globalization.CultureInfo.InvariantCulture), () => shell.Open(target)));
        }

        _rows.Add(new(app, I18n.T("help.pane"), "Ctrl+B", shell.TogglePane));
        _rows.Add(new(app, I18n.T("appearance.theme"), "", () =>
            shell.Change(settings => settings with { Theme = shell.Dark ? ThemeChoice.Light : ThemeChoice.Dark })));
        _rows.Add(new(app, I18n.T("appearance.language"), "", () =>
            shell.Change(settings => settings with { Language = shell.Language == Language.English ? LanguageChoice.French : LanguageChoice.English })));
        _rows.Add(new(app, I18n.T("help.help"), "?", shell.ShowHelp));
        _rows.Add(new(app, I18n.T("help.quit"), "Ctrl+C", shell.Quit));

        _count = shell.Viewport.Width >= 120 && shell.Viewport.Height >= 40 ? 16 : 8;
        _width = Math.Min(72, Math.Max(20, shell.Viewport.Width - 8));
        int size = _count + (_count == 16 ? 5 : 2);
        Width = _width + 4;
        Height = size + 2;
        for (int i = 0; i < size; i++)
        {
            Paragraph line = new("", Theme.Raised, Theme.Raised.Text) { X = 1, Y = i };
            Add(line);
            _lines.Add(line);
        }

        RefreshRows();
    }

    // @bodyshell:if agents
    private void AddAgent(AgentPage agent, string item, string page)
    {
        AgentSession session = agent.Session;
        Chat snapshot = session.Chat;
        bool Current() => session.Chat.Status == snapshot.Status && session.Chat.Turns.Count == snapshot.Turns.Count
            && session.Chat.Asking()?.Id == snapshot.Asking()?.Id;

        if (agent.Conversation.ApprovalFocused && snapshot.Asking() is { } call)
        {
            _rows.Add(new(item, I18n.T("agent.allow-once"), "y", () => session.Answer(call.Id, Decision.Once), Current));
            _rows.Add(new(item, I18n.T("agent.allow-always"), "a", () => session.Answer(call.Id, Decision.Always), Current));
            _rows.Add(new(item, I18n.T("agent.deny"), "n", () => session.Answer(call.Id, Decision.Deny), Current));
        }
        else if (agent.Conversation.HasFocus)
        {
            if (agent.Conversation.Selected is { } block)
            {
                _rows.Add(new(item, I18n.T("actions.fold"), "Enter", () => session.Toggle(block), Current));
            }

            _rows.Add(new(item, I18n.T("actions.latest"), "End", agent.Conversation.Latest, Current));
        }
        else if (!snapshot.Busy)
        {
            _rows.Add(new(item, I18n.T("hint.send"), "Enter", () => agent.Send(agent.Composer.Draft),
                () => Current() && !string.IsNullOrWhiteSpace(agent.Composer.Draft)));
            _rows.Add(new(item, I18n.T("agent.hint.new-line"), "Ctrl+J", agent.Composer.LineBreak, Current));
            _rows.Add(new(item, I18n.T("actions.recall"), "Up", () => agent.Composer.Draft = session.History[^1],
                () => Current() && session.History.Count > 0 && agent.Composer.Draft.Length == 0));
        }

        if (snapshot.Busy)
        {
            _rows.Add(new(page, I18n.T("agent.hint.stop"), "Esc", session.Stop, Current));
            if (session.Source is DemoAgent)
            {
                _rows.Add(new(page, I18n.T("actions.failure"), "", () => session.FailDemo(I18n.T("actions.offline")), Current));
            }
        }
        else if (session.Source is DemoAgent && snapshot.Status is AgentStatus.Error or AgentStatus.Stopped)
        {
            _rows.Add(new(page, I18n.T("actions.resume"), "", session.ResumeDemo, Current));
        }
    }
    // @bodyshell:end

    private List<Row> Matches()
    {
        string[] words = _query.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        return _rows.Where(row => words.All(word => (row.Label + " " + row.Key).Contains(word, StringComparison.OrdinalIgnoreCase))).ToList();
    }

    private void RefreshRows()
    {
        List<Row> rows = Matches();
        int y = 0;
        void Write(string text, bool accent = false)
        {
            Paragraph line = _lines[y++];
            line.Content = TextTools.Truncate(text, _width, Theme.Symbols.Ellipsis);
            line.Paint(accent ? Theme.Raised.Accent : Theme.Raised.Text);
            line.Fit(_width);
        }

        Write($"> {_query} ({rows.Count})");
        int first = Math.Max(0, _index + 1 - _count);
        string previous = "";
        for (int i = first; i < Math.Min(rows.Count, first + _count); i++)
        {
            Row row = rows[i];
            if (_count == 16 && previous != row.Scope)
            {
                Write(row.Scope, true);
                previous = row.Scope;
            }

            string suffix = row.Enabled?.Invoke() == false ? I18n.T("actions.unavailable") : row.Key;
            Write((i == _index ? "> " : "  ") + row.Label + "  " + suffix, i == _index);
        }

        Write(rows.Count == 0 ? I18n.T("actions.empty") : rows[_index].Scope);
        while (y < _lines.Count)
        {
            Write("");
        }
    }

    protected override bool OnKeyDown(Key key)
    {
        List<Row> rows = Matches();
        if (key == Key.Esc)
        {
            Close();
            return true;
        }

        if (key == Key.Enter && rows.Count > 0 && rows[_index].Enabled?.Invoke() != false)
        {
            Close();
            rows[_index].Run();
            return true;
        }

        if ((key == Key.CursorUp || key == Key.CursorDown) && rows.Count > 0)
        {
            _index = (_index + rows.Count + (key == Key.CursorUp ? -1 : 1)) % rows.Count;
        }
        else if (key == Key.Backspace && _query.Length > 0)
        {
            _query = _query[..^(_query.Length > 1 && char.IsSurrogatePair(_query, _query.Length - 2) ? 2 : 1)];
            _index = 0;
        }
        else if (!key.IsCtrl && !key.IsAlt && !Rune.IsControl(key.AsRune) && key.AsRune != Rune.ReplacementChar)
        {
            _query += key.AsRune.ToString();
            _index = 0;
        }

        RefreshRows();
        return true;
    }
}
