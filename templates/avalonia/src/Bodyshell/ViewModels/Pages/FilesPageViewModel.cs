// The file browser (the `files` module): a folder's items as a list or as tiles, the usual places and the drives
// beside them, and a preview of the chosen item. It only reads: opening a file hands it to the system's default app.
// Back, forward and up move between folders; the path bar takes any folder typed in.

using System.Diagnostics;
using System.Globalization;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Media;
using Avalonia.Media.Imaging;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Bodyshell.Services;
using Bodyshell.Services.Files;

namespace Bodyshell.ViewModels.Pages;

public enum FileSortColumn
{
    Name,
    Modified,
    Kind,
    Size,
}

/// <summary>One item, as a row of the list or a tile shows it.</summary>
public sealed class FileRow(FileEntry entry, string kindText, string sizeText, string modifiedText)
{
    public FileEntry Entry { get; } = entry;
    public string Name => Entry.Name;
    public bool IsFolder => Entry.IsFolder;
    public Geometry? Icon { get; } = FilesPageViewModel.Geometry(FileKinds.IconKey(entry.Kind));
    public string KindText { get; } = kindText;
    public string SizeText { get; } = sizeText;
    public string ModifiedText { get; } = modifiedText;

    /// <summary>A hidden item shows faded.</summary>
    public double Opacity => Entry.IsHidden ? 0.55 : 1;
}

/// <summary>One folder of the path bar.</summary>
public sealed record Crumb(string Name, string FullPath, bool IsLast);

public sealed record PlaceRow(string Title, string FullPath, Geometry? Icon);

public sealed record DriveRow(string Name, string FullPath, double UsedPercent, string UsageText, Geometry? Icon);

/// <summary>A line of the preview pane: "Size", "12.4 MB".</summary>
public sealed record Fact(string Label, string Value);

public sealed partial class FilesPageViewModel : ObservableObject, IFillsWindow, IDisposable
{
    private const long MaxImagePreviewBytes = 40L * 1024 * 1024;
    private const long MaxTextPreviewBytes = 4L * 1024 * 1024;
    private const int TextPreviewBytes = 4096;

    private static readonly HashSet<string> DecodableImages = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "ico"];

    private readonly Localizer _loc;
    private readonly Stack<string> _back = new();
    private readonly Stack<string> _forward = new();
    private IReadOnlyList<FileEntry> _entries = [];
    private IReadOnlyList<Drive> _volumes = [];
    private CancellationTokenSource? _listing;
    private CancellationTokenSource? _previewing;

    public FilesPageViewModel(Localizer loc)
    {
        _loc = loc;
        _loc.LanguageChanged += OnLanguageChanged;
        LoadSidePane();
        _ = GoAsync(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), remember: false);
    }

    internal static Geometry? Geometry(string key) => Application.Current?.FindResource(key) as Geometry;

    // ───────── State

    [ObservableProperty, NotifyPropertyChangedFor(nameof(FolderName))] private string _currentPath = "";
    [ObservableProperty] private IReadOnlyList<Crumb> _crumbs = [];
    [ObservableProperty] private IReadOnlyList<FileRow> _rows = [];
    [ObservableProperty, NotifyPropertyChangedFor(nameof(HasSelection), nameof(PreviewName), nameof(PreviewIcon), nameof(Facts), nameof(CanOpenSelected))]
    private FileRow? _selectedRow;
    [ObservableProperty] private string _filter = "";
    [ObservableProperty] private bool _isTileView;
    [ObservableProperty] private bool _showHidden;
    [ObservableProperty] private bool _showPreview = true;
    [ObservableProperty] private bool _isLoading;
    [ObservableProperty, NotifyPropertyChangedFor(nameof(HasError))] private string? _errorText;
    [ObservableProperty] private IReadOnlyList<PlaceRow> _places = [];
    [ObservableProperty] private IReadOnlyList<DriveRow> _drives = [];
    [ObservableProperty] private string _statusText = "";
    [ObservableProperty] private bool _isEditingPath;
    [ObservableProperty] private string _pathText = "";
    [ObservableProperty] private Bitmap? _previewImage;
    [ObservableProperty] private string? _previewText;

    [ObservableProperty, NotifyPropertyChangedFor(nameof(SortIcon), nameof(IsSortedByName), nameof(IsSortedByModified), nameof(IsSortedByKind), nameof(IsSortedBySize))]
    private FileSortColumn _sortColumn = FileSortColumn.Name;

    [ObservableProperty, NotifyPropertyChangedFor(nameof(SortIcon))] private bool _sortDescending;

    public string FolderName => Path.GetFileName(CurrentPath.TrimEnd(Path.DirectorySeparatorChar)) is { Length: > 0 } name ? name : CurrentPath;
    public bool HasError => ErrorText is not null;
    public bool IsEmpty => !IsLoading && ErrorText is null && Rows.Count == 0;
    public bool HasSelection => SelectedRow is not null;
    public bool CanOpenSelected => SelectedRow is not null;

    public bool IsSortedByName => SortColumn == FileSortColumn.Name;
    public bool IsSortedByModified => SortColumn == FileSortColumn.Modified;
    public bool IsSortedByKind => SortColumn == FileSortColumn.Kind;
    public bool IsSortedBySize => SortColumn == FileSortColumn.Size;
    public Geometry? SortIcon => Geometry(SortDescending ? "FileIcon.SortDescending" : "FileIcon.SortAscending");

    /// <summary>The chosen item, or the folder itself when nothing is chosen.</summary>
    public string PreviewName => SelectedRow?.Name ?? FolderName;

    public Geometry? PreviewIcon => SelectedRow?.Icon ?? Geometry("FileIcon.FolderOpen");

    public IReadOnlyList<Fact> Facts
    {
        get
        {
            if (SelectedRow is not { Entry: var entry } row)
                return [new(_loc["files.fact.items"], _loc.Plural("files.items", _entries.Count)), new(_loc["files.fact.location"], CurrentPath)];
            var facts = new List<Fact> { new(_loc["files.fact.kind"], row.KindText) };
            if (entry.Size is not null)
                facts.Add(new(_loc["files.fact.size"], row.SizeText));
            facts.Add(new(_loc["files.fact.modified"], row.ModifiedText));
            facts.Add(new(_loc["files.fact.location"], Path.GetDirectoryName(entry.FullPath) ?? CurrentPath));
            return facts;
        }
    }

    // ───────── Navigation

    [RelayCommand(CanExecute = nameof(CanGoBack))]
    private async Task Back()
    {
        var target = _back.Pop();
        _forward.Push(CurrentPath);
        await GoAsync(target, remember: false);
    }

    private bool CanGoBack() => _back.Count > 0;

    [RelayCommand(CanExecute = nameof(CanGoForward))]
    private async Task Forward()
    {
        var target = _forward.Pop();
        _back.Push(CurrentPath);
        await GoAsync(target, remember: false);
    }

    private bool CanGoForward() => _forward.Count > 0;

    [RelayCommand(CanExecute = nameof(CanGoUp))]
    private Task Up() => Directory.GetParent(CurrentPath) is { } parent ? GoAsync(parent.FullName) : Task.CompletedTask;

    private bool CanGoUp() => CurrentPath != "" && Directory.GetParent(CurrentPath) is not null;

    [RelayCommand]
    private async Task Refresh()
    {
        LoadSidePane();
        await GoAsync(CurrentPath, remember: false);
    }

    [RelayCommand]
    private Task GoTo(string? path) => string.IsNullOrWhiteSpace(path) ? Task.CompletedTask : GoAsync(path);

    /// <summary>A folder opens in place; a file opens in the system's app for its kind.</summary>
    [RelayCommand]
    private Task Open(FileRow? row)
    {
        row ??= SelectedRow;
        if (row is null)
            return Task.CompletedTask;
        if (row.IsFolder)
            return GoAsync(row.Entry.FullPath);
        Launch(row.Entry.FullPath);
        return Task.CompletedTask;
    }

    /// <summary>Shows the current folder in the system's own file manager.</summary>
    [RelayCommand]
    private void ShowInSystem() => Launch(CurrentPath);

    [RelayCommand]
    private void EditPath()
    {
        PathText = CurrentPath;
        IsEditingPath = true;
    }

    [RelayCommand]
    private async Task CommitPath()
    {
        IsEditingPath = false;
        await GoAsync(PathText);
    }

    [RelayCommand]
    private void CancelPath() => IsEditingPath = false;

    [RelayCommand]
    private void SortBy(FileSortColumn column)
    {
        if (SortColumn == column)
            SortDescending = !SortDescending;
        else
        {
            SortColumn = column;
            // Dates and sizes read best biggest first.
            SortDescending = column is FileSortColumn.Modified or FileSortColumn.Size;
        }
        Rebuild();
    }

    [RelayCommand]
    private void DismissError() => ErrorText = null;

    private async Task GoAsync(string path, bool remember = true)
    {
        var target = Normalize(path);
        if (target is null || !Directory.Exists(target))
        {
            ErrorText = _loc.Format("files.error.missing", path.Trim());
            return;
        }
        _listing?.Cancel();
        _listing = new CancellationTokenSource();
        var cancel = _listing.Token;
        IsLoading = true;
        OnPropertyChanged(nameof(IsEmpty));
        try
        {
            var entries = await FolderReader.ListAsync(target, ShowHidden, cancel);
            if (remember && CurrentPath != "" && !SamePath(CurrentPath, target))
            {
                _back.Push(CurrentPath);
                _forward.Clear();
            }
            var sameFolder = SamePath(CurrentPath, target);
            _entries = entries;
            CurrentPath = target;
            ErrorText = null;
            if (!sameFolder)
            {
                Filter = "";
                SelectedRow = null;
            }
            Crumbs = CrumbsOf(target);
            Rebuild();
        }
        catch (OperationCanceledException)
        {
            return;
        }
        catch (UnauthorizedAccessException)
        {
            ErrorText = _loc.Format("files.error.denied", target);
        }
        catch (IOException ex)
        {
            ErrorText = ex.Message;
        }
        finally
        {
            if (!cancel.IsCancellationRequested)
                IsLoading = false;
            OnPropertyChanged(nameof(IsEmpty));
        }
        BackCommand.NotifyCanExecuteChanged();
        ForwardCommand.NotifyCanExecuteChanged();
        UpCommand.NotifyCanExecuteChanged();
    }

    /// <summary>An absolute folder path from what was typed ("~/Music", "%USERPROFILE%"), or null.</summary>
    private static string? Normalize(string path)
    {
        var text = Environment.ExpandEnvironmentVariables(path.Trim().Trim('"'));
        if (text == "~" || text.StartsWith("~/", StringComparison.Ordinal) || text.StartsWith("~\\", StringComparison.Ordinal))
            text = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile) + text[1..];
        if (text == "")
            return null;
        try
        {
            return Path.GetFullPath(text);
        }
        catch (Exception ex) when (ex is ArgumentException or NotSupportedException or PathTooLongException)
        {
            return null;
        }
    }

    private static bool SamePath(string a, string b) =>
        string.Equals(a.TrimEnd(Path.DirectorySeparatorChar), b.TrimEnd(Path.DirectorySeparatorChar),
            OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal);

    private static IReadOnlyList<Crumb> CrumbsOf(string path)
    {
        var folders = new List<DirectoryInfo>();
        for (var dir = new DirectoryInfo(path); dir is not null; dir = dir.Parent)
            folders.Add(dir);
        folders.Reverse();
        return folders.Select((dir, index) => new Crumb(dir.Parent is null ? dir.FullName.TrimEnd('\\') : dir.Name, dir.FullName, index == folders.Count - 1)).ToList();
    }

    private void Launch(string path)
    {
        try
        {
            Process.Start(new ProcessStartInfo(path) { UseShellExecute = true });
        }
        catch (Exception ex) when (ex is System.ComponentModel.Win32Exception or InvalidOperationException or FileNotFoundException)
        {
            ErrorText = _loc.Format("files.error.open", Path.GetFileName(path));
        }
    }

    // ───────── Listing

    partial void OnFilterChanged(string value) => Rebuild();

    partial void OnShowHiddenChanged(bool value) => _ = GoAsync(CurrentPath, remember: false);

    /// <summary>Filters, sorts and words the items: folders first, then by the chosen column.</summary>
    private void Rebuild()
    {
        var shown = _entries.Where(e => Filter == "" || e.Name.Contains(Filter, StringComparison.CurrentCultureIgnoreCase));
        var compare = StringComparer.Create(_loc.Culture, CompareOptions.IgnoreCase | CompareOptions.NumericOrdering);
        IOrderedEnumerable<FileEntry> ordered = shown.OrderBy(e => e.IsFolder ? 0 : 1);
        ordered = SortColumn switch
        {
            FileSortColumn.Modified => SortDescending ? ordered.ThenByDescending(e => e.Modified) : ordered.ThenBy(e => e.Modified),
            FileSortColumn.Kind => SortDescending ? ordered.ThenByDescending(e => KindText(e), compare) : ordered.ThenBy(e => KindText(e), compare),
            FileSortColumn.Size => SortDescending ? ordered.ThenByDescending(e => e.Size ?? -1) : ordered.ThenBy(e => e.Size ?? -1),
            _ => ordered,
        };
        ordered = SortColumn == FileSortColumn.Name && SortDescending ? ordered.ThenByDescending(e => e.Name, compare) : ordered.ThenBy(e => e.Name, compare);

        var selected = SelectedRow?.Entry.FullPath;
        Rows = ordered.Select(e => new FileRow(e, KindText(e), e.Size is { } size ? SizeText(size) : "", e.Modified.ToString("g", _loc.Culture))).ToList();
        SelectedRow = Rows.FirstOrDefault(r => r.Entry.FullPath == selected);
        StatusText = Filter == ""
            ? _loc.Plural("files.items", _entries.Count)
            : _loc.Format("files.status.filtered", Rows.Count, _loc.Plural("files.items", _entries.Count));
        OnPropertyChanged(nameof(IsEmpty));
        OnPropertyChanged(nameof(Facts));
    }

    private string KindText(FileEntry entry) =>
        entry.Kind == FileKind.Other && entry.Extension != ""
            ? _loc.Format("files.kind.file_of", entry.Extension.ToUpperInvariant())
            : _loc[$"files.kind.{entry.Kind.ToString().ToLowerInvariant()}"];

    /// <summary>A size in the units the language writes: "12.4 MB", "12,4 Mo".</summary>
    private string SizeText(long bytes)
    {
        string[] units = ["files.size.b", "files.size.kb", "files.size.mb", "files.size.gb", "files.size.tb"];
        double value = bytes;
        var unit = 0;
        while (value >= 1024 && unit < units.Length - 1)
        {
            value /= 1024;
            unit++;
        }
        return _loc.Format(units[unit], unit == 0 ? value : Math.Round(value, value < 10 ? 1 : 0));
    }

    private void LoadSidePane()
    {
        Places = FolderReader.Places().Select(p => new PlaceRow(_loc[p.TitleKey], p.FullPath, Geometry(p.IconKey))).ToList();
        _volumes = FolderReader.Drives();
        Drives = _volumes.Select(d => new DriveRow(d.Name, d.FullPath, d.UsedPercent,
            _loc.Format("files.drive.free", SizeText(d.FreeBytes), SizeText(d.TotalBytes)), Geometry("FileIcon.Harddisk"))).ToList();
    }

    private void OnLanguageChanged(object? sender, EventArgs e)
    {
        LoadSidePane();
        Rebuild();
    }

    // ───────── Preview

    partial void OnSelectedRowChanged(FileRow? value) => _ = LoadPreviewAsync(value);

    private async Task LoadPreviewAsync(FileRow? row)
    {
        _previewing?.Cancel();
        _previewing = new CancellationTokenSource();
        var cancel = _previewing.Token;
        var old = PreviewImage;
        PreviewImage = null;
        PreviewText = null;
        old?.Dispose();
        if (row is null || !ShowPreview || row.Entry.Size is not { } size)
            return;
        try
        {
            if (row.Entry.Kind == FileKind.Image && size <= MaxImagePreviewBytes && DecodableImages.Contains(row.Entry.Extension))
            {
                var bitmap = await Task.Run(() =>
                {
                    using var stream = File.OpenRead(row.Entry.FullPath);
                    return Bitmap.DecodeToWidth(stream, 480);
                }, cancel);
                if (cancel.IsCancellationRequested)
                    bitmap.Dispose();
                else
                    PreviewImage = bitmap;
            }
            else if (FileKinds.IsText(row.Entry.Kind) && size <= MaxTextPreviewBytes)
            {
                var text = await FolderReader.ReadStartAsync(row.Entry.FullPath, TextPreviewBytes, cancel);
                if (!cancel.IsCancellationRequested)
                    PreviewText = text;
            }
        }
        catch (OperationCanceledException)
        {
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException or InvalidOperationException)
        {
            // Not an image after all, or unreadable: the pane keeps the icon and the facts.
        }
    }

    public void Dispose()
    {
        _loc.LanguageChanged -= OnLanguageChanged;
        _listing?.Cancel();
        _previewing?.Cancel();
        PreviewImage?.Dispose();
    }
}
