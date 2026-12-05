using Avalonia.Controls;
using Avalonia.Interactivity;
using Bodyshell.ViewModels;

namespace Bodyshell.Views.Pages;

public partial class HomePage : UserControl
{
    public HomePage() => InitializeComponent();

    // @bodyshell:if gallery
    private void OnOpenComponents(object? sender, RoutedEventArgs e) => Shell?.Navigate("nav.components");
    // @bodyshell:end

    private void OnOpenAppearance(object? sender, RoutedEventArgs e) => Shell?.Navigate("nav.appearance");

    private MainWindowViewModel? Shell => TopLevel.GetTopLevel(this)?.DataContext as MainWindowViewModel;
}
