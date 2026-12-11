// Table sort: Avalonia's TableView (a read-only table, in Avalonia since 12.1) keeps its header in sight and selects
// rows with the mouse and the arrows, but has no sorting of its own. A TableSort is one column's sort state, which its
// header shows (IsAscending, IsDescending); TableSort.Sort orders the rows by that column, ascending first and then
// descending on the next click, in place (the selected row stays selected).

using System.Collections.ObjectModel;
using System.ComponentModel;

namespace Bodyshell.Controls;

public sealed class TableSort(string key) : INotifyPropertyChanged
{
    private ListSortDirection? _direction;

    public event PropertyChangedEventHandler? PropertyChanged;

    /// <summary>The column's key, as the header's sort command passes it.</summary>
    public string Key { get; } = key;

    /// <summary>How the rows are sorted by this column; null when they are not.</summary>
    public ListSortDirection? Direction
    {
        get => _direction;
        set
        {
            if (_direction == value)
                return;
            _direction = value;
            foreach (var name in (string[])[nameof(Direction), nameof(IsAscending), nameof(IsDescending)])
                PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
        }
    }

    public bool IsAscending => Direction == ListSortDirection.Ascending;

    public bool IsDescending => Direction == ListSortDirection.Descending;

    /// <summary>Sorts <paramref name="rows"/> by <paramref name="column"/>, whose direction turns; the other columns lose theirs.</summary>
    public static void Sort<TRow, TKey>(ObservableCollection<TRow> rows, IEnumerable<TableSort> columns, TableSort column,
        Func<TRow, TKey> key, IComparer<TKey>? comparer = null)
    {
        var direction = column.IsAscending ? ListSortDirection.Descending : ListSortDirection.Ascending;
        foreach (var other in columns)
            other.Direction = null;
        column.Direction = direction;
        var sorted = direction == ListSortDirection.Ascending
            ? rows.OrderBy(key, comparer).ToList()
            : rows.OrderByDescending(key, comparer).ToList();
        // Moves, not a new list: the TableView keeps its selection and its scroll position.
        for (var i = 0; i < sorted.Count; i++)
        {
            var from = rows.IndexOf(sorted[i]);
            if (from != i)
                rows.Move(from, i);
        }
    }
}
