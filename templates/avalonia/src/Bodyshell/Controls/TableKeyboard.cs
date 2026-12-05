// Table keyboard: Avalonia's TableView is a single tab stop that lands on its first header, so Tab never reaches the
// rows; only an arrow pressed on a header goes down to them. Styles/Controls.axaml sets TableKeyboard.IsEnabled on
// every TableView, which then takes these stops in turn:
//   - each header that holds a control (the sort buttons of TableSort), one after the other;
//   - the rows, as one stop: Tab lands on the selected row (the first one when none is), the arrows, Home, End, Page Up
//     and Page Down move and select, and the next Tab leaves the table.
// A row's accessible name is its item's ToString(): give the row type one that reads the row (the gallery's SampleFile
// answers with its four cells).

using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Presenters;
using Avalonia.Input;
using Avalonia.VisualTree;

namespace Bodyshell.Controls;

public static class TableKeyboard
{
    public static readonly AttachedProperty<bool> IsEnabledProperty =
        AvaloniaProperty.RegisterAttached<TableView, bool>("IsEnabled", typeof(TableKeyboard));

    public static bool GetIsEnabled(TableView table) => table.GetValue(IsEnabledProperty);

    public static void SetIsEnabled(TableView table, bool value) => table.SetValue(IsEnabledProperty, value);

    static TableKeyboard()
    {
        IsEnabledProperty.Changed.AddClassHandler<TableView>((table, e) =>
        {
            if (e.NewValue is true)
            {
                // The headers and the rows each take their turn, instead of the whole table being one stop.
                KeyboardNavigation.SetTabNavigation(table, KeyboardNavigationMode.Continue);
                table.TemplateApplied += OnTemplateApplied;
                table.SelectionChanged += OnSelectionChanged;
                table.GotFocus += OnGotFocus;
                if (Rows(table) is { } rows)
                    KeyboardNavigation.SetTabNavigation(rows, KeyboardNavigationMode.Once);
            }
            else
            {
                table.ClearValue(KeyboardNavigation.TabNavigationProperty);
                table.TemplateApplied -= OnTemplateApplied;
                table.SelectionChanged -= OnSelectionChanged;
                table.GotFocus -= OnGotFocus;
            }
        });
    }

    /// <summary>The part of the template that holds the rows (not the headers).</summary>
    private static ItemsPresenter? Rows(TableView table) =>
        table.GetVisualDescendants().OfType<ItemsPresenter>().FirstOrDefault(p => p.Name == "PART_ItemsPresenter");

    private static void OnTemplateApplied(object? sender, Avalonia.Controls.Primitives.TemplateAppliedEventArgs e)
    {
        if (sender is TableView table && e.NameScope.Find<ItemsPresenter>("PART_ItemsPresenter") is { } rows)
        {
            KeyboardNavigation.SetTabNavigation(rows, KeyboardNavigationMode.Once);
            Remember(table, table.ContainerFromIndex(table.SelectedIndex));
        }
    }

    // Tab comes back to the selected row, wherever the selection came from (the arrows, a click, the view model).
    private static void OnSelectionChanged(object? sender, SelectionChangedEventArgs e)
    {
        if (sender is TableView table && table.SelectedIndex >= 0)
            Remember(table, table.ContainerFromIndex(table.SelectedIndex));
    }

    private static void OnGotFocus(object? sender, FocusChangedEventArgs e)
    {
        if (sender is TableView table && (e.Source as Visual)?.FindAncestorOfType<TableViewRow>(includeSelf: true) is { } row)
            Remember(table, row);
    }

    private static void Remember(TableView table, Control? row)
    {
        if (row is not null && Rows(table) is { } rows)
            KeyboardNavigation.SetTabOnceActiveElement(rows, row);
    }
}
