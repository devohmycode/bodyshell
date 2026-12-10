// Reads and writes settings.json in the app's data folder:
//   Windows  %APPDATA%\Bodyshell
//   Linux    ~/.config/Bodyshell
//   macOS    ~/Library/Application Support/Bodyshell
// BODYSHELL_DATA_DIR points it elsewhere (tests, portable installs).

using System.Text.Json;
using Bodyshell.Services;

namespace Bodyshell.Settings;

public sealed class SettingsStore
{
    /// <summary>The folder name under the user's application data. Rename it with the app.</summary>
    public const string AppFolder = "Bodyshell";

    public const string FileName = "settings.json";

    public SettingsStore(string? directory = null) =>
        Directory = directory
                    ?? Environment.GetEnvironmentVariable("BODYSHELL_DATA_DIR")
                    ?? DefaultDirectory();

    /// <summary>
    /// The app's folder in the user's application data. .NET maps ApplicationData to ~/.config on macOS as on Linux;
    /// a Mac app's data belongs in ~/Library/Application Support, which is LocalApplicationData there.
    /// </summary>
    public static string DefaultDirectory() =>
        Path.Combine(Environment.GetFolderPath(OperatingSystem.IsMacOS()
            ? Environment.SpecialFolder.LocalApplicationData
            : Environment.SpecialFolder.ApplicationData), AppFolder);

    /// <summary>The data folder: settings.json, and the user's own theme.json.</summary>
    public string Directory { get; }

    public AppSettings Settings { get; private set; } = new();

    /// <summary>Raised after every save: the app re-applies language and theme.</summary>
    public event EventHandler? SettingsChanged;

    /// <summary>Loads settings.json; a missing or unreadable file gives the defaults.</summary>
    public void Load()
    {
        var path = Path.Combine(Directory, FileName);
        try
        {
            if (File.Exists(path))
            {
                using var stream = File.OpenRead(path);
                Settings = JsonSerializer.Deserialize(stream, AppJsonContext.Default.AppSettings) ?? new AppSettings();
            }
        }
        catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
        {
            AppLog.Error(ex, $"Could not read {path}; using the defaults");
            Settings = new AppSettings();
        }
    }

    /// <summary>Changes the settings, saves them and tells the app.</summary>
    public void Update(Action<AppSettings> change)
    {
        change(Settings);
        Save();
        SettingsChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>Remembers the window zoom without re-applying the theme.</summary>
    public void SaveUiScale(double scale)
    {
        Settings.UiScale = scale;
        Save();
    }

    private void Save()
    {
        var path = Path.Combine(Directory, FileName);
        try
        {
            System.IO.Directory.CreateDirectory(Directory);
            // Written beside the file and moved over it, so a crash mid-write never leaves half a file.
            var temp = path + ".tmp";
            using (var stream = File.Create(temp))
                JsonSerializer.Serialize(stream, Settings, AppJsonContext.Default.AppSettings);
            File.Move(temp, path, overwrite: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            AppLog.Error(ex, $"Could not save {path}");
        }
    }
}
