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
        App.Theme.ApplyWindowClass(this);
        UiZoom.Track(this);
        Opened += (_, _) => CancelButton.Focus(NavigationMethod.Tab);
    }

    private void OnConfirm(object? sender, RoutedEventArgs e) => Close(true);

    private void OnCancel(object? sender, RoutedEventArgs e) => Close(false);
}
