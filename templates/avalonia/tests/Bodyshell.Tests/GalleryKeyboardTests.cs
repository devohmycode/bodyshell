// The Components page with the keys, component by component, as docs/gui-components.md asks of the base components;
// and the three things the template adds to Avalonia: the arrows of a radio group (RadioGroup.cs), a tooltip on
// keyboard focus (FocusToolTip.cs), a toast that waits while hovered (Toast.axaml.cs).

using Avalonia;
using Avalonia.Automation.Peers;
using Avalonia.Controls;
using Avalonia.Controls.Notifications;
using Avalonia.Controls.Primitives;
using Avalonia.Input;
using Avalonia.LogicalTree;
using Avalonia.VisualTree;
using Bodyshell.Controls;
using Bodyshell.Services;
using Bodyshell.ViewModels.Pages;
using Bodyshell.Views;
using Bodyshell.Views.Pages;

namespace Bodyshell.Tests;

public class GalleryKeyboardTests
{
    private static (Window Window, ComponentsPage Page, ComponentsPageViewModel Vm) Open()
    {
        var window = Ui.MainWindow("nav.components");
        var page = window.GetLogicalDescendants().OfType<ComponentsPage>().Single();
        return (window, page, (ComponentsPageViewModel)page.DataContext!);
    }

    private static T First<T>(Control root, Func<T, bool>? where = null) where T : Control =>
        root.GetLogicalDescendants().OfType<T>().First(c => where?.Invoke(c) ?? true);

    private static string AccessibleName(IInputElement? element) =>
        element is Control control ? ControlAutomationPeer.CreatePeerForElement(control).GetName() : "";

    private static bool InPage(IInputElement? element) =>
        (element as Visual)?.FindAncestorOfType<ComponentsPage>() is not null;

    // ── the whole page ──

    [Fact]
    public Task Tab_walks_the_page_once_through_and_every_stop_has_a_name() => Ui.Run(() =>
    {
        var (window, _, _) = Open();
        window.TabTo(InPage);
        var stops = new List<IInputElement>();
        while (InPage(window.Focused()) && stops.Count < 100)
        {
            stops.Add(window.Focused()!);
            window.Tab();
        }

        Assert.InRange(stops.Count, 30, 99);
        Assert.Equal(stops.Count, stops.Distinct().Count());
        foreach (var stop in stops)
        {
            var name = AccessibleName(stop);
            Assert.False(string.IsNullOrWhiteSpace(name), $"{stop.GetType().Name} has no accessible name.");
            Assert.DoesNotContain("Avalonia.", name);
        }
        // One stop each for the radio group, the tab row, the list and the table's rows.
        Assert.Single(stops, s => s is RadioButton);
        Assert.Single(stops, s => s is TabItem);
        Assert.Single(stops, s => s is ListBoxItem and not TableViewRow);
        Assert.Single(stops, s => s is TableViewRow);
        // The table's four sort headers come before its rows.
        Assert.Equal(4, stops.Count(s => s is Button { Classes: var c } && c.Contains("sort")));
        window.Close();
    });

    // ── acting and typing ──

    [Fact]
    public Task Button_answers_Enter_and_Space() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        window.TabTo(window.Named<Button>("AccentButton"));
        window.Press(PhysicalKey.Enter);
        Assert.Equal(1, vm.Clicks);
        window.Press(PhysicalKey.Space);
        Assert.Equal(2, vm.Clicks);
        window.Close();
    });

    // ── choosing ──

    [Fact]
    public Task Checkbox_is_mixed_until_Space_sets_every_format() => Ui.Run(() =>
    {
        var (window, page, vm) = Open();
        Assert.Null(vm.AllFormats);
        window.TabTo(First<CheckBox>(page));
        window.Press(PhysicalKey.Space);
        Assert.True(vm.AllFormats);
        Assert.True(vm.ExportPng && vm.ExportJpg && vm.ExportPdf);
        window.Press(PhysicalKey.Space);
        Assert.False(vm.AllFormats);
        window.Close();
    });

    [Fact]
    public Task Switch_answers_Space() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        window.TabTo(window.Named<ToggleSwitch>("NotificationsSwitch"));
        var before = vm.Notifications;
        window.Press(PhysicalKey.Space);
        Assert.NotEqual(before, vm.Notifications);
        window.Close();
    });

    [Fact]
    public Task Radio_group_is_one_tab_stop_and_the_arrows_move_and_choose() => Ui.Run(() =>
    {
        var (window, page, vm) = Open();
        var radios = page.GetLogicalDescendants().OfType<RadioButton>().ToList();
        Assert.Equal(3, radios.Count);

        // Tab lands on the checked button, not on the first one.
        window.TabTo(e => e is RadioButton);
        Assert.Same(radios[1], window.Focused());

        window.Press(PhysicalKey.ArrowDown);
        Assert.Same(radios[2], window.Focused());
        Assert.True(vm.DensitySpacious);
        Assert.False(vm.DensityComfortable);

        // Wraps at the ends, both ways.
        window.Press(PhysicalKey.ArrowDown);
        Assert.Same(radios[0], window.Focused());
        Assert.True(vm.DensityCompact);
        window.Press(PhysicalKey.ArrowUp);
        Assert.Same(radios[2], window.Focused());
        window.Press(PhysicalKey.ArrowLeft);
        Assert.Same(radios[1], window.Focused());
        window.Press(PhysicalKey.ArrowRight);
        Assert.Same(radios[2], window.Focused());
        Assert.True(vm.DensitySpacious);

        // The next Tab leaves the group; Shift+Tab comes back to the checked button.
        window.Tab();
        Assert.IsType<ComboBox>(window.Focused());
        window.ShiftTab();
        Assert.Same(radios[2], window.Focused());
        window.Close();
    });

    [Fact]
    public Task Select_opens_with_Enter_Space_or_AltDown_and_Escape_keeps_the_value() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var box = window.Named<ComboBox>("FormatBox");
        window.TabTo(box);

        window.Press(PhysicalKey.Enter);
        Assert.True(box.IsDropDownOpen);
        window.Press(PhysicalKey.ArrowDown);
        window.Press(PhysicalKey.Escape);
        Assert.False(box.IsDropDownOpen);
        Assert.Equal("PNG", vm.SelectedFormat);
        Assert.Same(box, window.Focused());

        window.Press(PhysicalKey.Space);
        Assert.True(box.IsDropDownOpen);
        window.Press(PhysicalKey.Escape);

        window.Press(PhysicalKey.ArrowDown, RawInputModifiers.Alt);
        Assert.True(box.IsDropDownOpen);
        window.Press(PhysicalKey.ArrowDown);
        window.Press(PhysicalKey.Enter);
        Assert.False(box.IsDropDownOpen);
        Assert.Equal("JPG", vm.SelectedFormat);

        // Closed, the arrows and the first letters move the value.
        window.Press(PhysicalKey.ArrowDown);
        Assert.Equal("WEBP", vm.SelectedFormat);
        window.Type("P");
        Assert.StartsWith("P", vm.SelectedFormat);
        window.Close();
    });

    [Fact]
    public Task Slider_answers_the_arrows_pages_Home_and_End() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        window.TabTo(window.Named<Slider>("VolumeSlider"));
        Assert.Equal(60, vm.Volume);
        window.Press(PhysicalKey.ArrowRight);
        Assert.Equal(65, vm.Volume);
        window.Press(PhysicalKey.ArrowLeft);
        Assert.Equal(60, vm.Volume);
        window.Press(PhysicalKey.PageUp);
        Assert.Equal(80, vm.Volume);
        window.Press(PhysicalKey.PageDown);
        Assert.Equal(60, vm.Volume);
        window.Press(PhysicalKey.End);
        Assert.Equal(100, vm.Volume);
        window.Press(PhysicalKey.Home);
        Assert.Equal(0, vm.Volume);
        window.Close();
    });

    [Fact]
    public Task Tabs_are_one_stop_and_the_arrows_move_between_them() => Ui.Run(() =>
    {
        var (window, _, _) = Open();
        var tabs = window.Named<TabControl>("ProjectTabs");
        window.TabTo(e => e is TabItem);
        Assert.Equal(0, tabs.SelectedIndex);
        window.Press(PhysicalKey.ArrowRight);
        Assert.Equal(1, tabs.SelectedIndex);
        Assert.Same(tabs.ContainerFromIndex(1), window.Focused());
        window.Press(PhysicalKey.ArrowLeft);
        Assert.Equal(0, tabs.SelectedIndex);
        window.Tab();
        Assert.IsNotType<TabItem>(window.Focused());
        window.Close();
    });

    [Fact]
    public Task List_moves_with_the_arrows_Home_End_and_typing_and_Enter_opens() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var list = window.Named<ListBox>("ProjectList");
        window.TabTo(e => e is ListBoxItem item && item.FindAncestorOfType<ListBox>() == list);
        window.Press(PhysicalKey.ArrowDown);
        Assert.Equal(vm.Projects[1], vm.SelectedProject);
        window.Press(PhysicalKey.End);
        Assert.Equal(vm.Projects[^1], vm.SelectedProject);
        window.Press(PhysicalKey.Home);
        Assert.Equal(vm.Projects[0], vm.SelectedProject);
        window.Type("B");
        Assert.StartsWith("B", vm.SelectedProject);
        window.Press(PhysicalKey.Enter);
        Assert.Contains(vm.SelectedProject!, vm.ListStatus);
        window.Close();
    });

    // ── the list's context actions ──

    private static (Window Window, ComponentsPageViewModel Vm, ListBox List) FocusList()
    {
        var (window, _, vm) = Open();
        var list = window.Named<ListBox>("ProjectList");
        window.TabTo(e => e is ListBoxItem item && item.FindAncestorOfType<ListBox>() == list);
        return (window, vm, list);
    }

    [Fact]
    public Task List_menu_opens_from_the_keyboard_on_the_selected_item_and_Escape_gives_the_focus_back() => Ui.Run(() =>
    {
        var (window, vm, list) = FocusList();
        window.Press(PhysicalKey.ArrowDown);
        var row = window.FocusedAs<ListBoxItem>();
        var menu = list.ContextMenu!;

        window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
        Assert.True(menu.IsOpen);
        Assert.Equal(vm.SelectedProject, vm.MenuTarget);
        window.Press(PhysicalKey.Escape);
        Assert.False(menu.IsOpen);
        Assert.Null(vm.MenuTarget);
        Assert.Same(row, window.FocusedAs<ListBoxItem>());

        // The item's actions show the keys that run them.
        Assert.Equal(["F2", "Ctrl+D", "Delete"],
            menu.Items.OfType<MenuItem>().Select(item => item.InputGesture?.ToString()));

        window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
        window.Press(PhysicalKey.ArrowDown);
        Assert.IsType<MenuItem>(window.Focused());
        window.Press(PhysicalKey.Enter);
        Assert.False(menu.IsOpen);
        Assert.Equal("Rename: Notebook", vm.ListStatus);
        window.Close();
    });

    [Fact]
    public Task List_actions_answer_their_keys_and_the_focus_stays_on_a_surviving_row() => Ui.Run(() =>
    {
        var (window, vm, list) = FocusList();
        window.Press(PhysicalKey.ArrowDown); // Notebook
        var count = vm.Projects.Count;

        window.Press(PhysicalKey.D, RawInputModifiers.Control);
        Ui.Settle();
        Assert.Equal(count + 1, vm.Projects.Count);
        Assert.Equal("Notebook (2)", vm.Projects[2]);
        Assert.Equal("Notebook (2)", vm.SelectedProject);
        Assert.Equal("Notebook (2)", window.FocusedAs<ListBoxItem>()?.DataContext);

        // Delete: the row that takes its place gets the selection and the focus.
        window.Press(PhysicalKey.Delete);
        Ui.Settle();
        Assert.Equal(count, vm.Projects.Count);
        Assert.Equal("Mockup", vm.SelectedProject);
        Assert.Equal("Mockup", window.FocusedAs<ListBoxItem>()?.DataContext);
        Assert.Equal("Delete: Notebook (2)", vm.ListStatus);

        // The last row: the focus goes to the one before.
        window.Press(PhysicalKey.End);
        var last = vm.SelectedProject;
        window.Press(PhysicalKey.Delete);
        Ui.Settle();
        Assert.DoesNotContain(last, vm.Projects);
        Assert.Equal(vm.Projects[^1], window.FocusedAs<ListBoxItem>()?.DataContext);
        Assert.Same(list, window.FocusedAs<ListBox>());

        window.Press(PhysicalKey.F2);
        Assert.Equal($"Rename: {vm.Projects[^1]}", vm.ListStatus);
        window.Close();
    });

    [Fact]
    public Task A_menu_opened_before_the_selection_changed_runs_nothing() => Ui.Run(() =>
    {
        var (window, vm, list) = FocusList();
        window.Press(PhysicalKey.Home);
        window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
        var menu = list.ContextMenu!;
        Assert.Equal("Website", vm.MenuTarget);
        var delete = menu.Items.OfType<MenuItem>().Last();

        // Meanwhile something else selected another row (a click, a search, another window).
        vm.SelectedProject = "Archive";
        var before = vm.Projects.ToList();
        delete.Command!.Execute(delete.CommandParameter);
        Assert.Equal(before, vm.Projects);
        Assert.Equal("The selection changed: nothing was done.", vm.ListStatus);
        window.Press(PhysicalKey.Escape);
        window.Close();
    });

    [Fact]
    public Task List_menu_stays_usable_at_every_window_size() => Ui.Run(() =>
    {
        try
        {
            foreach (var scale in new[] { UiZoom.Min, 1.0, UiZoom.Max })
            {
                UiZoom.Set(scale, remember: false);
                var (window, vm, list) = FocusList();
                window.Press(PhysicalKey.End);
                window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
                var menu = list.ContextMenu!;
                Assert.True(menu.IsOpen, $"open at {scale}");

                // Every item is a readable, reachable target inside what the screen shows.
                var top = TopLevel.GetTopLevel(menu)!;
                foreach (var item in menu.Items.OfType<MenuItem>())
                {
                    Assert.True(item.Bounds.Height >= 24, $"{item.Header} is {item.Bounds.Height} high at {scale}");
                    var corner = item.TranslatePoint(new Point(item.Bounds.Width, item.Bounds.Height), top);
                    Assert.NotNull(corner);
                    Assert.True(corner.Value.X <= top.ClientSize.Width + 0.5 && corner.Value.Y <= top.ClientSize.Height + 0.5,
                        $"{item.Header} is cut at {scale}");
                }

                // The keys still walk it and run the action.
                window.Press(PhysicalKey.ArrowDown);
                window.Press(PhysicalKey.Enter);
                Assert.Equal($"Rename: {vm.Projects[^1]}", vm.ListStatus);
                window.Close();
            }
        }
        finally
        {
            UiZoom.Set(1, remember: false);
        }
    });

    [Fact]
    public Task A_menu_fades_in_with_motion_and_shows_at_once_without() => Ui.Run(() =>
    {
        try
        {
            // Full motion: the menu takes its keys at once and reaches full opacity once the fade is over.
            Motion.Configure(false, App.Theme.SystemPrefersReducedMotion);
            var (window, vm, list) = FocusList();
            window.Press(PhysicalKey.Home);
            window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
            var menu = list.ContextMenu!;
            Assert.True(menu.Opacity < 1, $"opacity {menu.Opacity} as it opens");
            window.Press(PhysicalKey.ArrowDown);
            Assert.IsType<MenuItem>(window.Focused());
            Ui.Wait(Motion.MenuReveal + TimeSpan.FromMilliseconds(150));
            Assert.Equal(1, menu.Opacity);
            window.Press(PhysicalKey.Escape);
            window.Close();

            // "Reduce animations" chosen in the app: no fade at all.
            Motion.Configure(true, App.Theme.SystemPrefersReducedMotion);
            (window, _, list) = FocusList();
            window.Press(PhysicalKey.F10, RawInputModifiers.Shift);
            menu = list.ContextMenu!;
            Assert.Equal(1, menu.Opacity);
            Assert.Null(menu.Transitions);
            window.Press(PhysicalKey.Escape);
            window.Close();
        }
        finally
        {
            Motion.Configure(App.Store.Settings.Theme.ReduceMotion, App.Theme.SystemPrefersReducedMotion);
        }
    });

    [Fact]
    public Task Table_headers_sort_and_the_rows_are_one_stop_that_comes_back_to_the_selection() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var table = window.Named<TableView>("FileTable");

        // The first header sorts by name, and Tab goes through the other three.
        window.TabTo(e => e is Button { CommandParameter: "name" });
        window.Press(PhysicalKey.Space);
        Assert.True(vm.NameSort.IsAscending);
        Assert.Equal(vm.Files.OrderBy(f => f.Name, StringComparer.OrdinalIgnoreCase).Select(f => f.Name), vm.Files.Select(f => f.Name));
        window.Tab(3);
        Assert.Equal("modified", (window.Focused() as Button)?.CommandParameter);

        // Then the rows: one stop, the arrows select.
        window.Tab();
        Assert.IsType<TableViewRow>(window.Focused());
        window.Press(PhysicalKey.ArrowDown);
        window.Press(PhysicalKey.ArrowDown);
        Assert.Equal(2, table.SelectedIndex);
        window.Press(PhysicalKey.End);
        Assert.Equal(vm.Files.Count - 1, table.SelectedIndex);
        window.Press(PhysicalKey.Home);
        window.Press(PhysicalKey.ArrowDown);
        Assert.Same(vm.Files[1], vm.SelectedFile);

        // Tab leaves the table; Shift+Tab comes back to the selected row.
        window.Tab();
        Assert.Same(window.Named<Button>("RenameButton"), window.Focused());
        window.ShiftTab();
        Assert.Same(table.ContainerFromIndex(1), window.Focused());
        Assert.Contains(vm.Files[1].Name, AccessibleName(window.Focused()));
        window.Close();
    });

    // ── on top of the page ──

    [Fact]
    public Task Dialog_keeps_the_focus_inside_and_Escape_gives_it_back() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var opener = window.Named<Button>("RenameButton");
        window.TabTo(opener);
        window.Press(PhysicalKey.Enter);
        var dialog = Assert.IsType<AppDialog>(Assert.Single(window.OwnedWindows));

        // The focus starts in the form, and Tab goes round inside the dialog.
        Assert.IsType<TextBox>(dialog.Focused());
        for (var i = 0; i < 4; i++)
        {
            dialog.Tab();
            Assert.Same(dialog, TopLevel.GetTopLevel(dialog.Focused() as Visual));
        }

        dialog.Press(PhysicalKey.Escape);
        Assert.Empty(window.OwnedWindows);
        Assert.Same(opener, window.Focused());
        Assert.Equal("Website", vm.ProjectName);
        window.Close();
    });

    [Fact]
    public Task Confirm_dialog_starts_on_Cancel_and_Escape_cancels() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var opener = window.Named<Button>("OpenDialogButton");
        window.TabTo(opener);
        window.Press(PhysicalKey.Space);
        var dialog = Assert.IsType<ConfirmDialog>(Assert.Single(window.OwnedWindows));
        Assert.Equal("CancelButton", (dialog.Focused() as Control)?.Name);
        Assert.Contains("danger", dialog.Named<Button>("ConfirmButton").Classes);

        dialog.Press(PhysicalKey.Escape);
        Assert.Empty(window.OwnedWindows);
        Assert.False(vm.IsDialogOpen);
        Assert.Same(opener, window.Focused());
        window.Close();
    });

    [Fact]
    public Task Dropdown_menu_moves_with_the_arrows_and_Escape_gives_the_focus_back() => Ui.Run(() =>
    {
        var (window, _, vm) = Open();
        var opener = window.Named<Button>("OpenMenuButton");
        var flyout = (MenuFlyout)opener.Flyout!;
        window.TabTo(opener);

        window.Press(PhysicalKey.Enter);
        Assert.True(flyout.IsOpen);
        window.Press(PhysicalKey.ArrowDown);
        Assert.IsType<MenuItem>(window.Focused());
        window.Press(PhysicalKey.Escape);
        Assert.False(flyout.IsOpen);
        Assert.Same(opener, window.Focused());

        // Enter chooses the item under the focus: the first one, Rename.
        window.Press(PhysicalKey.Enter);
        Assert.True(flyout.IsOpen, "reopen");
        window.Press(PhysicalKey.ArrowDown);
        var first = Assert.IsType<MenuItem>(window.Focused());
        window.Press(PhysicalKey.Enter);
        Assert.False(flyout.IsOpen);
        Assert.Contains($"{first.Header}", vm.MenuStatus);
        window.Close();
    });

    [Fact]
    public Task Tooltip_shows_on_keyboard_focus_after_its_delay_and_Escape_hides_it() => Ui.Run(() =>
    {
        var (window, _, _) = Open();
        var target = window.Named<Button>("TooltipButton");
        window.TabTo(target);
        Assert.False(ToolTip.GetIsOpen(target));
        Ui.Wait(TimeSpan.FromMilliseconds(ToolTip.GetShowDelay(target) + 300));
        Assert.True(ToolTip.GetIsOpen(target));

        window.Press(PhysicalKey.Escape);
        Assert.False(ToolTip.GetIsOpen(target));
        Assert.Same(target, window.Focused());

        // It goes with the focus.
        window.ShiftTab();
        window.Tab();
        Ui.Wait(TimeSpan.FromMilliseconds(ToolTip.GetShowDelay(target) + 300));
        Assert.True(ToolTip.GetIsOpen(target));
        window.Tab();
        Assert.False(ToolTip.GetIsOpen(target));
        window.Close();
    });

    // ── telling what happens ──

    [Fact]
    public Task Toast_never_takes_the_focus_and_waits_while_hovered() => Ui.Run(() =>
    {
        var (window, page, _) = Open();
        var button = window.Named<Button>("AccentButton");
        window.TabTo(button);

        Toast.Show(page, AlertKind.Info, "Saved", "Your changes are saved.", duration: TimeSpan.FromMilliseconds(400));
        Ui.Settle();
        var card = window.GetVisualDescendants().OfType<NotificationCard>().Single();
        Assert.Same(button, window.Focused());

        // Hovered, it stays well past its time.
        window.Hover(card);
        Ui.Wait(TimeSpan.FromMilliseconds(1000));
        Assert.False(card.IsClosing);
        Assert.False(card.IsClosed);

        // The pointer away, it goes.
        window.Unhover();
        Ui.Wait(TimeSpan.FromMilliseconds(1000));
        Assert.True(card.IsClosing || card.IsClosed);
        Assert.Same(button, window.Focused());
        window.Close();
    });

    // ── arranging ──

    [Fact]
    public Task Collapsible_opens_and_closes_with_Enter_and_Space() => Ui.Run(() =>
    {
        var (window, page, _) = Open();
        var details = First<Expander>(page);
        window.TabTo(e => (e as Visual)?.FindAncestorOfType<Expander>() == details);
        Assert.True(details.IsExpanded);
        window.Press(PhysicalKey.Enter);
        Assert.False(details.IsExpanded);
        window.Press(PhysicalKey.Space);
        Assert.True(details.IsExpanded);
        window.Close();
    });
}
