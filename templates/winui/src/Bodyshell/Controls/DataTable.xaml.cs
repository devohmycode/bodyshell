// The table: rows and columns under a header that stays in sight while the rows scroll. A click on a column's
// header, or Enter or Space on it, sorts by that column, and again the other way; the mouse and the arrows select a
// row. WinUI 3 has no data grid, so the template writes this one on a ListView, whose rows are made only as they
// come into view.
//
// Give it Columns (a header, a width, a cell's text, what to sort by) and ItemsSource; call Refresh() when the
// language changes, so that the headers and the cells are read again. What assistive technology hears of the sort
// comes from the app's texts (table.sorted_ascending, table.sorted_descending), unless the page gives its own.

using Bodyshell.Services;
using Microsoft.UI.Text;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;

namespace Bodyshell.Controls;

/// <summary>A column of a DataTable.</summary>
public sealed class DataTableColumn
{
    /// <summary>The header's text.</summary>
    public string Header { get; set; } = "";

    /// <summary>The column's width: a share of what is left (1*), or pixels for a short value.</summary>
    public GridLength Width { get; set; } = new(1, GridUnitType.Star);

    /// <summary>The text of the column's cell in a row.</summary>
    public Func<object, string> Text { get; set; } = _ => "";

    /// <summary>What the column sorts by, when it is not the text: a number, a date.</summary>
    public Func<object, IComparable>? SortKey { get; set; }

    /// <summary>Right for numbers.</summary>
    public TextAlignment Alignment { get; set; } = TextAlignment.Left;
}

public sealed partial class DataTable : UserControl
{
    private static Localizer Loc => Localizer.Current;

    private readonly List<(Button Button, TextBlock Label, FontIcon Arrow)> _headers = [];
    private List<object> _items = [];
    private int _sortColumn = -1;
    private bool _descending;
    // A row's Grid is recycled: one laid out for other columns is laid out again.
    private int _layout;

    public DataTable()
    {
        InitializeComponent();
    }

    public IList<DataTableColumn> Columns { get; } = new List<DataTableColumn>();

    /// <summary>The rows, one object each; the columns read their cells from it.</summary>
    public IEnumerable<object> ItemsSource
    {
        get => _items;
        set
        {
            _items = [.. value];
            Refresh();
        }
    }

    public object? SelectedItem
    {
        get => Rows.SelectedItem;
        set => Rows.SelectedItem = value;
    }

    public event SelectionChangedEventHandler? SelectionChanged;

    /// <summary>The table's name for assistive technology.</summary>
    public string Label
    {
        get => AutomationProperties.GetName(Rows);
        set => AutomationProperties.SetName(Rows, value);
    }

    /// <summary>
    /// What assistive technology hears after the name of the column the rows are sorted by; by default the app's text
    /// in the current language.
    /// </summary>
    public string? SortedAscendingText { get; set; }

    public string? SortedDescendingText { get; set; }

    /// <summary>Lays the header out again and reads every cell again, keeping the sort and the selected row.</summary>
    public void Refresh()
    {
        _layout++;
        HeaderRow.Children.Clear();
        HeaderRow.ColumnDefinitions.Clear();
        _headers.Clear();
        for (var i = 0; i < Columns.Count; i++)
        {
            var column = Columns[i];
            HeaderRow.ColumnDefinitions.Add(new ColumnDefinition { Width = column.Width });
            var label = new TextBlock { FontWeight = FontWeights.SemiBold, TextTrimming = TextTrimming.CharacterEllipsis };
            var arrow = new FontIcon { FontSize = 10 };
            var button = new Button
            {
                Style = (Style)Application.Current.Resources["SubtleButtonStyle"],
                HorizontalAlignment = HorizontalAlignment.Stretch,
                HorizontalContentAlignment = column.Alignment == TextAlignment.Right ? HorizontalAlignment.Right : HorizontalAlignment.Left,
                Padding = new Thickness(8, 5, 8, 6),
                Content = new StackPanel { Orientation = Orientation.Horizontal, Spacing = 6, Children = { label, arrow } },
            };
            var index = i;
            button.Click += (_, _) => SortBy(index);
            Grid.SetColumn(button, i);
            HeaderRow.Children.Add(button);
            _headers.Add((button, label, arrow));
        }
        UpdateHeader();
        ShowRows();
    }

    /// <summary>Sorts by a column; the same column again sorts the other way.</summary>
    public void SortBy(int column)
    {
        _descending = column == _sortColumn && !_descending;
        _sortColumn = column;
        // The header's buttons stay, so that the one just pressed keeps the focus.
        UpdateHeader();
        ShowRows();
    }

    private void UpdateHeader()
    {
        for (var i = 0; i < _headers.Count; i++)
        {
            var (button, label, arrow) = _headers[i];
            var header = Columns[i].Header;
            var sorted = i == _sortColumn;
            label.Text = header;
            arrow.Glyph = _descending ? "" : "";
            arrow.Visibility = sorted ? Visibility.Visible : Visibility.Collapsed;
            var state = _descending
                ? SortedDescendingText ?? Loc.Get("table.sorted_descending")
                : SortedAscendingText ?? Loc.Get("table.sorted_ascending");
            AutomationProperties.SetName(button, sorted && state.Length > 0 ? $"{header}, {state}" : header);
        }
    }

    private void ShowRows()
    {
        var selected = Rows.SelectedItem;
        IEnumerable<object> rows = _items;
        if (_sortColumn >= 0 && _sortColumn < Columns.Count)
        {
            var column = Columns[_sortColumn];
            var key = column.SortKey ?? (item => column.Text(item));
            rows = _descending
                ? rows.OrderByDescending(key, Comparer<IComparable>.Default)
                : rows.OrderBy(key, Comparer<IComparable>.Default);
        }
        Rows.ItemsSource = rows.ToList();
        if (selected is not null && _items.Contains(selected)) Rows.SelectedItem = selected;
    }

    private void Rows_ContainerContentChanging(ListViewBase sender, ContainerContentChangingEventArgs args)
    {
        if (args.InRecycleQueue || args.ItemContainer.ContentTemplateRoot is not Grid cells) return;
        if (cells.Tag is not int layout || layout != _layout) LayOut(cells);
        for (var i = 0; i < Columns.Count; i++) ((TextBlock)cells.Children[i]).Text = Columns[i].Text(args.Item);
        // A row reads as "Name: report.pdf, Size: 12 KB…".
        AutomationProperties.SetName(args.ItemContainer, string.Join(", ", Columns.Select(c => $"{c.Header}: {c.Text(args.Item)}")));
        args.Handled = true;
    }

    private void LayOut(Grid cells)
    {
        cells.Tag = _layout;
        cells.Children.Clear();
        cells.ColumnDefinitions.Clear();
        for (var i = 0; i < Columns.Count; i++)
        {
            cells.ColumnDefinitions.Add(new ColumnDefinition { Width = Columns[i].Width });
            var text = new TextBlock
            {
                Margin = new Thickness(8, 0, 8, 0),
                VerticalAlignment = VerticalAlignment.Center,
                TextAlignment = Columns[i].Alignment,
                TextTrimming = TextTrimming.CharacterEllipsis,
            };
            Grid.SetColumn(text, i);
            cells.Children.Add(text);
        }
    }

    private void Rows_SelectionChanged(object sender, SelectionChangedEventArgs e) => SelectionChanged?.Invoke(this, e);
}
