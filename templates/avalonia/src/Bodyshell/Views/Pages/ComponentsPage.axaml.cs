using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.VisualTree;
using Bodyshell.Controls;
using Bodyshell.ViewModels.Pages;
using Bodyshell.Views;

namespace Bodyshell.Views.Pages;

public partial class ComponentsPage : UserControl
{
    public ComponentsPage()
    {
        InitializeComponent();
        DataContextChanged += (_, _) =>
        {
            if (DataContext is not ComponentsPageViewModel vm)
                return;
            vm.ToastRequested += (kind, title, text, actionText, action) => Toast.Show(this, kind, title, text, actionText, action);
            vm.ProjectFocusRequested += FocusProject;
            vm.PropertyChanged += async (_, e) =>
            {
                // The confirm dialog is a window of its own, modal over the main one (ConfirmDialog.axaml).
                if (e.PropertyName == nameof(ComponentsPageViewModel.IsDialogOpen) && vm.IsDialogOpen
                    && TopLevel.GetTopLevel(this) is Window owner)
                {
                    var confirmed = await new ConfirmDialog().ShowDialog<bool>(owner);
                    vm.CloseDialogCommand.Execute(confirmed ? "ok" : "cancel");
                    OpenDialogButton.Focus(NavigationMethod.Tab);
                }
            };
        };
    }

    protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnAttachedToVisualTree(e);
        // The toast area, made now so that the first toast shows at once.
        if (TopLevel.GetTopLevel(this) is { } top)
            Toast.For(top);
    }

    protected override void OnDetachedFromVisualTree(VisualTreeAttachmentEventArgs e)
    {
        (DataContext as IDisposable)?.Dispose();
        base.OnDetachedFromVisualTree(e);
    }

    private string Text(string key) => this.FindResource(key) as string ?? key;

    // The dialog example: a form in an AppDialog, which gives the focus back to the button when it closes.
    private async void OnRename(object? sender, RoutedEventArgs e)
    {
        if (DataContext is not ComponentsPageViewModel vm)
            return;
        var box = new TextBox { Text = vm.ProjectName };
        var label = new Label { Classes = { "field" }, Content = Text("components.rename.label"), Target = box };
        Avalonia.Automation.AutomationProperties.SetLabeledBy(box, label);
        var dialog = new AppDialog
        {
            Heading = Text("components.rename.title"),
            Body = new StackPanel { Spacing = 4, Children = { label, box } },
            PrimaryText = Text("common.save"),
            SecondaryText = Text("common.cancel"),
        };
        var saved = await AppDialog.Show(RenameButton, dialog);
        vm.Renamed(saved ? box.Text : null);
    }

    // The list example's menu remembers the item it was opened for (a right click selects the row under the pointer
    // first), and forgets it once closed.
    private void OnProjectMenuOpened(object? sender, RoutedEventArgs e)
    {
        if (DataContext is ComponentsPageViewModel vm)
            vm.MenuTarget = vm.SelectedProject;
    }

    private void OnProjectMenuClosed(object? sender, RoutedEventArgs e)
    {
        if (DataContext is ComponentsPageViewModel vm)
            vm.MenuTarget = null;
    }

    // After a duplicate or a delete, the focus goes to the row the list now shows selected, or to the list when empty.
    private void FocusProject(string? project) =>
        Avalonia.Threading.Dispatcher.UIThread.Post(() =>
        {
            if (project is not null)
            {
                ProjectList.ScrollIntoView(project);
                ProjectList.UpdateLayout();
            }
            var row = project is null ? null : ProjectList.ContainerFromItem(project);
            if (row is not null)
                row.Focus(NavigationMethod.Directional);
            else
                ProjectList.Focus(NavigationMethod.Directional);
        }, Avalonia.Threading.DispatcherPriority.Loaded);

    // The list example: a double click opens the item under the pointer.
    private void OnProjectDoubleTapped(object? sender, TappedEventArgs e)
    {
        if (DataContext is ComponentsPageViewModel vm
            && (e.Source as Avalonia.Visual)?.FindAncestorOfType<ListBoxItem>(includeSelf: true)?.DataContext is string project)
            vm.OpenProjectCommand.Execute(project);
    }
}
