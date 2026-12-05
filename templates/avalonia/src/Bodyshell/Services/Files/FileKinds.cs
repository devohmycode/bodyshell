// What a file holds, by its extension, and the icon of each kind (Styles/FileIcons.axaml). Add an extension to its
// kind's list; a kind of your own needs an entry in FileKind, an icon below and a "files.kind.*" string.

namespace Bodyshell.Services.Files;

public static class FileKinds
{
    private static readonly Dictionary<string, FileKind> ByExtension = Build(new()
    {
        [FileKind.Image] = ["png", "jpg", "jpeg", "gif", "webp", "bmp", "ico", "svg", "tif", "tiff", "heic", "avif"],
        [FileKind.Video] = ["mp4", "mkv", "mov", "avi", "webm", "wmv", "m4v"],
        [FileKind.Audio] = ["mp3", "wav", "flac", "ogg", "m4a", "aac", "opus", "wma"],
        [FileKind.Archive] = ["zip", "7z", "rar", "tar", "gz", "tgz", "bz2", "xz", "zst", "iso"],
        [FileKind.Code] =
        [
            "cs", "axaml", "xaml", "csproj", "slnx", "sln", "props", "js", "mjs", "ts", "tsx", "jsx", "vue", "rs", "toml", "py",
            "go", "java", "kt", "c", "h", "cpp", "hpp", "swift", "rb", "php", "lua", "luau", "sh", "ps1", "bat", "sql",
            "html", "css", "scss", "json", "yaml", "yml", "xml",
        ],
        [FileKind.Text] = ["txt", "md", "log", "csv", "ini", "cfg", "conf", "env", "rtf"],
        [FileKind.Document] = ["doc", "docx", "odt", "pages", "epub"],
        [FileKind.Spreadsheet] = ["xls", "xlsx", "ods", "numbers"],
        [FileKind.Presentation] = ["ppt", "pptx", "odp", "key"],
        [FileKind.Pdf] = ["pdf"],
        [FileKind.Program] = ["exe", "msi", "app", "dmg", "deb", "rpm", "appimage", "dll", "so", "dylib"],
    });

    public static FileKind Of(string extension) => ByExtension.GetValueOrDefault(extension.ToLowerInvariant(), FileKind.Other);

    /// <summary>The key of the kind's icon, a geometry in Styles/FileIcons.axaml or Styles/Icons.axaml.</summary>
    public static string IconKey(FileKind kind) => kind switch
    {
        FileKind.Folder => "Icon.Folder",
        FileKind.Image => "FileIcon.FileImage",
        FileKind.Video => "FileIcon.FileVideo",
        FileKind.Audio => "FileIcon.FileMusic",
        FileKind.Archive => "FileIcon.FileArchive",
        FileKind.Code => "FileIcon.FileCode",
        FileKind.Text => "FileIcon.FileText",
        FileKind.Document => "FileIcon.FileWord",
        FileKind.Spreadsheet => "FileIcon.FileTable",
        FileKind.Presentation => "FileIcon.FilePresentation",
        FileKind.Pdf => "FileIcon.FilePdf",
        FileKind.Program => "FileIcon.FileCog",
        _ => "FileIcon.FileGeneric",
    };

    /// <summary>The kinds whose start the preview pane can show as text.</summary>
    public static bool IsText(FileKind kind) => kind is FileKind.Text or FileKind.Code;

    private static Dictionary<string, FileKind> Build(Dictionary<FileKind, string[]> lists)
    {
        var map = new Dictionary<string, FileKind>(StringComparer.Ordinal);
        foreach (var (kind, extensions) in lists)
            foreach (var extension in extensions)
                map[extension] = kind;
        return map;
    }
}
