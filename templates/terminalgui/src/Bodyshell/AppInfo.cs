using System.Reflection;

namespace Bodyshell;

/// <summary>What names the app. create-bodyshell rewrites these when a project starts from the template.</summary>
public static class AppInfo
{
    /// <summary>The name the header and the About page show; the header's mark is its first letter.</summary>
    public const string AppName = "Bodyshell";

    /// <summary>The app's folder under the user's configuration folder, where <c>settings.toml</c> is kept.</summary>
    public const string ConfigFolder = "bodyshell";

    /// <summary>The variable that points the settings at another folder (the tests use it).</summary>
    public const string ConfigDirVariable = "BODYSHELL_CONFIG_DIR";

    /// <summary>The variable that asks for ASCII symbols, whatever the setting.</summary>
    public const string AsciiVariable = "BODYSHELL_ASCII";

    /// <summary>The header's mark: the first letter or digit of the name.</summary>
    public static string Mark { get; } = AppName.FirstOrDefault(char.IsLetterOrDigit, 'A').ToString().ToUpperInvariant();

    /// <summary>The app's version, from <c>Version</c> in <c>Directory.Build.props</c>.</summary>
    public static string Version { get; } = ReadVersion(typeof(AppInfo).Assembly);

    /// <summary>The version of Terminal.Gui the app runs on.</summary>
    public static string TerminalGuiVersion { get; } = ReadVersion(typeof(Terminal.Gui.App.Application).Assembly);

    // "0.1.0+3f2a…" when the build knows its commit: the part before the plus sign is the version.
    private static string ReadVersion(Assembly assembly)
    {
        string? text = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        text ??= assembly.GetName().Version?.ToString(3);
        return (text ?? "0.0.0").Split('+')[0];
    }
}
