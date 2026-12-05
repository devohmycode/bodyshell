// Reads the disk for the file browser, off the UI thread: a folder's items, the usual places, the drives. Items the
// user may not read are skipped rather than failing the whole folder.

namespace Bodyshell.Services.Files;

public static class FolderReader
{
    /// <summary>The items of <paramref name="path"/>, folders first, then by name.</summary>
    /// <exception cref="UnauthorizedAccessException">The folder itself cannot be read.</exception>
    /// <exception cref="DirectoryNotFoundException">The folder does not exist (any more).</exception>
    public static Task<IReadOnlyList<FileEntry>> ListAsync(string path, bool showHidden, CancellationToken cancel) =>
        Task.Run(() => List(path, showHidden, cancel), cancel);

    private static IReadOnlyList<FileEntry> List(string path, bool showHidden, CancellationToken cancel)
    {
        var options = new EnumerationOptions
        {
            IgnoreInaccessible = true,
            RecurseSubdirectories = false,
            // On Linux and macOS, .NET marks a name that starts with a dot as hidden.
            AttributesToSkip = showHidden ? 0 : FileAttributes.Hidden | FileAttributes.System,
        };
        var items = new List<FileEntry>();
        foreach (var info in new DirectoryInfo(path).EnumerateFileSystemInfos("*", options))
        {
            cancel.ThrowIfCancellationRequested();
            try
            {
                var hidden = info.Attributes.HasFlag(FileAttributes.Hidden);
                items.Add(info is FileInfo file
                    ? new FileEntry(file.Name, file.FullName, FileKinds.Of(file.Extension.TrimStart('.')), file.Length, file.LastWriteTime, hidden)
                    : new FileEntry(info.Name, info.FullName, FileKind.Folder, null, info.LastWriteTime, hidden));
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                // A file removed while listing, or a broken link: leave it out.
            }
        }
        return items;
    }

    /// <summary>The home folder and the usual ones under it that exist on this machine.</summary>
    public static IReadOnlyList<Place> Places()
    {
        var home = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        var candidates = new List<Place>
        {
            new("files.place.home", home, "FileIcon.FolderHome"),
            new("files.place.desktop", Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "FileIcon.Monitor"),
            new("files.place.documents", Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "FileIcon.Documents"),
            new("files.place.downloads", Path.Combine(home, "Downloads"), "FileIcon.DownloadFolder"),
            new("files.place.pictures", Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "FileIcon.Pictures"),
            new("files.place.music", Environment.GetFolderPath(Environment.SpecialFolder.MyMusic), "FileIcon.Music"),
            new("files.place.videos", Environment.GetFolderPath(Environment.SpecialFolder.MyVideos), "FileIcon.Videos"),
        };
        // An unset special folder comes back empty, or as the home folder itself on some Linux desktops.
        return candidates
            .Where((place, index) => place.FullPath != "" && Directory.Exists(place.FullPath) && (index == 0 || place.FullPath != home))
            .DistinctBy(place => place.FullPath)
            .ToList();
    }

    /// <summary>The ready drives with a size: disks, removable drives, network shares.</summary>
    public static IReadOnlyList<Drive> Drives()
    {
        var drives = new List<Drive>();
        foreach (var drive in DriveInfo.GetDrives())
        {
            try
            {
                if (!drive.IsReady || drive.TotalSize <= 0)
                    continue;
                if (drive.DriveType is not (DriveType.Fixed or DriveType.Removable or DriveType.Network))
                    continue;
                // Linux lists every mount; keep the root and the user's own volumes.
                if (!OperatingSystem.IsWindows() && drive.Name != "/" && !IsUserMount(drive.Name))
                    continue;
                var name = OperatingSystem.IsWindows() && !string.IsNullOrWhiteSpace(drive.VolumeLabel)
                    ? $"{drive.VolumeLabel} ({drive.Name.TrimEnd('\\')})"
                    : drive.Name;
                drives.Add(new Drive(name, drive.RootDirectory.FullName, drive.TotalSize, drive.AvailableFreeSpace));
            }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                // A drive that went away while asking.
            }
        }
        return drives;
    }

    private static bool IsUserMount(string path) =>
        path.StartsWith("/media/", StringComparison.Ordinal)
        || path.StartsWith("/run/media/", StringComparison.Ordinal)
        || path.StartsWith("/mnt/", StringComparison.Ordinal)
        || path.StartsWith("/Volumes/", StringComparison.Ordinal);

    /// <summary>The drive that holds <paramref name="path"/>, the one with the longest matching root.</summary>
    public static Drive? DriveOf(string path, IReadOnlyList<Drive> drives) =>
        drives.Where(d => path.StartsWith(d.FullPath, OperatingSystem.IsWindows() ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal))
              .MaxBy(d => d.FullPath.Length);

    /// <summary>The start of a text file, for the preview: null when it looks binary or cannot be read.</summary>
    public static Task<string?> ReadStartAsync(string path, int maxBytes, CancellationToken cancel) => Task.Run(async () =>
    {
        try
        {
            await using var stream = File.OpenRead(path);
            var buffer = new byte[maxBytes];
            var read = await stream.ReadAsync(buffer, cancel);
            if (Array.IndexOf(buffer, (byte)0, 0, read) >= 0)
                return null;
            return System.Text.Encoding.UTF8.GetString(buffer, 0, read);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            return null;
        }
    }, cancel);
}
