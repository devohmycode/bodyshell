using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Bodyshell.Services;

namespace Bodyshell.Views;

public partial class ConfirmDialog : Window
{
    public ConfirmDialog()
    {
        InitializeComponent();
        Motion.Track(this);
        UiZoom.Track(this);
        Opened += (_, _) => CancelButton.Focus(NavigationMethod.Tab);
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

    private void OnConfirm(object? sender, RoutedEventArgs e) => Close(true);

    private void OnCancel(object? sender, RoutedEventArgs e) => Close(false);
}
