using Bodyshell.Components;
using Bodyshell.Localization;
using Bodyshell.Pages;
using Bodyshell.Platform;
using Bodyshell.Settings;
using Bodyshell.Theming;
using Terminal.Gui.App;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Shell;

/// <summary>
/// The shell every terminal template of create-bodyshell follows: a header, a navigation pane that folds, the content
/// area, a status bar with the keys that work where the focus is; the help, the confirmations and the notifications
/// over them; and what moves it all: the keys, the settings and the terminal's size.
/// </summary>
public sealed class AppShell : Runnable
{
    /// <summary>Below this size the app shows only a message, and comes back as soon as there is room.</summary>
    public const int MinimumWidth = 60;

    public const int MinimumHeight = 20;

    /// <summary>Below this width the navigation pane folds by itself.</summary>
    public const int FoldBelow = 70;

    // The keys Terminal.Gui binds for the whole app and that the shell gives another meaning.
    private static readonly Key[] ReplacedKeys =
    [
        Key.Esc, Key.Tab, Key.Tab.WithShift, Key.CursorUp, Key.CursorDown, Key.CursorLeft, Key.CursorRight, Key.F6, Key.F6.WithShift,
    ];

    private readonly Dictionary<PageId, Page> _pages = [];

    // Views taken off the screen while one of them may still be handling a key: let go with the shell.
    private readonly List<View> _retired = [];

    private Header _header = null!;
    private NavPane _pane = null!;
    private ContentArea _content = null!;
    private StatusBar _status = null!;
    private View _small = null!;
    private IApplication? _app;
    private Modal? _modal;
    private Toast? _toast;
    private object? _toastTimeout;

    // Below FoldBelow columns, whether Ctrl+B unfolded the pane for now.
    private bool _narrowPane;

    // Where the focus belongs: the pane, or the content. Kept apart from where Terminal.Gui has it, which moves by
    // itself when a view is hidden (a terminal too small, a folded pane) and shown again.
    private bool _focusInPane = true;
    private bool _arranging;

    // The control of the page that last had the focus: where the focus goes back in the content.
    private View? _control;

    /// <param name="settingsFile">Where the settings are saved; null to save nowhere (some tests).</param>
    public AppShell(AppSettings settings, string? settingsFile, TerminalEnv env)
    {
        Settings = settings;
        SettingsFile = settingsFile;
        Env = env;
        BorderStyle = LineStyle.None;
        Theme = new Theme(Dark, Env.Depth, Ascii);
        Build();
    }

    public AppSettings Settings { get; private set; }

    public string? SettingsFile { get; }

    public TerminalEnv Env { get; }

    public Theme Theme { get; private set; }

    /// <summary>The page on screen.</summary>
    public PageId Current { get; private set; } = PageId.Home;

    /// <summary>Whether the app was asked to quit.</summary>
    public bool Quitting { get; private set; }

    /// <summary>The language of the interface: the setting's, or the system's.</summary>
    public Language Language => Settings.Language switch
    {
        LanguageChoice.English => Language.English,
        LanguageChoice.French => Language.French,
        _ => Env.Language,
    };

    /// <summary>
    /// Whether the dark theme is on: the setting's, or the terminal's own background (asked from the terminal where it
    /// answers, else what <c>COLORFGBG</c> says, else dark).
    /// </summary>
    public bool Dark => Settings.Theme switch
    {
        ThemeChoice.Dark => true,
        ThemeChoice.Light => false,
        _ => _app?.Driver?.DefaultAttribute is { } own && own.Background != Color.None
            ? own.Background.IsDarkColor()
            : Env.DarkBackground ?? true,
    };

    /// <summary>Whether symbols are drawn in ASCII: the setting, the app's variable, or a terminal without UTF-8.</summary>
    public bool Ascii => Settings.Symbols == SymbolsChoice.Ascii || Env.AsciiForced;

    /// <summary>Whether the focus is in the navigation pane.</summary>
    public bool PaneFocused => _pane.HasFocus;

    /// <summary>Whether the navigation pane is on screen.</summary>
    public bool PaneShown => !TooSmall && (Viewport.Width < FoldBelow ? _narrowPane : Settings.Pane);

    /// <summary>The page on screen, as a view.</summary>
    public Page? Page => _content.Page;

    /// <summary>The notification on screen, if there is one.</summary>
    public Toast? Toast => _toast;

    /// <summary>Whether a dialog (a confirmation, the help) is open.</summary>
    public bool DialogOpen => _modal is not null;

    /// <summary>The first row of the page in view.</summary>
    public int Scroll => _content.Viewport.Y;

    private bool TooSmall => Viewport.Width < MinimumWidth || Viewport.Height < MinimumHeight;

    /// <summary>The pane's width: 20 columns at 80 wide, 26 at 120, and in between in step.</summary>
    public static int PaneWidth(int width) => Math.Clamp(20 + (Math.Max(0, width - 80) * 6 / 40), 20, 26);

    /// <summary>Changes the settings, applies them at once and saves them when they changed.</summary>
    public void Change(Func<AppSettings, AppSettings> change)
    {
        AppSettings before = Settings;
        AppSettings after = change(before);
        if (after == before)
        {
            return;
        }

        Settings = after;
        if (after.Theme != before.Theme || after.Language != before.Language || after.Symbols != before.Symbols)
        {
            Build();
        }

        SetNeedsLayout();
        if (SettingsFile is null)
        {
            return;
        }

        try
        {
            SettingsStore.Save(SettingsFile, Settings);
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or NotSupportedException)
        {
            Notify(I18n.T("settings.not-saved", ("error", e.Message)), ToastKind.Danger);
        }
    }

    /// <summary>Opens a page.</summary>
    public void Open(PageId page)
    {
        bool inContent = !_focusInPane;
        if (page != Current)
        {
            Current = page;
            ShowPage();
            if (inContent)
            {
                FocusContent(0);
            }
        }

        _pane.Pointed = PageList.IndexOf(page);
        Redraw();
    }

    // @bodyshell-example toast
    /// <summary>Shows a notification, which goes away by itself.</summary>
    public void Notify(string text, ToastKind kind)
    {
        DropToast();
        // The room inside the content area, whose box and padding take four columns.
        int room = Viewport.Width - (PaneShown ? PaneWidth(Viewport.Width) : 0) - 4;
        _toast = new Toast(Theme, text, kind, Math.Max(10, room));
        Add(_toast);
        _toastTimeout = _app?.AddTimeout(Toast.Life, () =>
        {
            _toastTimeout = null;
            DropToast();
            return false;
        });
        SetNeedsLayout();
    }
    // @bodyshell-example-end

    // @bodyshell-example dialog
    /// <summary>Asks for a confirmation in a dialog; <paramref name="answered"/> is told whether it was given.</summary>
    /// <param name="danger">The confirmation deletes or loses something: the dialog starts on "Cancel".</param>
    public void Confirm(string title, string message, string confirm, bool danger, Action<bool> answered)
    {
        if (_app is null || _modal is not null)
        {
            return;
        }

        OpenModal(new ConfirmDialog(Theme, title, message, confirm, I18n.T("dialog.cancel"), danger, answered, Viewport.Width));
    }
    // @bodyshell-example-end

    /// <summary>Opens the help: every key, in a dialog.</summary>
    public void ShowHelp()
    {
        if (_app is null || _modal is not null)
        {
            return;
        }

        OpenModal(new HelpDialog(Theme, Viewport.Size));
    }

    /// <summary>Folds or unfolds the navigation pane (Ctrl+B).</summary>
    public void TogglePane()
    {
        if (Viewport.Width < FoldBelow)
        {
            _narrowPane = !_narrowPane;
        }
        else
        {
            Change(settings => settings with { Pane = !settings.Pane });
        }

        if (!PaneShown && _focusInPane)
        {
            FocusContent(0);
        }

        SetNeedsLayout();
        Redraw();
    }

    /// <summary>Tab and Shift+Tab: from the pane to the page's controls, one after the other, and back.</summary>
    public void MoveFocus(int direction)
    {
        // @bodyshell:if agents
        // A page may keep Tab between parts of its own (the Agent page); Esc goes back to the pane.
        if (!_focusInPane && _content.Page?.MoveFocus(direction) == true)
        {
            return;
        }

        // @bodyshell:end
        List<View> stops = [];
        if (PaneShown)
        {
            stops.Add(_pane);
        }

        IReadOnlyList<View> controls = _content.Page?.Controls ?? [];
        if (controls.Count > 0)
        {
            stops.AddRange(controls);
        }
        else
        {
            stops.Add(_content);
        }

        int at = stops.FindIndex(stop => stop.HasFocus);
        int next = at < 0 ? 0 : (at + direction + stops.Count) % stops.Count;
        FocusStop(stops[next]);
    }

    // @bodyshell:if agents
    /// <summary>Draws the header, the pane and the status bar again: a page whose keys changed asks for it.</summary>
    public void Refresh() => Redraw();

    // @bodyshell:end
    /// <summary>Quits the app.</summary>
    public void Quit()
    {
        Quitting = true;
        _modal?.Close();
        RequestStop();
    }

    /// <summary>
    /// The keys that work where the focus is, each with what it does and how much it matters (the status bar keeps
    /// the ones that matter most when it is narrow).
    /// </summary>
    public IReadOnlyList<Hint> Hints()
    {
        Symbols symbols = Theme.Symbols;
        string upDown = symbols.UpDown;
        string leftRight = symbols.LeftRight;
        string enter = I18n.T("key.enter");
        string esc = I18n.T("key.esc");
        if (_modal is HelpDialog)
        {
            return [new Hint(esc, I18n.T("hint.close"), 9)];
        }

        if (_modal is not null)
        {
            return [new Hint(leftRight, I18n.T("hint.choose"), 7), new Hint(enter, I18n.T("hint.confirm"), 8), new Hint(esc, I18n.T("hint.cancel"), 9)];
        }

        bool inContent = !_focusInPane;
        // @bodyshell:if agents
        if (inContent && _content.Page?.Hints() is { } own)
        {
            return own;
        }

        // @bodyshell:end
        List<Hint> hints;
        if (!inContent)
        {
            hints = [new Hint(upDown, I18n.T("hint.move"), 7), new Hint(enter, I18n.T("hint.open"), 7)];
        }
        else if (FocusedControl() is not IControl control)
        {
            hints = [new Hint(upDown, I18n.T("hint.scroll"), 7)];
        }
        else
        {
            switch (control.Kind)
            {
                case ControlKind.Choice:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 6), new Hint(leftRight, I18n.T("hint.change"), 7), new Hint(enter, I18n.T("hint.choose"), 6)];
                    break;
                case ControlKind.Select when control.Expanded:
                    return [new Hint(upDown, I18n.T("hint.move"), 7), new Hint(enter, I18n.T("hint.choose"), 8), new Hint(esc, I18n.T("hint.close"), 9)];
                case ControlKind.Select:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 6), new Hint(leftRight, I18n.T("hint.change"), 7), new Hint(enter, I18n.T("hint.open"), 6)];
                    break;
                case ControlKind.Button:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 6), new Hint(enter, I18n.T("hint.press"), 7)];
                    break;
                case ControlKind.List:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 7), new Hint(enter, I18n.T("hint.pick"), 6)];
                    break;
                case ControlKind.Table:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 7)];
                    break;
                case ControlKind.Field:
                    return [new Hint(enter, I18n.T("hint.send"), 7), new Hint("Tab", I18n.T("hint.focus"), 6), new Hint(esc, I18n.T("hint.back"), 5), new Hint("Ctrl+C", I18n.T("hint.quit"), 9)];
                case ControlKind.Check:
                    hints = [new Hint(upDown, I18n.T("hint.move"), 6), new Hint(I18n.T("key.space"), I18n.T("hint.tick"), 7)];
                    break;
                case ControlKind.Tabs:
                    hints = [new Hint(leftRight, I18n.T("hint.switch"), 7), new Hint(upDown, I18n.T("hint.move"), 6)];
                    break;
                case ControlKind.Progress:
                    hints = [new Hint(leftRight, I18n.T("hint.change"), 7), new Hint(enter, I18n.T("hint.fill"), 6), new Hint(upDown, I18n.T("hint.move"), 5)];
                    break;
                default:
                    hints = [new Hint(enter, I18n.T("hint.toggle"), 7), new Hint(upDown, I18n.T("hint.move"), 6)];
                    break;
            }
        }

        hints.Add(new Hint("Tab", I18n.T("hint.focus"), 5));
        if (inContent && PaneShown)
        {
            hints.Add(new Hint(esc, I18n.T("hint.back"), 4));
        }

        hints.Add(new Hint("Ctrl+B", I18n.T("hint.pane"), 3));
        hints.Add(new Hint("?", I18n.T("hint.help"), 8));
        hints.Add(new Hint("q", I18n.T("hint.quit"), 9));
        return hints;
    }

    // The app is known once the shell runs: the keys it takes before any view, the driver's colours.
    protected override void OnIsRunningChanged(bool newIsRunning)
    {
        base.OnIsRunningChanged(newIsRunning);
        if (newIsRunning)
        {
            Attach();
        }
        else
        {
            Detach();
        }
    }

    protected override void OnSubViewLayout(LayoutEventArgs args)
    {
        Arrange();
        base.OnSubViewLayout(args);
    }

    // The keys that no view of the page took.
    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.Esc)
        {
            if (PaneShown)
            {
                FocusStop(_pane);
            }

            return true;
        }

        if (TextTools.IsChar(key, '?'))
        {
            ShowHelp();
            return true;
        }

        if (TextTools.IsChar(key, 'q'))
        {
            Quit();
            return true;
        }

        if (!key.IsCtrl && !key.IsAlt && key.AsRune.Value is >= '1' and <= '9')
        {
            int number = key.AsRune.Value - '1';
            if (number < PageList.All.Count)
            {
                Open(PageList.All[number]);
            }

            return true;
        }

        if (key == Key.PageUp || key == Key.PageDown)
        {
            int rows = Math.Max(1, _content.Viewport.Height - 1);
            _content.ScrollBy(key == Key.PageUp ? -rows : rows);
            return true;
        }

        if (_pane.HasFocus)
        {
            return base.OnKeyDown(key);
        }

        // ↑ ↓ in the content: between the controls, or through the page when it has none.
        IReadOnlyList<View> controls = _content.Page?.Controls ?? [];
        bool up = TextTools.IsUp(key);
        if (up || TextTools.IsDown(key))
        {
            if (controls.Count == 0)
            {
                _content.ScrollBy(up ? -1 : 1);
            }
            else
            {
                int at = controls.ToList().FindIndex(control => control.HasFocus);
                FocusStop(controls[Math.Clamp(at + (up ? -1 : 1), 0, controls.Count - 1)]);
            }

            return true;
        }

        if (controls.Count == 0 && (key == Key.Home || key == Key.End))
        {
            _content.ScrollTo(key == Key.Home ? 0 : int.MaxValue);
            return true;
        }

        return base.OnKeyDown(key);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            Detach();
            DropToast();
            _content.Clear();
            foreach (View view in _pages.Values.Concat(_retired))
            {
                view.Dispose();
            }

            _pages.Clear();
            _retired.Clear();
        }

        base.Dispose(disposing);
    }

    // Builds the header, the pane, the content area and the status bar in the theme and the language of the moment.
    // Called at start-up, and again when the theme, the language or the symbols change: every view is made anew, so
    // that none keeps a colour, a glyph or a text of before.
    private void Build()
    {
        bool inContent = !_focusInPane;
        int control = _content is null ? -1 : LastControl();
        DropToast();
        _content?.Clear();
        foreach (View view in SubViews.ToArray())
        {
            Remove(view);
            _retired.Add(view);
        }

        _retired.AddRange(_pages.Values);
        _pages.Clear();

        I18n.Current = Language;
        Theme = new Theme(Dark, Env.Depth, Ascii);
        Theme.Symbols.Apply();
        ApplyColours();
        SetScheme(Theme.Page.Scheme);

        _header = new Header(this) { X = 0, Y = 0 };
        _pane = new NavPane(this) { X = 0, Y = 1 };
        _content = new ContentArea(Theme) { X = 0, Y = 1 };
        _status = new StatusBar(this) { X = 0, Y = 0 };
        _small = new View
        {
            CanFocus = false,
            Visible = false,
            X = 1,
            Y = 0,
            TextAlignment = Alignment.Center,
            VerticalTextAlignment = Alignment.Center,
        };
        _small.TextFormatter.HotKeySpecifier = new System.Text.Rune(0xffff);
        _small.SetScheme(Theme.Page.Only(Theme.Page.Warning));
        Add(_header, _pane, _content, _status, _small);
        ShowPage();
        if (inContent)
        {
            FocusContent(control);
        }
        else
        {
            FocusStop(_pane);
        }

        SetNeedsLayout();
        SetNeedsDraw();
    }

    // Where everything stands for the size of the moment.
    private void Arrange()
    {
        int width = Viewport.Width;
        int height = Viewport.Height;
        bool small = TooSmall;
        bool pane = PaneShown;
        // Hiding and showing views moves Terminal.Gui's focus: it is put back where it belongs once all are in place.
        _arranging = true;
        try
        {
            _small.Visible = small;
            _header.Visible = !small;
            _pane.Visible = pane;
            _content.Visible = !small;
            _status.Visible = !small;
            _small.Width = Math.Max(1, width - 2);
            _small.Height = Math.Max(1, height);
            if (small)
            {
                string size = $"{MinimumWidth} {Theme.Symbols.Times} {MinimumHeight}";
                _small.Text = string.Join('\n', TextTools.Wrap(I18n.T("shell.too-small", ("size", size)), Math.Max(1, width - 2)));
            }

            int paneWidth = pane ? PaneWidth(width) : 0;
            int body = Math.Max(1, height - 2);
            _pane.Width = PaneWidth(width);
            _pane.Height = body;
            _content.X = paneWidth;
            _content.Width = Math.Max(1, width - paneWidth);
            _content.Height = body;
            _status.Y = Math.Max(0, height - 1);
            if (_toast is { } toast)
            {
                // At the bottom right of the content, one column from its edge.
                toast.X = Math.Max(0, width - 3 - toast.Columns);
                toast.Y = Math.Max(0, height - 2 - toast.Rows);
                toast.Visible = !small;
            }
        }
        finally
        {
            _arranging = false;
        }

        if (small || _modal is not null)
        {
            return;
        }

        // A folded pane gives the focus to the content, where it stays when the pane comes back.
        if (!pane)
        {
            _focusInPane = false;
        }

        if (_focusInPane)
        {
            if (!_pane.HasFocus)
            {
                FocusStop(_pane);
            }
        }
        else if (!_content.HasFocus)
        {
            FocusContent(LastControl());
        }
    }

    private void Attach()
    {
        if (App is not { } app || _app is not null)
        {
            return;
        }

        _app = app;
        app.Keyboard.KeyDown += OnAppKeyDown;
        foreach (Key key in ReplacedKeys)
        {
            if (app.Keyboard.KeyBindings.TryGet(key, out _))
            {
                app.Keyboard.KeyBindings.Remove(key);
            }
        }

        app.Mouse.MouseEvent += OnAppMouse;
        if (app.Navigation is { } navigation)
        {
            navigation.FocusedChanged += OnFocusedChanged;
        }

        if (app.Driver is { } driver)
        {
            driver.DefaultAttributeChanged += OnTerminalColours;
        }

        ApplyColours();
        if (Theme.Dark != Dark)
        {
            Build();
        }
    }

    private void Detach()
    {
        if (_app is not { } app)
        {
            return;
        }

        _modal?.Close();
        if (_toastTimeout is not null)
        {
            app.RemoveTimeout(_toastTimeout);
            _toastTimeout = null;
        }

        app.Keyboard.KeyDown -= OnAppKeyDown;
        app.Mouse.MouseEvent -= OnAppMouse;
        if (app.Navigation is { } navigation)
        {
            navigation.FocusedChanged -= OnFocusedChanged;
        }

        if (app.Driver is { } driver)
        {
            driver.DefaultAttributeChanged -= OnTerminalColours;
        }

        _app = null;
    }

    // The keys the shell takes before any view: they work whatever has the focus, a text field included.
    private void OnAppKeyDown(object? sender, Key key)
    {
        if (key == Key.C.WithCtrl)
        {
            Quit();
            key.Handled = true;
            return;
        }

        // A dialog is open: it takes its own keys.
        if (_modal is not null || _app?.TopRunnableView != this)
        {
            return;
        }

        if (key == Key.P.WithCtrl)
        {
            OpenModal(new ActionList(this, _pane.Pointed));
            key.Handled = true;
        }
        else if (key == Key.B.WithCtrl)
        {
            TogglePane();
            key.Handled = true;
        }
        else if (key == Key.Tab || key == Key.Tab.WithShift)
        {
            MoveFocus(key == Key.Tab ? 1 : -1);
            key.Handled = true;
        }
    }

    // The wheel scrolls the content wherever the pointer is over it, a control included.
    private void OnAppMouse(object? sender, Mouse mouse)
    {
        if (_modal is not null || !_content.Visible || !_content.FrameToScreen().Contains(mouse.ScreenPosition))
        {
            return;
        }

        // @bodyshell:if agents
        int wheel = mouse.Flags.HasFlag(MouseFlags.WheeledDown) ? 3 : mouse.Flags.HasFlag(MouseFlags.WheeledUp) ? -3 : 0;
        if (wheel != 0 && _content.Page?.Wheel(wheel) == true)
        {
            mouse.Handled = true;
            return;
        }

        // @bodyshell:end
        if (mouse.Flags.HasFlag(MouseFlags.WheeledDown))
        {
            _content.ScrollBy(3);
            mouse.Handled = true;
        }
        else if (mouse.Flags.HasFlag(MouseFlags.WheeledUp))
        {
            _content.ScrollBy(-3);
            mouse.Handled = true;
        }
    }

    // The focus moved, by a key or by a click: the shell notes whether it is in the pane or in the content.
    private void OnFocusedChanged(object? sender, EventArgs e)
    {
        if (!_arranging && _modal is null && !TooSmall)
        {
            if (_pane.HasFocus)
            {
                _focusInPane = true;
            }
            else if (_content.HasFocus)
            {
                _focusInPane = false;
                _control = FocusedControl() ?? _control;
            }
        }

        Redraw();
    }

    // The terminal said its own colours: the "System" theme follows its background.
    private void OnTerminalColours(object? sender, ValueChangedEventArgs<Terminal.Gui.Drawing.Attribute?> e)
    {
        if (Theme.Dark != Dark)
        {
            Build();
        }
    }

    // 24-bit colours, or the 16 colours of the terminal for the fallbacks.
    private void ApplyColours()
    {
        if (_app?.Driver is { } driver)
        {
            driver.Force16Colors = Theme.Force16Colors;
        }
    }

    private void ShowPage()
    {
        if (!_pages.TryGetValue(Current, out Page? page))
        {
            page = PageList.Create(Current, this);
            _pages[Current] = page;
        }

        _control = null;
        _content.Show(page);
    }

    // The place, among the controls of the page, of the one that last had the focus; the first when none had it.
    private int LastControl() =>
        _control is null ? 0 : Math.Max(0, _content.Page?.Controls.ToList().IndexOf(_control) ?? 0);

    // The control of the page that holds the focus, if one does.
    private View? FocusedControl() => _content.Page?.Controls.FirstOrDefault(control => control.HasFocus);

    private void FocusContent(int control)
    {
        IReadOnlyList<View> controls = _content.Page?.Controls ?? [];
        FocusStop(controls.Count == 0 ? _content : controls[Math.Clamp(control, 0, controls.Count - 1)]);
    }

    private void FocusStop(View stop)
    {
        _focusInPane = stop == _pane;
        if (stop != _pane && stop != _content)
        {
            _control = stop;
        }

        stop.SetFocus();
        if (stop != _pane && stop != _content)
        {
            _content.Follow(stop);
        }

        Redraw();
    }

    private void OpenModal(Modal modal)
    {
        _modal = modal;
        modal.Quit = Quit;
        modal.Open(_app!, () =>
        {
            _modal = null;
            _retired.Add(modal);
            Redraw();
        });
        Redraw();
    }

    private void DropToast()
    {
        if (_toastTimeout is not null)
        {
            _app?.RemoveTimeout(_toastTimeout);
            _toastTimeout = null;
        }

        if (_toast is { } toast)
        {
            _toast = null;
            Remove(toast);
            _retired.Add(toast);
            SetNeedsDraw();
        }
    }

    // The header, the pane and the status bar say where the focus and the page are: drawn again when they change.
    private void Redraw()
    {
        _header.SetNeedsDraw();
        _pane.SetNeedsDraw();
        _status.SetNeedsDraw();
    }
}
