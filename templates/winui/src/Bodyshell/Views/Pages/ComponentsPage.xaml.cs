using System.Globalization;
using Bodyshell.Controls;
using Bodyshell.Services;
using Bodyshell.Views;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Media;
using Windows.System;
using Windows.UI.ViewManagement;

namespace Bodyshell.Views.Pages;

public sealed partial class ComponentsPage : LocalizedPage
{
    /// <summary>The pages the search box finds, by the Tag of their item in the navigation pane.</summary>
    private static readonly string[] PageTags = ["home", "components", "appearance", "about"];

    /// <summary>The table's rows: sample files.</summary>
    private static readonly SampleFile[] Files = MakeFiles();

    // The list's type-ahead: the letters typed in the last second.
    private string _typed = "";
    private long _typedAt;
    private bool _syncing;

    public ComponentsPage()
    {
        InitializeComponent();
        ShowFiles();
        AttachMailMenu();
        // The fields get their texts from x:Bind as the page loads: their hint or error follows then.
        Loaded += (_, _) =>
        {
            ShowStates();
            SystemPreferences.Changed += SystemPreferences_Changed;
        };
        Unloaded += (_, _) => SystemPreferences.Changed -= SystemPreferences_Changed;
    }

    // Animation effects changed in Windows while the spinner turns: it stands still, or turns again, at once.
    private void SystemPreferences_Changed(object? sender, EventArgs e)
    {
        if (_syncing) SyncRing.IsIndeterminate = SystemPreferences.AnimationsEnabled;
    }

    protected override void UpdateTexts()
    {
        Bindings.Update();
        ShowFiles();
        ShowStates();
    }

    /// <summary>The texts set in code: the open tab's panel, and the hint or error under the fields.</summary>
    private void ShowStates()
    {
        ShowTab();
        ShowEmailState();
        ShowNotesState();
    }

    /// <summary>A percentage, as the language writes it.</summary>
    public string Percent(double value) => Loc.Format("gallery.percent", Math.Round(value));

    /// <summary>A badge's name for assistive technology: what it counts, and how many.</summary>
    public string Count(string key, int value) => Loc.Format("gallery.badge.count", Loc[key], value);

    // text-field and textarea: the error takes the hint's place, and assistive technology reads it as the help text.

    private void EmailField_TextChanged(object sender, TextChangedEventArgs e) => ShowEmailState();

    private void ShowEmailState()
    {
        if (EmailError is null) return;
        var wrong = EmailField.Text.Length > 0 && !EmailField.Text.Contains('@');
        ShowFieldState(EmailField, EmailHint, EmailError, wrong ? "gallery.text_field.email_error" : null, "gallery.text_field.email_hint");
    }

    private void NotesField_TextChanged(object sender, TextChangedEventArgs e) => ShowNotesState();

    private void ShowNotesState()
    {
        if (NotesError is null) return;
        var wrong = NotesField.Text.Length > 200;
        ShowFieldState(NotesField, NotesHint, NotesError, wrong ? "gallery.textarea.error" : null, "gallery.textarea.hint");
    }

    private void ShowFieldState(TextBox field, TextBlock hint, FrameworkElement error, string? errorKey, string hintKey)
    {
        hint.Visibility = errorKey is null ? Visibility.Visible : Visibility.Collapsed;
        error.Visibility = errorKey is null ? Visibility.Collapsed : Visibility.Visible;
        AutomationProperties.SetHelpText(field, Loc[errorKey ?? hintKey]);
    }

    // checkbox: a click on the first box turns every box below on or off; they make it mixed.

    private void AllAlerts_Click(object sender, RoutedEventArgs e)
    {
        AllAlerts.IsChecked ??= false;
        MessageAlerts.IsChecked = MentionAlerts.IsChecked = AllAlerts.IsChecked;
    }

    private void AlertOption_Click(object sender, RoutedEventArgs e) =>
        AllAlerts.IsChecked = (MessageAlerts.IsChecked, MentionAlerts.IsChecked) switch
        {
            (true, true) => true,
            (false, false) => false,
            _ => null,
        };

    // slider: WinUI's Slider answers the arrows, Home and End; Page Up and Page Down move it by LargeChange.

    private void VolumeSlider_PreviewKeyDown(object sender, KeyRoutedEventArgs e)
    {
        var slider = (Slider)sender;
        var step = e.Key switch
        {
            VirtualKey.PageUp => slider.LargeChange,
            VirtualKey.PageDown => -slider.LargeChange,
            _ => 0,
        };
        if (step == 0) return;
        slider.Value = Math.Clamp(slider.Value + step, slider.Minimum, slider.Maximum);
        e.Handled = true;
    }

    // tabs: the arrows move the focus along the tabs, and the tab under the focus opens; then its panel shows.

    private void FileTabs_GotFocus(object sender, RoutedEventArgs e)
    {
        if (e.OriginalSource is SelectorBarItem { FocusState: FocusState.Keyboard } item) FileTabs.SelectedItem = item;
    }

    private void FileTabs_SelectionChanged(SelectorBar sender, SelectorBarSelectionChangedEventArgs args) => ShowTab();

    private void ShowTab()
    {
        if (TabPanel is null) return;
        TabPanel.Text = FileTabs.SelectedItem == SharedTab ? Loc["gallery.tabs.shared_text"]
            : FileTabs.SelectedItem == FavoriteTab ? Loc["gallery.tabs.favorites_text"]
            : Loc["gallery.tabs.recent_text"];
    }

    // list: Enter or a double click opens an item; typing goes to the item that starts with the letters.

    private void MailList_DoubleTapped(object sender, DoubleTappedRoutedEventArgs e)
    {
        for (var element = e.OriginalSource as DependencyObject; element is not null; element = VisualTreeHelper.GetParent(element))
        {
            if (element is ListViewItem item)
            {
                OpenMail(item);
                return;
            }
        }
    }

    // Before the ListView, which keeps Enter for itself. The item actions' keys are read here too, so they act only
    // while the focus is in the list, ahead of the page's other shortcuts (the menu example's Ctrl+D).
    private void MailList_PreviewKeyDown(object sender, KeyRoutedEventArgs e)
    {
        if (FocusManager.GetFocusedElement(XamlRoot) is not ListViewItem item) return;
        var ctrl = Microsoft.UI.Input.InputKeyboardSource.GetKeyStateForCurrentThread(VirtualKey.Control)
            .HasFlag(Windows.UI.Core.CoreVirtualKeyStates.Down);
        var action = (e.Key, ctrl) switch
        {
            (VirtualKey.Enter, false) => "open",
            (VirtualKey.F2, false) => "rename",
            (VirtualKey.D, true) => "duplicate",
            (VirtualKey.Delete, false) => "delete",
            _ => null,
        };
        if (action is null || e.KeyStatus.WasKeyDown) return; // a held key acts once
        e.Handled = true;
        if (action == "open")
            OpenMail(item);
        else
            RunMailAction(action, MailList.SelectedItem as ListViewItem);
    }

    // The item a menu was opened on (a right click, the Menu key or Shift+F10 on an item), while it is open.
    private ListViewItem? _menuTarget;

    /// <summary>Every item, those added by Duplicate included, opens the same menu.</summary>
    private void AttachMailMenu()
    {
        foreach (var item in MailList.Items.OfType<ListViewItem>()) item.ContextFlyout = MailMenu;
    }

    private void MailMenu_Opening(object sender, object e)
    {
        // A right click on an item outside the selection selects it first: the action goes where the menu points.
        _menuTarget = MailMenu.Target as ListViewItem;
        if (_menuTarget is not null && !MailList.SelectedItems.Contains(_menuTarget)) MailList.SelectedItem = _menuTarget;
    }

    private void MailMenu_Closed(object sender, object e) => _menuTarget = null;

    private void MailAction_Click(object sender, RoutedEventArgs e) =>
        RunMailAction((string)((MenuFlyoutItem)sender).Tag, _menuTarget);

    /// <summary>Runs an item action on <paramref name="target"/>, if it is still in the list and still selected.</summary>
    private void RunMailAction(string action, ListViewItem? target)
    {
        var items = MailList.Items;
        var index = target is null ? -1 : items.IndexOf(target);
        if (target is null || index < 0 || !MailList.SelectedItems.Contains(target))
        {
            ListOpened.Text = Loc["gallery.list.stale"];
            return;
        }
        var name = target.Content as string ?? "";
        var label = Loc[action == "delete" ? "common.delete" : $"gallery.menu.{action}"];
        ListViewItem? focus = target;
        switch (action)
        {
            case "duplicate":
                var copy = new ListViewItem { Content = CopyName(name), ContextFlyout = MailMenu };
                items.Insert(index + 1, copy);
                MailList.SelectedItem = copy;
                focus = copy;
                break;
            case "delete":
                items.RemoveAt(index);
                // The focus goes to the item that took its place, else the one before, else the list itself.
                focus = items.Count == 0 ? null : (ListViewItem)items[Math.Min(index, items.Count - 1)];
                MailList.SelectedItem = focus;
                break;
        }
        ListOpened.Text = Loc.Format("gallery.list.action", label, name);
        // The flyout restores its original focus as it closes. Let that finish, then
        // realize the inserted row before moving keyboard focus to the new selection.
        DispatcherQueue.TryEnqueue(Microsoft.UI.Dispatching.DispatcherQueuePriority.Low, () =>
        {
            if (!MailList.IsLoaded || !ReferenceEquals(MailList.SelectedItem, focus)) return;
            MailList.UpdateLayout();
            if (focus is not null) focus.Focus(FocusState.Keyboard);
            else MailList.Focus(FocusState.Keyboard);
        });
    }

    private string CopyName(string name)
    {
        var names = MailList.Items.OfType<ListViewItem>().Select(item => item.Content as string).ToHashSet();
        for (var n = 2; ; n++)
        {
            var candidate = $"{name} ({n})";
            if (!names.Contains(candidate)) return candidate;
        }
    }

    private void OpenMail(ListViewItem item) => ListOpened.Text = Loc.Format("gallery.list.opened", item.Content);

    private void MailList_CharacterReceived(UIElement sender, CharacterReceivedRoutedEventArgs args)
    {
        if (char.IsControl(args.Character) || char.IsWhiteSpace(args.Character)) return;
        var now = Environment.TickCount64;
        _typed = now - _typedAt < 1000 ? _typed + args.Character : args.Character.ToString();
        _typedAt = now;
        var items = MailList.Items.OfType<ListViewItem>().ToList();
        // The same letter again goes to the next item with it.
        var repeated = _typed.Distinct().Count() == 1;
        var prefix = repeated ? _typed[..1] : _typed;
        var current = FocusManager.GetFocusedElement(XamlRoot) is ListViewItem focused ? items.IndexOf(focused) : -1;
        var start = repeated ? current + 1 : Math.Max(current, 0);
        var match = Enumerable.Range(0, items.Count)
            .Select(offset => items[(start + offset) % items.Count])
            .FirstOrDefault(item => (item.Content as string ?? "").StartsWith(prefix, StringComparison.CurrentCultureIgnoreCase));
        if (match is null) return;
        MailList.SelectedItem = match;
        match.Focus(FocusState.Keyboard);
        args.Handled = true;
    }

    // table: the columns, the rows and the selected row.

    private void ShowFiles()
    {
        FilesTable.Label = Loc["gallery.table.label"];
        if (FilesTable.Columns.Count == 0)
        {
            FilesTable.Columns.Add(new DataTableColumn { Text = row => ((SampleFile)row).Name });
            FilesTable.Columns.Add(new DataTableColumn
            {
                Width = new GridLength(150),
                Text = row => Loc[$"gallery.table.kinds.{((SampleFile)row).Kind}"],
            });
            FilesTable.Columns.Add(new DataTableColumn
            {
                Width = new GridLength(110),
                Alignment = TextAlignment.Right,
                Text = row => Loc.Format("gallery.table.size_value", ((SampleFile)row).Kilobytes),
                SortKey = row => ((SampleFile)row).Kilobytes,
            });
            FilesTable.Columns.Add(new DataTableColumn
            {
                Width = new GridLength(130),
                Alignment = TextAlignment.Right,
                Text = row => ((SampleFile)row).Modified.ToString("d", CultureInfo.CurrentCulture),
                SortKey = row => ((SampleFile)row).Modified,
            });
        }
        string[] headers = [Loc["gallery.table.name"], Loc["gallery.table.kind"], Loc["gallery.table.size"], Loc["gallery.table.modified"]];
        for (var i = 0; i < headers.Length; i++) FilesTable.Columns[i].Header = headers[i];
        if (FilesTable.ItemsSource.Any()) FilesTable.Refresh();
        else FilesTable.ItemsSource = Files;
        ShowSelectedFile();
    }

    private void FilesTable_SelectionChanged(object sender, SelectionChangedEventArgs e) => ShowSelectedFile();

    private void ShowSelectedFile() =>
        TableSelection.Text = FilesTable.SelectedItem is SampleFile file ? Loc.Format("gallery.table.selected", file.Name) : Loc["gallery.table.hint"];

    private sealed record SampleFile(string Name, string Kind, long Kilobytes, DateTime Modified);

    private static SampleFile[] MakeFiles()
    {
        (string Stem, string Extension, string Kind)[] kinds =
            [("report", "pdf", "pdf"), ("photo", "jpg", "image"), ("budget", "xlsx", "sheet"), ("notes", "txt", "text")];
        var today = new DateTime(2026, 11, 30);
        return
        [
            .. Enumerable.Range(1, 32).Select(i =>
            {
                var (stem, extension, kind) = kinds[i % kinds.Length];
                return new SampleFile($"{stem}-{i:00}.{extension}", kind, i * 7919 % 9000 + 12, today.AddDays(-(i * 37 % 300)));
            }),
        ];
    }

    // dialog and confirm-dialog: WinUI's ContentDialog keeps the focus inside, closes with Escape and gives the focus
    // back to the button that opened it.

    private async void OpenDialog_Click(object sender, RoutedEventArgs e)
    {
        var name = new TextBox { Header = Loc["gallery.dialog.field"], Text = Loc["gallery.dialog.value"] };
        var dialog = new ContentDialog
        {
            XamlRoot = XamlRoot,
            Title = Loc["gallery.dialog.title"],
            Content = name,
            PrimaryButtonText = Loc["gallery.dialog.save"],
            CloseButtonText = Loc["common.cancel"],
            DefaultButton = ContentDialogButton.Primary,
            RequestedTheme = ActualTheme,
        };
        var result = await dialog.ShowAsync();
        DialogResult.Text = result == ContentDialogResult.Primary ? Loc.Format("gallery.dialog.renamed", name.Text) : Loc["gallery.dialog.unchanged"];
    }

    /// <summary>Asks before a destructive action: the focus starts on the safe answer, the other is in the danger colour.</summary>
    private async void OpenConfirm_Click(object sender, RoutedEventArgs e)
    {
        var dialog = new ContentDialog
        {
            XamlRoot = XamlRoot,
            Title = Loc["gallery.confirm.title"],
            Content = Loc["gallery.confirm.text"],
            PrimaryButtonText = Loc["common.delete"],
            PrimaryButtonStyle = (Style)Application.Current.Resources["DangerButtonStyle"],
            CloseButtonText = Loc["common.cancel"],
            DefaultButton = ContentDialogButton.Close,
            RequestedTheme = ActualTheme,
        };
        var result = await dialog.ShowAsync();
        ConfirmResult.Text = result == ContentDialogResult.Primary ? Loc["gallery.confirm.deleted"] : Loc["gallery.confirm.kept"];
    }

    // dropdown-menu

    private void MenuItem_Click(object sender, RoutedEventArgs e) =>
        MenuResult.Text = Loc.Format("gallery.menu.chosen", ((MenuFlyoutItem)sender).Text);

    // spinner: turns while the task runs, and stops when it ends.

    private async void Sync_Click(object sender, RoutedEventArgs e)
    {
        if (_syncing) return;
        _syncing = true;
        // Where Windows asks for less motion, the ring stands still and the text says what is going on.
        SyncRing.IsIndeterminate = SystemPreferences.AnimationsEnabled;
        SyncRing.IsActive = true;
        SyncStatus.Text = Loc["gallery.spinner.running"];
        await Task.Delay(TimeSpan.FromSeconds(3));
        SyncRing.IsActive = false;
        SyncStatus.Text = Loc["gallery.spinner.done"];
        _syncing = false;
    }

    // toast and empty-state

    private void ShowToast_Click(object sender, RoutedEventArgs e)
    {
        switch ((sender as FrameworkElement)?.Tag as string)
        {
            case "success":
                Toasts.Show(InfoBarSeverity.Success, Loc["gallery.toast.success_title"], Loc["gallery.toast.success_text"]);
                break;
            case "warning":
                Toasts.Show(InfoBarSeverity.Warning, Loc["gallery.toast.warning_title"], Loc["gallery.toast.warning_text"]);
                break;
            case "error":
                Toasts.Show(InfoBarSeverity.Error, Loc["gallery.toast.error_title"], Loc["gallery.toast.error_text"], Loc["gallery.toast.retry"],
                    () => Toasts.Show(InfoBarSeverity.Success, Loc["gallery.toast.retried_title"], Loc["gallery.toast.retried_text"]));
                break;
            default:
                Toasts.Show(InfoBarSeverity.Informational, Loc["gallery.toast.info_title"], Loc["gallery.toast.info_text"]);
                break;
        }
    }

    private void EmptyState_ActionClick(object sender, RoutedEventArgs e) =>
        Toasts.Show(InfoBarSeverity.Success, Loc["gallery.empty.created_title"], Loc["gallery.empty.created_text"]);

    // The search box of the other controls: it finds a page and opens it.

    private void PageSearch_TextChanged(AutoSuggestBox sender, AutoSuggestBoxTextChangedEventArgs args)
    {
        if (args.Reason != AutoSuggestionBoxTextChangeReason.UserInput) return;
        sender.ItemsSource = PageTags
            .Select(tag => Loc[$"nav.{tag}"])
            .Where(name => name.Contains(sender.Text, StringComparison.CurrentCultureIgnoreCase))
            .ToList();
    }

    private void PageSearch_QuerySubmitted(AutoSuggestBox sender, AutoSuggestBoxQuerySubmittedEventArgs args)
    {
        var text = args.ChosenSuggestion as string ?? args.QueryText;
        var tag = PageTags.FirstOrDefault(candidate => string.Equals(Loc[$"nav.{candidate}"], text, StringComparison.CurrentCultureIgnoreCase));
        if (tag is not null) App.Window?.Open(tag);
    }
}
