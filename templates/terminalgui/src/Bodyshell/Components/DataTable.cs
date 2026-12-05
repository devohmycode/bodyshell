using Bodyshell.Theming;
using Terminal.Gui.Drawing;
using Terminal.Gui.Input;
using Terminal.Gui.Views;

namespace Bodyshell.Components;

/// <summary>
/// A table in a titled box, on Terminal.Gui's <see cref="TableView"/>: a header, then rows; ↑ ↓ (or k j), Home and End
/// move between the rows, a click selects the row under it.
/// </summary>
public sealed class DataTable : TableView, IControl
{
    public DataTable(Theme theme, string title, IReadOnlyList<string> columns, IReadOnlyList<IReadOnlyList<string>> rows)
    {
        Dictionary<string, Func<IReadOnlyList<string>, object>> cells = [];
        for (int i = 0; i < columns.Count; i++)
        {
            int column = i;
            cells[columns[i]] = row => column < row.Count ? row[column] : string.Empty;
        }

        Table = new EnumerableTableSource<IReadOnlyList<string>>(rows, cells);
        FullRowSelect = true;
        MultiSelect = false;
        Style.ShowVerticalCellLines = false;
        Style.ShowVerticalHeaderLines = false;
        Style.ShowHorizontalHeaderOverline = false;
        Style.ShowHorizontalBottomLine = false;
        Style.ExpandLastColumn = true;
        Style.AlwaysShowHeaders = true;
        Box.Frame(this, theme.Page, title);
        Padding.Thickness = new Thickness(1, 0, 1, 0);
        // The header, its rule and the rows, inside the box.
        Height = rows.Count + 4;
        // Letters are the shell's keys (q, ?, the digits), not a search in the table.
        CollectionNavigator = null;
        KeyBindings.Add(Key.K, Command.Up);
        KeyBindings.Add(Key.J, Command.Down);
    }

    public ControlKind Kind => ControlKind.Table;

    /// <summary>The row under the pointer.</summary>
    public int Row => Value?.SelectedCell.Y ?? 0;
}
