// The shell with the keys: the navigation is reached with Tab and its arrows change the page.

using Avalonia.Controls;
using Avalonia.Input;
using Bodyshell.ViewModels;

namespace Bodyshell.Tests;

public class ShellTests
{
    [Fact]
    public Task Tab_reaches_the_navigation_and_the_arrows_change_the_page() => Ui.Run(() =>
    {
        var window = Ui.MainWindow();
        var vm = (MainWindowViewModel)window.DataContext!;
        Assert.Equal("nav.home", vm.SelectedItem?.TitleKey);

        window.TabTo(e => e is ListBoxItem);
        Assert.Equal("nav.home", (window.FocusedAs<ListBoxItem>()?.DataContext as NavItem)?.TitleKey);

        window.Press(PhysicalKey.ArrowDown);
        Assert.Equal(vm.Items[1], vm.SelectedItem);
        window.Press(PhysicalKey.End);
        Assert.Equal(vm.Items[^1], vm.SelectedItem);
        window.Press(PhysicalKey.Home);
        Assert.Equal(vm.Items[0], vm.SelectedItem);
        window.Close();
    });
}
