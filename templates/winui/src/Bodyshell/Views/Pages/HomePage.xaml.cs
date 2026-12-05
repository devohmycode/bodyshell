using Bodyshell.Services;
using Bodyshell.Views;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;

namespace Bodyshell.Views.Pages;

public sealed partial class HomePage : LocalizedPage
{
    public HomePage()
    {
        InitializeComponent();
    }

    protected override void UpdateTexts() => Bindings.Update();

    private void OpenAppearance_Click(object sender, RoutedEventArgs e) => App.Window?.Open("appearance");
}
