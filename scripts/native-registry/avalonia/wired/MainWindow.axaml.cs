using System.Collections.ObjectModel;
using Avalonia.Controls;
using Avalonia.Interactivity;
using NativeApp.Controls;
using NativeApp.Services;

namespace NativeApp;

/// <summary>A row of the table.</summary>
public sealed record Row(string Name, long Size);

public partial class MainWindow : Window
{
    private readonly ObservableCollection<Row> _rows = [new("b.txt", 2), new("a.txt", 3), new("c.txt", 1)];
    private readonly TableSort _byName = new("name");

    public MainWindow()
    {
        InitializeComponent();
        // Reduced motion and the zoom, as the base item's docs say.
        Motion.Track(this);
        UiZoom.Track(this);
        Select.ItemsSource = new[] { "One", "Two" };
        List.ItemsSource = new[] { "One", "Two", "Three" };
        Table.ItemsSource = _rows;
    }

    /// <summary>The rows, as the table shows them.</summary>
    public IReadOnlyList<Row> Rows => _rows;

    public void OnSort(object? sender, RoutedEventArgs e) => TableSort.Sort(_rows, [_byName], _byName, r => r.Name);
}
