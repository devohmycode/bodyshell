using Bodyshell.Theming;
using Terminal.Gui.ViewBase;

namespace Bodyshell.Components;

/// <summary>
/// A row of a settings page: a label, the control or the value beside it, and a hint under them. The label takes the
/// accent while its control has the focus.
/// </summary>
public sealed class SettingRow : View, IFlowItem
{
    private readonly Paragraph _label;
    private readonly View _value;
    private readonly Paragraph? _hint;
    private readonly Func<int, int> _labelWidth;

    /// <param name="value">The control, or a <see cref="Paragraph"/> for a value that is only shown.</param>
    /// <param name="labelWidth">The width of the label column for a width of the page.</param>
    public SettingRow(Theme theme, string label, View value, string? hint, Func<int, int> labelWidth)
    {
        _value = value;
        _labelWidth = labelWidth;
        CanFocus = true;
        _label = new Paragraph(label, theme.Page, theme.Page.Text);
        Add(_label, value);
        if (hint is not null)
        {
            _hint = new Paragraph(hint, theme.Page, theme.Page.Muted) { X = 2 };
            Add(_hint);
        }

        value.HasFocusChanged += (_, _) =>
        {
            _label.SetScheme(theme.Page.Only(value.HasFocus ? theme.Page.Focus : theme.Page.Text));
            _label.SetNeedsDraw();
        };
    }

    public int Fit(int width)
    {
        int labelWidth = Math.Min(_labelWidth(width), Math.Max(1, width - 8));
        _label.Fit(labelWidth);
        _label.Height = 1;
        // The value stands beside the label, or under it when there is no room.
        bool beside = _value is not IFixedWidth sized || labelWidth + sized.Columns <= width;
        int x = beside ? labelWidth : 2;
        _value.X = x;
        _value.Y = beside ? 0 : 1;
        int rows = (beside ? 0 : 1) + (_value is IFlowItem item ? item.Fit(Math.Max(1, width - x)) : 1);
        if (_hint is not null)
        {
            _hint.Y = rows;
            rows += _hint.Fit(Math.Max(1, width - 2));
        }

        Width = Math.Max(1, width);
        Height = rows;
        return rows;
    }

    /// <summary>The label column of a page of settings: 29 columns on a wide page, else just wider than the longest label.</summary>
    public static Func<int, int> LabelWidth(IEnumerable<string> labels)
    {
        int longest = labels.Select(TextTools.Width).DefaultIfEmpty(0).Max();
        return width => width >= 90 ? 29 : longest + 2;
    }
}
