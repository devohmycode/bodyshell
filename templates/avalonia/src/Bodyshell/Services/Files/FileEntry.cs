// One item of a folder, as the file browser shows it. Read once from the disk: refresh the folder to see a change.

namespace Bodyshell.Services.Files;

/// <summary>What an item holds, for its icon and its "Kind" column.</summary>
public enum FileKind
{
    Folder,
    Image,
    Video,
    Audio,
    Archive,
    Code,
    Text,
    Document,
    Spreadsheet,
    Presentation,
    Pdf,
    Program,
    Other,
}

/// <param name="Size">In bytes; null for a folder.</param>
public sealed record FileEntry(string Name, string FullPath, FileKind Kind, long? Size, DateTime Modified, bool IsHidden)
{
    public bool IsFolder => Kind == FileKind.Folder;

    /// <summary>The extension without its dot, in lower case ("png"); empty for a folder or a name without one.</summary>
    public string Extension => IsFolder ? "" : Path.GetExtension(Name).TrimStart('.').ToLowerInvariant();
}

/// <summary>A folder of the side pane: the home folder, Documents, Downloads…</summary>
/// <param name="TitleKey">Its name, a string key ("files.place.documents").</param>
public sealed record Place(string TitleKey, string FullPath, string IconKey);

/// <summary>A drive or volume, with how full it is.</summary>
public sealed record Drive(string Name, string FullPath, long TotalBytes, long FreeBytes)
{
    /// <summary>The used share, from 0 to 100.</summary>
    public double UsedPercent => TotalBytes <= 0 ? 0 : Math.Round(100.0 * (TotalBytes - FreeBytes) / TotalBytes, 1);
}
