using Avalonia;
using Avalonia.Controls;
using Avalonia.Input;
using Avalonia.Input.Platform;
using Avalonia.Interactivity;
using Bodyshell.ViewModels.Pages;

namespace Bodyshell.Views.Pages;

/// <summary>
/// The file browser's keyboard and clipboard: Enter or a double click opens, Backspace or Alt+Left goes back, Alt+Right
/// forward, Alt+Up up, F5 refreshes, Ctrl+L edits the path, Ctrl+F filters.
/// </summary>
public partial class FilesPage : UserControl
{
    public FilesPage()
    {
        InitializeComponent();
        AddHandler(KeyDownEvent, OnPageKeyDown, RoutingStrategies.Tunnel);
        DataContextChanged += (_, _) =>
        {
            if (Vm is { } vm)
                vm.PropertyChanged += (_, e) =>
                {
                    if (e.PropertyName == nameof(FilesPageViewModel.IsEditingPath) && vm.IsEditingPath)
                    {
                        PathBox.Focus();
                        PathBox.SelectAll();
                    }
                };
        };
        // Keep the end of the path (the open folder) in sight when the path is longer than the bar.
        CrumbScroller.PropertyChanged += (_, e) =>
        {
            if (e.Property == ScrollViewer.ExtentProperty || e.Property == ScrollViewer.ViewportProperty)
                CrumbScroller.Offset = new Vector(double.PositiveInfinity, 0);
        };
    }

    // Below these widths of the folder pane the Kind column, then the Modified column, give way to the name.
    private void OnFolderCardSizeChanged(object? sender, SizeChangedEventArgs e)
    {
        FolderCard.Classes.Set("narrow", e.NewSize.Width < 600);
        FolderCard.Classes.Set("narrower", e.NewSize.Width < 460);
    }

    private FilesPageViewModel? Vm => DataContext as FilesPageViewModel;

    private void OnItemDoubleTapped(object? sender, TappedEventArgs e)
    {
        if (e.Source is Control { DataContext: FileRow row })
            Vm?.OpenCommand.Execute(row);
    }

    private void OnListKeyDown(object? sender, KeyEventArgs e)
    {
        if (e.Key == Key.Enter && Vm?.SelectedRow is { } row)
        {
            Vm.OpenCommand.Execute(row);
            e.Handled = true;
        }
    }

    private void OnPageKeyDown(object? sender, KeyEventArgs e)
    {
        if (Vm is not { } vm || e.Source is TextBox && e.Key != Key.F5)
            return;
        var command = (e.Key, e.KeyModifiers) switch
        {
            (Key.Back, KeyModifiers.None) or (Key.Left, KeyModifiers.Alt) => vm.BackCommand,
            (Key.Right, KeyModifiers.Alt) => vm.ForwardCommand,
            (Key.Up, KeyModifiers.Alt) => vm.UpCommand,
            (Key.F5, _) => vm.RefreshCommand,
            (Key.L, KeyModifiers.Control) or (Key.L, KeyModifiers.Meta) => vm.EditPathCommand,
            _ => null,
        };
        if (command is not null)
        {
            if (command.CanExecute(null))
                command.Execute(null);
            e.Handled = true;
        }
        else if (e.Key == Key.F && e.KeyModifiers is KeyModifiers.Control or KeyModifiers.Meta)
        {
            FilterBox.Focus();
            e.Handled = true;
        }
    }

    // Leaving the path box without Enter keeps the folder as it was.
    private void OnPathLostFocus(object? sender, RoutedEventArgs e) => Vm?.CancelPathCommand.Execute(null);

    private void OnOpenItem(object? sender, RoutedEventArgs e)
    {
        if (sender is MenuItem { DataContext: FileRow row })
            Vm?.OpenCommand.Execute(row);
    }

    private async void OnCopyItemPath(object? sender, RoutedEventArgs e)
    {
        if (sender is MenuItem { DataContext: FileRow row })
            await CopyAsync(row.Entry.FullPath);
    }

    /// <summary>The chosen item's path, or the folder's.</summary>
    private async void OnCopyPath(object? sender, RoutedEventArgs e)
    {
        if (Vm is { } vm)
            await CopyAsync(vm.SelectedRow?.Entry.FullPath ?? vm.CurrentPath);
    }

    private async Task CopyAsync(string text)
    {
        if (TopLevel.GetTopLevel(this)?.Clipboard is { } clipboard)
            await clipboard.SetTextAsync(text);
    }
}
