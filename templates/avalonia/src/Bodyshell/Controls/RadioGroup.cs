// Radio group: the keyboard of a group of RadioButtons, which Avalonia leaves out. Set RadioGroup.IsEnabled="True" on
// the panel that holds them:
//   - the group is one tab stop, the checked button's (KeyboardNavigation.TabNavigation="Once");
//   - the arrows move to the previous or next button and check it, wrapping at the ends (left and right follow the
//     reading direction, so they swap in Arabic).
// Give the panel an accessible name (AutomationProperties.Name): it is the group's label.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.Interactivity;
using Avalonia.LogicalTree;
using Avalonia.Media;
using Avalonia.VisualTree;

namespace Bodyshell.Controls;

public static class RadioGroup
{
    public static readonly AttachedProperty<bool> IsEnabledProperty =
        AvaloniaProperty.RegisterAttached<Panel, bool>("IsEnabled", typeof(RadioGroup));

    public static bool GetIsEnabled(Panel panel) => panel.GetValue(IsEnabledProperty);

    public static void SetIsEnabled(Panel panel, bool value) => panel.SetValue(IsEnabledProperty, value);

    static RadioGroup()
    {
        IsEnabledProperty.Changed.AddClassHandler<Panel>((panel, e) =>
        {
            if (e.NewValue is true)
            {
                KeyboardNavigation.SetTabNavigation(panel, KeyboardNavigationMode.Once);
                panel.AddHandler(InputElement.KeyDownEvent, OnKeyDown);
                panel.AddHandler(ToggleButton.IsCheckedChangedEvent, OnCheckedChanged);
                panel.AttachedToLogicalTree += OnAttached;
                RememberChecked(panel);
            }
            else
            {
                panel.RemoveHandler(InputElement.KeyDownEvent, OnKeyDown);
                panel.RemoveHandler(ToggleButton.IsCheckedChangedEvent, OnCheckedChanged);
                panel.AttachedToLogicalTree -= OnAttached;
            }
        });
    }

    private static List<RadioButton> Buttons(Panel panel) =>
        panel.GetLogicalDescendants().OfType<RadioButton>().Where(b => b.IsEffectivelyEnabled && b.IsVisible).ToList();

    /// <summary>Tab comes back to the checked button, not to the first one.</summary>
    private static void RememberChecked(Panel panel)
    {
        if (Buttons(panel).FirstOrDefault(b => b.IsChecked == true) is { } chosen)
            KeyboardNavigation.SetTabOnceActiveElement(panel, chosen);
    }

    private static void OnAttached(object? sender, LogicalTreeAttachmentEventArgs e)
    {
        if (sender is Panel panel)
            RememberChecked(panel);
    }

    private static void OnCheckedChanged(object? sender, RoutedEventArgs e)
    {
        if (sender is Panel panel)
            RememberChecked(panel);
    }

    private static void OnKeyDown(object? sender, KeyEventArgs e)
    {
        if (sender is not Panel panel || e.KeyModifiers != KeyModifiers.None)
            return;
        var rtl = panel.FlowDirection == FlowDirection.RightToLeft;
        var step = e.Key switch
        {
            Key.Up => -1,
            Key.Down => 1,
            Key.Left => rtl ? 1 : -1,
            Key.Right => rtl ? -1 : 1,
            _ => 0,
        };
        if (step == 0)
            return;
        var buttons = Buttons(panel);
        var current = (e.Source as Visual)?.FindAncestorOfType<RadioButton>(includeSelf: true);
        var index = current is null ? -1 : buttons.IndexOf(current);
        if (buttons.Count == 0 || index < 0)
            return;
        var next = buttons[(index + step + buttons.Count) % buttons.Count];
        next.IsChecked = true;
        next.Focus(NavigationMethod.Directional);
        e.Handled = true;
    }
}
