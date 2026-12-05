using Bodyshell.Theming;
using Terminal.Gui.App;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.ViewBase;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// A dialog over the app, on the theme's surface. It opens without a loop of its own: <see cref="Open"/> puts it on
/// top of the app's views, where it takes the keys until <see cref="Close"/> takes it off. The app's own loop keeps
/// turning under it, and a test can press its keys one by one.
/// </summary>
public abstract class Modal : Dialog
{
    private SessionToken? _session;
    private Action? _closed;

    protected Modal(Theme theme, string title)
    {
        Theme = theme;
        // No shadow, and no row and column kept for one (null, not ShadowStyles.None, gives the room back).
        ShadowStyle = null;
        Arrangement = ViewArrangement.Overlapped;
        ButtonAlignment = Alignment.Center;
        SetScheme(theme.Raised.Scheme);
        Box.Frame(this, theme.Raised, title);
    }

    protected Theme Theme { get; }

    /// <summary>Whether the dialog is on screen.</summary>
    public bool IsOpen => _session is not null;

    /// <summary>Called when q is pressed in the dialog: the app quits.</summary>
    public Action? Quit { get; set; }

    /// <summary>Puts the dialog on screen; <paramref name="closed"/> is called once it has left.</summary>
    public void Open(IApplication app, Action? closed = null)
    {
        if (IsOpen)
        {
            return;
        }

        _closed = closed;
        _session = app.Begin(this);
        Opened();
    }

    /// <summary>Takes the dialog off the screen.</summary>
    public void Close()
    {
        if (_session is not { } session)
        {
            return;
        }

        _session = null;
        App?.End(session);
        _closed?.Invoke();
    }

    /// <summary>Called once the dialog is on screen: the place to choose where the focus starts.</summary>
    protected virtual void Opened()
    {
    }

    protected override bool OnKeyDown(Key key)
    {
        if (TextTools.IsChar(key, 'q'))
        {
            Close();
            Quit?.Invoke();
            return true;
        }

        return base.OnKeyDown(key);
    }
}

/// <summary>
/// A confirmation in the middle of the screen: ← → or Tab choose a button, Enter presses it, Esc cancels. A dialog
/// that deletes something starts on "Cancel", and its confirmation is in the danger colour.
/// </summary>
public sealed class ConfirmDialog : Modal
{
    private readonly AppButton _confirm;
    private readonly AppButton _cancel;
    private readonly bool _danger;
    private readonly Action<bool> _answered;
    private bool _answeredOnce;

    /// <param name="answered">Called once, with whether the confirmation was pressed.</param>
    public ConfirmDialog(Theme theme, string title, string message, string confirm, string cancel, bool danger, Action<bool> answered, int screenWidth = 80)
        : base(theme, title)
    {
        _danger = danger;
        _answered = answered;
        int width = Math.Clamp(screenWidth - 8, 20, 52);
        Paragraph text = new(message, theme.Raised, theme.Raised.Text) { X = 1, Y = 1 };
        int rows = text.Fit(Math.Min(width, Math.Max(TextTools.Width(message), TextTools.Width(title) + 4)));
        text.Height = rows;
        Add(text);

        _confirm = new AppButton(confirm, () => Answer(true));
        _cancel = new AppButton(cancel, () => Answer(false));
        if (danger)
        {
            _confirm.SetScheme(new Scheme(theme.Raised.Scheme) { Normal = theme.Raised.Danger });
        }

        AddButton(_confirm);
        AddButton(_cancel);
        // No default button: the one that has the focus is the one Enter presses.
        _confirm.IsDefault = false;
        _cancel.IsDefault = false;
        // Two columns between the buttons.
        _confirm.Margin.Thickness = new Thickness(0, 0, 1, 0);
    }

    protected override void Opened() => (_danger ? _cancel : _confirm).SetFocus();

    protected override bool OnKeyDown(Key key)
    {
        if (key == Key.Esc)
        {
            Answer(false);
            return true;
        }

        if (key == Key.CursorLeft || key == Key.CursorRight || key == Key.Tab || key == Key.Tab.WithShift
            || TextTools.IsChar(key, 'h') || TextTools.IsChar(key, 'l'))
        {
            (_confirm.HasFocus ? _cancel : _confirm).SetFocus();
            return true;
        }

        return base.OnKeyDown(key);
    }

    private void Answer(bool confirmed)
    {
        if (_answeredOnce)
        {
            return;
        }

        _answeredOnce = true;
        Close();
        _answered(confirmed);
    }
}
