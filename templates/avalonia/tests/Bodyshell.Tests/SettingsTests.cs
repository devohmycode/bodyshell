using Bodyshell.Settings;

namespace Bodyshell.Tests;

public class SettingsTests
{
    [Fact]
    public void The_settings_folder_is_the_one_each_system_expects()
    {
        // %APPDATA% on Windows, ~/.config on Linux, ~/Library/Application Support on macOS.
        string root = OperatingSystem.IsMacOS()
            ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Library", "Application Support")
            : Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        Assert.Equal(Path.Combine(root, SettingsStore.AppFolder), SettingsStore.DefaultDirectory());
    }
}
