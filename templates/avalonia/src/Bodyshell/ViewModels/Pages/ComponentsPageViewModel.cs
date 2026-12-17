// State for the components gallery: just enough to show every control alive.

using System.Collections;
using System.Collections.ObjectModel;
using System.ComponentModel;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Bodyshell.Controls;
using Bodyshell.Services;

namespace Bodyshell.ViewModels.Pages;

/// <summary>A row of the table example.</summary>
public sealed record SampleFile(string Name, string Kind, long Size, DateTime Modified)
{
    public string SizeText => Size >= 1 << 20 ? $"{Size / (double)(1 << 20):0.0} MB" : $"{Math.Max(1, Size / 1024)} KB";

    public string ModifiedText => Modified.ToString("d");

    /// <summary>The row's accessible name, as a screen reader says it (TableKeyboard.cs).</summary>
    public override string ToString() => $"{Name}, {Kind}, {SizeText}, {ModifiedText}";
}

// INotifyDataErrorInfo: the e-mail and notes fields report their errors through it, and Avalonia shows them under the
// field (DataValidationErrors, styled in Soft.axaml).
public sealed partial class ComponentsPageViewModel : ObservableObject, IDisposable, INotifyDataErrorInfo
{
    /// <summary>The longest note the text area takes.</summary>
    public const int NotesLimit = 200;

    private readonly Localizer _loc;

    public ComponentsPageViewModel(Localizer loc)
    {
        _loc = loc;
        _notes = loc["components.textarea.sample"];
        // Texts made here (errors, counts) are read again in the new language.
        loc.LanguageChanged += OnLanguageChanged;
    }

    public void Dispose() => _loc.LanguageChanged -= OnLanguageChanged;

    private void OnLanguageChanged(object? sender, EventArgs e)
    {
        OnPropertyChanged(nameof(ClickText));
        OnPropertyChanged(nameof(NotesHint));
        ErrorsChanged?.Invoke(this, new DataErrorsChangedEventArgs(nameof(Email)));
        ErrorsChanged?.Invoke(this, new DataErrorsChangedEventArgs(nameof(Notes)));
    }

    public event EventHandler<DataErrorsChangedEventArgs>? ErrorsChanged;

    public bool HasErrors => HasEmailError || HasNotesError;

    public IEnumerable GetErrors(string? propertyName) => propertyName switch
    {
        nameof(Email) when HasEmailError => new[] { _loc["components.field.email_error"] },
        nameof(Notes) when HasNotesError => new[] { _loc.Format("components.textarea.error", NotesLimit) },
        _ => Array.Empty<string>(),
    };

    // ── button ──
    [ObservableProperty, NotifyPropertyChangedFor(nameof(ClickText))] private int _clicks;

    public string ClickText => _loc.Format("components.clicks", Clicks);

    [RelayCommand]
    private void Click() => Clicks++;

    // ── text-field ──
    [ObservableProperty] private string _name = "";

    [ObservableProperty, NotifyPropertyChangedFor(nameof(HasEmailError))]
    private string _email = "ada.lovelace";

    public bool HasEmailError => Email.Length > 0 && !LooksLikeEmail(Email);

    partial void OnEmailChanged(string value) => ErrorsChanged?.Invoke(this, new DataErrorsChangedEventArgs(nameof(Email)));

    private static bool LooksLikeEmail(string text)
    {
        var at = text.IndexOf('@');
        return at > 0 && text.IndexOf('.', at) > at + 1 && !text.EndsWith('.');
    }

    // ── textarea ──
    [ObservableProperty, NotifyPropertyChangedFor(nameof(HasNotesError), nameof(NotesHint))]
    private string _notes;

    public bool HasNotesError => Notes.Length > NotesLimit;

    partial void OnNotesChanged(string value) => ErrorsChanged?.Invoke(this, new DataErrorsChangedEventArgs(nameof(Notes)));

    public string NotesHint => _loc.Format("components.textarea.hint", Notes.Length, NotesLimit);

    // ── checkbox: three formats under an "all" box that is mixed when only some are on ──
    [ObservableProperty, NotifyPropertyChangedFor(nameof(AllFormats))] private bool _exportPng = true;
    [ObservableProperty, NotifyPropertyChangedFor(nameof(AllFormats))] private bool _exportJpg;
    [ObservableProperty, NotifyPropertyChangedFor(nameof(AllFormats))] private bool _exportPdf;

    public bool? AllFormats
    {
        get => ExportPng && ExportJpg && ExportPdf ? true : !ExportPng && !ExportJpg && !ExportPdf ? false : null;
        set
        {
            // A mixed box turns everything on, as on Windows and macOS.
            var on = AllFormats is null || value == true;
            ExportPng = ExportJpg = ExportPdf = on;
        }
    }

    // ── switch ──
    [ObservableProperty] private bool _notifications = true;

    // ── radio-group ──
    [ObservableProperty] private bool _densityCompact;
    [ObservableProperty] private bool _densityComfortable = true;
    [ObservableProperty] private bool _densitySpacious;

    // ── select ──
    public IReadOnlyList<string> Formats { get; } = ["PNG", "JPG", "WEBP", "PDF"];

    [ObservableProperty] private string? _selectedFormat = "PNG";

    // ── slider, progress-bar ──
    [ObservableProperty] private double _volume = 60;

    // ── list ──
    public ObservableCollection<string> Projects { get; } =
        ["Website", "Notebook", "Mockup", "Archive", "Brochure", "Newsletter", "Podcast", "Roadmap"];

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(ItemActionCommand))]
    private string? _selectedProject;

    [ObservableProperty] private string _listStatus = "";

    /// <summary>The item a context menu was opened for, while it is open; null for a key pressed in the list.</summary>
    public string? MenuTarget { get; set; }

    /// <summary>Raised after an action changed the list, with the item the focus should go to (null: none left).</summary>
    public event Action<string?>? ProjectFocusRequested;

    [RelayCommand]
    private void OpenProject(string? project)
    {
        if (project is not null)
            ListStatus = _loc.Format("components.list.opened", project);
    }

    private bool CanRunItemAction(string? key) => SelectedProject is not null;

    /// <summary>
    /// An action on the selected item, from its menu or its key. It runs on the item the menu was opened for, and only
    /// if that item is still there and still selected; otherwise nothing happens and the status says why.
    /// </summary>
    [RelayCommand(CanExecute = nameof(CanRunItemAction))]
    private void ItemAction(string? key)
    {
        var target = MenuTarget ?? SelectedProject;
        if (target is null || !Projects.Contains(target) || target != SelectedProject)
        {
            ListStatus = _loc["components.list.stale"];
            return;
        }
        var label = _loc[key ?? ""];
        var index = Projects.IndexOf(target);
        switch (key)
        {
            case "components.menu.duplicate":
                var copy = CopyName(target);
                Projects.Insert(index + 1, copy);
                SelectedProject = copy;
                ProjectFocusRequested?.Invoke(copy);
                break;
            case "components.menu.delete":
                Projects.RemoveAt(index);
                // The focus goes to the item that took its place, else the one before, else the list itself.
                SelectedProject = Projects.Count == 0 ? null : Projects[Math.Min(index, Projects.Count - 1)];
                ProjectFocusRequested?.Invoke(SelectedProject);
                break;
        }
        ListStatus = _loc.Format("components.list.action", label, target);
    }

    private string CopyName(string name)
    {
        for (var n = 2; ; n++)
        {
            var candidate = $"{name} ({n})";
            if (!Projects.Contains(candidate))
                return candidate;
        }
    }

    // ── table ──
    public ObservableCollection<SampleFile> Files { get; } =
    [
        new("report.pdf", "PDF", 2_480_000, new DateTime(2026, 11, 28)),
        new("logo.svg", "SVG", 14_200, new DateTime(2026, 10, 3)),
        new("budget.xlsx", "XLSX", 88_300, new DateTime(2026, 11, 30)),
        new("photo-001.jpg", "JPG", 4_120_000, new DateTime(2026, 9, 14)),
        new("notes.md", "MD", 6_100, new DateTime(2026, 12, 2)),
        new("interview.mp3", "MP3", 18_700_000, new DateTime(2026, 8, 21)),
        new("slides.pptx", "PPTX", 9_400_000, new DateTime(2026, 11, 12)),
        new("contacts.csv", "CSV", 31_000, new DateTime(2026, 7, 5)),
    ];

    [ObservableProperty] private SampleFile? _selectedFile;

    public TableSort NameSort { get; } = new("name");
    public TableSort KindSort { get; } = new("kind");
    public TableSort SizeSort { get; } = new("size");
    public TableSort ModifiedSort { get; } = new("modified");

    /// <summary>A click on a column's header: sorts by it, ascending first, then descending.</summary>
    [RelayCommand]
    private void Sort(string? key)
    {
        TableSort[] columns = [NameSort, KindSort, SizeSort, ModifiedSort];
        var text = StringComparer.Create(_loc.Culture, ignoreCase: true);
        switch (key)
        {
            case "kind": TableSort.Sort(Files, columns, KindSort, f => f.Kind, text); break;
            case "size": TableSort.Sort(Files, columns, SizeSort, f => f.Size); break;
            case "modified": TableSort.Sort(Files, columns, ModifiedSort, f => f.Modified); break;
            default: TableSort.Sort(Files, columns, NameSort, f => f.Name, text); break;
        }
    }

    // ── dialog, confirm-dialog, dropdown-menu ──
    [ObservableProperty] private bool _isDialogOpen;
    [ObservableProperty] private string _projectName = "Website";
    [ObservableProperty] private bool _showHidden = true;
    [ObservableProperty] private string _lastAction = "";
    [ObservableProperty] private string _dialogStatus = "";
    [ObservableProperty] private string _menuStatus = "";

    [RelayCommand]
    private void OpenDialog() => IsDialogOpen = true;

    [RelayCommand]
    private void CloseDialog(string? result)
    {
        IsDialogOpen = false;
        LastAction = _loc[result == "ok" ? "components.dialog.confirmed" : "components.dialog.cancelled"];
    }

    /// <summary>The rename dialog (AppDialog) closed: keep the new name if it was saved.</summary>
    public void Renamed(string? name)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            DialogStatus = _loc["components.dialog.cancelled"];
            return;
        }
        ProjectName = name.Trim();
        DialogStatus = _loc.Format("components.rename.done", ProjectName);
    }

    [RelayCommand]
    private void MenuAction(string? key) => MenuStatus = _loc.Format("components.menu.picked", _loc[key ?? ""]);

    // ── spinner ──
    [ObservableProperty] private bool _isWorking;
    [ObservableProperty] private string _workStatus = "";

    [RelayCommand]
    private async Task StartWork()
    {
        IsWorking = true;
        WorkStatus = "";
        await Task.Delay(TimeSpan.FromSeconds(3));
        IsWorking = false;
        WorkStatus = _loc["components.spinner.done"];
    }

    // ── toast; the buttons of the alerts, the empty state and the card answer with a toast too ──
    /// <summary>The page shows the toast (it needs the window); kind is info, success, warning or error.</summary>
    public event Action<AlertKind, string, string, string?, Action?>? ToastRequested;

    [RelayCommand]
    private void ShowToast(string? kind)
    {
        var (look, key) = kind switch
        {
            "success" => (AlertKind.Success, "success"),
            "warning" => (AlertKind.Warning, "warning"),
            "error" => (AlertKind.Error, "error"),
            _ => (AlertKind.Info, "info"),
        };
        // The success toast carries an action, the others none.
        var action = look == AlertKind.Success ? _loc["components.toast.undo"] : null;
        ToastRequested?.Invoke(look, _loc[$"components.toast.{key}.title"], _loc[$"components.toast.{key}.text"], action,
            action is null ? null : () => ToastRequested?.Invoke(AlertKind.Info, _loc["components.toast.undone"], "", null, null));
    }

    [RelayCommand]
    private void Act(string? key) =>
        ToastRequested?.Invoke(AlertKind.Info, _loc.Format("components.feedback", _loc[key ?? ""]), "", null, null);
}
