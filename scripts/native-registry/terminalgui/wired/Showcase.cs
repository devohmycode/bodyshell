using NativeApp.Agents;
using NativeApp.Components;
using NativeApp.Theming;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace NativeApp;

/// <summary>
/// Every component of the registry on one screen, drawn with the base item's theme: the base components in a column on
/// the left, the agent components on the right, around a conversation that the demo agent plays on a clock moved by
/// hand.
/// </summary>
public sealed class Showcase : Runnable
{
    /// <summary>The columns of the left column, where the base components stand.</summary>
    public const int Left = 50;

    /// <summary>The columns of the right column, where the agent components stand.</summary>
    public const int Right = 66;

    private readonly Theme _theme;

    public Showcase(Theme theme)
    {
        _theme = theme;
        BorderStyle = Terminal.Gui.Drawing.LineStyle.None;
        SetScheme(theme.Page.Scheme);

        // The base components, one under the other, a row apart.
        int y = Row(new Card(theme, "Card", "A titled box on the theme's surface."), 0, Left);
        List = new SelectList(theme, "Folders", ["Inbox", "Drafts", "Sent"], row => Picked = row);
        y = Row(List, y, 30, 5);
        Table = new DataTable(theme, "Files", ["File", "Lines"], [["Program.cs", "12"], ["README.md", "40"]]);
        y = Row(Table, y, 40, 6);
        Field = new TextBox(theme, "Name", text => Sent = text);
        y = Row(Field, y, 30, 3);
        Check = new Tick(theme, "Send me a weekly summary");
        y = Row(Check, y, Left);
        Tabs = new TabBar(theme, [("General", "The general settings."), ("Display", "How the app looks.")]);
        y = Row(Tabs, y, 40, 5);
        Radio = new Choice(theme, ["System", "Dark", "Light"], 1, _ => { });
        y = Row(new SettingRow(theme, "Theme", Radio, "Light or dark colours.", _ => 12), y, Left);
        Select = new Select(theme, ["English", "Français"], 0, _ => { });
        y = Row(new SettingRow(theme, "Language", Select, null, _ => 12), y, Left);
        Progress = new Progress(theme, 50);
        y = Row(Progress, y, 30);
        Spinner = new Spinner(theme, turning => turning ? "Working" + theme.Symbols.Ellipsis : "Stopped");
        y = Row(Spinner, y, 30);
        Delete = new AppButton("Delete" + theme.Symbols.Ellipsis, Confirm);
        y = Row(Delete, y, width: 0);
        Toast toast = new(theme, "Settings saved", ToastKind.Success, Left);
        Row(toast, y, toast.Columns, toast.Rows);

        // The agent components: the conversation, a rule, the composer and its status line.
        Clock = new ManualClock();
        Session = new AgentSession(new DemoAgent(Clock), Clock);
        Conversation = new Conversation(theme) { Rows = 30 };
        int x = Left + 2;
        Conversation.X = x;
        Conversation.Fit(Right);
        Add(Conversation);
        Rule rule = new(theme) { X = x, Y = 30 };
        rule.Fit(Right);
        Add(rule);
        Composer = new Composer(theme, "Write a message") { X = x, Y = 31 };
        Composer.Fit(Right);
        Add(Composer);
        Status = new StatusLine(theme, Session.Source.Model) { X = x, Y = 32 };
        Status.Fit(Right);
        Add(Status);

        Composer.Submitted += text => Session.Send(text);
        Conversation.Answered += Session.Answer;
        Conversation.Folded += Session.Toggle;
        Session.Changed += ShowSession;
        ShowSession();
    }

    public SelectList List { get; }

    /// <summary>The row Enter picked in the list; -1 before.</summary>
    public int Picked { get; private set; } = -1;

    public DataTable Table { get; }

    public TextBox Field { get; }

    /// <summary>The text Enter sent from the field.</summary>
    public string? Sent { get; private set; }

    public Tick Check { get; }

    public TabBar Tabs { get; }

    public Choice Radio { get; }

    public Select Select { get; }

    public Progress Progress { get; }

    public Spinner Spinner { get; }

    public AppButton Delete { get; }

    /// <summary>The dialog the delete button opened, while it is open.</summary>
    public ConfirmDialog? Dialog { get; private set; }

    /// <summary>What the dialog was answered: true for Delete, false for Cancel or Esc.</summary>
    public bool? Deleted { get; private set; }

    /// <summary>The clock the demo plays on: it moves only when a test moves it.</summary>
    public ManualClock Clock { get; }

    public AgentSession Session { get; }

    public Conversation Conversation { get; }

    public Composer Composer { get; }

    public StatusLine Status { get; }

    /// <summary>Moves the demo's clock forward, then draws the conversation again.</summary>
    public void Advance(TimeSpan span)
    {
        Clock.Advance(span);
        ShowSession();
    }

    // Puts a view at the left of the screen, at row y, and returns the row under it, a row apart. A view that lays
    // itself out takes the rows it needs; another takes the width and the height given, or keeps its own size for a
    // width of 0 (a button).
    private int Row(View view, int y, int width, int height = 1)
    {
        view.X = 0;
        view.Y = y;
        if (view is IFlowItem item)
        {
            height = item.Fit(width);
        }
        else if (width > 0)
        {
            view.Width = width;
            view.Height = height;
        }

        Add(view);
        return y + height + 1;
    }

    private void Confirm()
    {
        if (App is null || Dialog is not null)
        {
            return;
        }

        Dialog = new ConfirmDialog(_theme, "Delete the file?", "It cannot be undone.", "Delete", "Cancel", danger: true, answered =>
        {
            Deleted = answered;
            Dialog = null;
        }, Left + Right);
        Dialog.Open(App);
    }

    private void ShowSession()
    {
        Chat chat = Session.Chat;
        Conversation.Show(chat, Clock.Now);
        Composer.Busy = chat.Busy;
        Status.Show(Session.Source.Model, chat.Used, chat.Limit, chat.Status);
        SetNeedsLayout();
        SetNeedsDraw();
    }
}
