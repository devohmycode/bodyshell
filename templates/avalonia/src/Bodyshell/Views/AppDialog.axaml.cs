// Dialog: a modal window with a heading, a body and two actions (AppDialog.axaml). The focus goes to the body's first
// field when it opens, and back to the opener when it closes:
//   var saved = await AppDialog.Show(openButton, new AppDialog { Heading = ..., Body = ..., PrimaryText = ... });

using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.VisualTree;
using Bodyshell.Services;

namespace Bodyshell.Views;

public partial class AppDialog : Window
{
    public static readonly StyledProperty<string?> HeadingProperty =
        AvaloniaProperty.Register<AppDialog, string?>(nameof(Heading));

    public static readonly StyledProperty<object?> BodyProperty =
        AvaloniaProperty.Register<AppDialog, object?>(nameof(Body));

    public static readonly StyledProperty<string?> PrimaryTextProperty =
        AvaloniaProperty.Register<AppDialog, string?>(nameof(PrimaryText));

    public static readonly StyledProperty<string?> SecondaryTextProperty =
        AvaloniaProperty.Register<AppDialog, string?>(nameof(SecondaryText));

    /// <summary>The dialog's title, in its title bar and at its top.</summary>
    public string? Heading
    {
        get => GetValue(HeadingProperty);
        set => SetValue(HeadingProperty, value);
    }

    /// <summary>What the dialog holds: a text, a form.</summary>
    public object? Body
    {
        get => GetValue(BodyProperty);
        set => SetValue(BodyProperty, value);
    }

    /// <summary>The accent button, also chosen by Enter. The dialog gives true.</summary>
    public string? PrimaryText
    {
        get => GetValue(PrimaryTextProperty);
        set => SetValue(PrimaryTextProperty, value);
    }

    /// <summary>The other button, also chosen by Escape. The dialog gives false.</summary>
    public string? SecondaryText
    {
        get => GetValue(SecondaryTextProperty);
        set => SetValue(SecondaryTextProperty, value);
    }

    public AppDialog()
    {
        InitializeComponent();
        Motion.Track(this);
        UiZoom.Track(this);
        Opened += (_, _) => FocusFirst();
    }

    /// <summary>
    /// Shown over a window, the dialog takes its icon and its look (the material-you class, which ThemeService sets on
    /// the app's windows), so that it needs nothing of the app's own services.
    /// </summary>
    protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
    {
        base.OnPropertyChanged(change);
        if (change.Property == OwnerProperty && Owner is Window owner)
        {
            Icon ??= owner.Icon;
            Classes.Set("material-you", owner.Classes.Contains("material-you"));
        }
    }

    /// <summary>Opens the dialog over <paramref name="opener"/>'s window and gives the focus back to it afterwards.</summary>
    public static async Task<bool> Show(Control opener, AppDialog dialog)
    {
        if (TopLevel.GetTopLevel(opener) is not Window owner)
            return false;
        var result = await dialog.ShowDialog<bool>(owner);
        opener.Focus(NavigationMethod.Tab);
        return result;
    }

    private void FocusFirst()
    {
        var first = BodyPresenter.GetVisualDescendants().OfType<InputElement>().FirstOrDefault(e => e.Focusable && e.IsEffectivelyEnabled);
        (first ?? PrimaryButton).Focus(NavigationMethod.Tab);
    }

    private void OnPrimary(object? sender, RoutedEventArgs e) => Close(true);

    private void OnSecondary(object? sender, RoutedEventArgs e) => Close(false);
}
