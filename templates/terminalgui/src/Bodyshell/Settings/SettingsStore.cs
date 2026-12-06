using System.Text;

namespace Bodyshell.Settings;

/// <summary>
/// Where the settings are kept: <c>settings.toml</c> in the app's folder of the user's configuration folder
/// (<c>%APPDATA%\bodyshell</c> on Windows, <c>$XDG_CONFIG_HOME/bodyshell</c> or <c>~/.config/bodyshell</c> on Linux,
/// <c>~/Library/Application Support/bodyshell</c> on macOS); <c>BODYSHELL_CONFIG_DIR</c> points it at another folder.
/// <para>
/// A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default. The
/// file is written when a setting changes, beside itself first and then moved over, so that a crash never leaves half
/// a file.
/// </para>
/// </summary>
public static class SettingsStore
{
    public const string FileName = "settings.toml";

    /// <summary>The settings folder: the variable's folder when it is set, else the app's folder in the user's configuration folder.</summary>
    public static string? Folder(string? variable)
    {
        if (!string.IsNullOrEmpty(variable))
        {
            return variable;
        }

        // .NET maps ApplicationData to ~/.config on macOS as on Linux; a Mac app's settings belong in
        // ~/Library/Application Support, which is LocalApplicationData there.
        Environment.SpecialFolder folder = OperatingSystem.IsMacOS()
            ? Environment.SpecialFolder.LocalApplicationData
            : Environment.SpecialFolder.ApplicationData;
        string home = Environment.GetFolderPath(folder, Environment.SpecialFolderOption.DoNotVerify);
        return home.Length == 0 ? null : Path.Combine(home, AppInfo.ConfigFolder);
    }

    /// <summary>The settings file; null on a system with no configuration folder.</summary>
    public static string? FilePath() =>
        Folder(Environment.GetEnvironmentVariable(AppInfo.ConfigDirVariable)) is { } folder ? Path.Combine(folder, FileName) : null;

    /// <summary>Reads a settings file; a missing or unreadable one gives the defaults.</summary>
    public static AppSettings Load(string path)
    {
        try
        {
            return AppSettings.FromToml(File.ReadAllText(path, Encoding.UTF8));
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException or NotSupportedException or ArgumentException)
        {
            return new AppSettings();
        }
    }

    /// <summary>Writes a settings file: beside itself first, then moved over it.</summary>
    public static void Save(string path, AppSettings settings)
    {
        if (Path.GetDirectoryName(path) is { Length: > 0 } folder)
        {
            Directory.CreateDirectory(folder);
        }

        string beside = path + ".tmp";
        File.WriteAllText(beside, settings.ToToml(), new UTF8Encoding(encoderShouldEmitUTF8Identifier: false));
        File.Move(beside, path, overwrite: true);
    }
}
