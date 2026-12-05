// Reads and writes settings.json in the app's data folder, %APPDATA%\Bodyshell.
// BODYSHELL_DATA_DIR points it elsewhere (tests, portable installs).

using System.Diagnostics;
using System.Text.Json;

namespace Bodyshell.Settings;

public sealed class SettingsStore
{
    /// <summary>The folder name under the user's application data. Rename it with the app.</summary>
    public const string AppFolder = "Bodyshell";

    public const string FileName = "settings.json";

    public SettingsStore(string? directory = null) =>
        Directory = directory
                    ?? Environment.GetEnvironmentVariable("BODYSHELL_DATA_DIR")
                    ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), AppFolder);

    /// <summary>The data folder, where settings.json lives.</summary>
    public string Directory { get; }

    /// <summary>The settings file.</summary>
    public string FilePath => Path.Combine(Directory, FileName);

    public AppSettings Settings { get; private set; } = new();

    /// <summary>Raised after every change: the app re-applies language and theme.</summary>
    public event EventHandler? SettingsChanged;

    /// <summary>Loads settings.json; a missing or unreadable file gives the defaults.</summary>
    public void Load()
    {
        try
        {
            if (File.Exists(FilePath))
            {
                using var stream = File.OpenRead(FilePath);
                Settings = JsonSerializer.Deserialize(stream, AppJsonContext.Default.AppSettings) ?? new AppSettings();
            }
        }
        catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
        {
            Debug.WriteLine($"Could not read {FilePath}, using the defaults: {ex.Message}");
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

    /// <summary>Changes a setting that needs nothing re-applied (the state of the navigation pane), and saves it.</summary>
    public void Remember(Action<AppSettings> change)
    {
        change(Settings);
        Save();
    }

    private void Save()
    {
        try
        {
            System.IO.Directory.CreateDirectory(Directory);
            // Written beside the file and moved over it, so a crash mid-write never leaves half a file.
            var temp = FilePath + ".tmp";
            using (var stream = File.Create(temp))
                JsonSerializer.Serialize(stream, Settings, AppJsonContext.Default.AppSettings);
            File.Move(temp, FilePath, overwrite: true);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            Debug.WriteLine($"Could not save {FilePath}: {ex.Message}");
        }
    }
}
