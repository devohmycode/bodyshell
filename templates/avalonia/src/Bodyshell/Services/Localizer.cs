// UI strings. Each language is a flat JSON file (Assets/i18n/<code>.json, "key": "text"), plus one per module that
// has strings of its own (Assets/i18n/<module>.<code>.json); the current language's strings
// are published in a ResourceDictionary, so XAML reads them with {DynamicResource some.key} and follows a language
// switch live. Keys missing from a language fall back to the default one (en). To add a language, copy each fr file
// (fr.json, gallery.fr.json…) to de.json, gallery.de.json…, translate them, and add the code and its name to
// `Languages` and `Names` below.

using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using Avalonia;
using Avalonia.Controls;
using Avalonia.Platform;

namespace Bodyshell.Services;

public sealed class Localizer
{
    /// <summary>The language every other one falls back to: the source of the keys.</summary>
    public const string DefaultLanguage = "en";

    /// <summary>The setting that follows the operating system's language.</summary>
    public const string SystemLanguage = "auto";

    /// <summary>Languages shipped in Assets/i18n. Add a code here and its JSON file there.</summary>
    public static readonly IReadOnlyList<string> Languages = ["en", "fr"];

    /// <summary>Each language named in its own language, whatever the one in use.</summary>
    public static readonly IReadOnlyDictionary<string, string> Names = new Dictionary<string, string>
    {
        ["en"] = "English",
        ["fr"] = "Français",
    };

    private readonly ResourceDictionary _resources = [];
    private Dictionary<string, string> _fallback = [];
    private Dictionary<string, string> _current = [];

    /// <summary>The language in use ("en", "fr").</summary>
    public string Language { get; private set; } = DefaultLanguage;

    public event EventHandler? LanguageChanged;

    /// <summary>Registers the string dictionary with the application so XAML can use DynamicResource.</summary>
    public void Attach(Application app)
    {
        _fallback = Load(DefaultLanguage);
        app.Resources.MergedDictionaries.Add(_resources);
    }

    /// <summary>Switches the UI language: a language code, or "auto" for the OS language.</summary>
    public void SetLanguage(string setting)
    {
        var code = Resolve(setting);
        if (code == Language && _current.Count > 0)
            return;
        Language = code;
        _current = code == DefaultLanguage ? _fallback : Load(code);
        foreach (var (key, text) in _fallback)
            _resources[key] = _current.GetValueOrDefault(key, text);
        LanguageChanged?.Invoke(this, EventArgs.Empty);
    }

    /// <summary>The text for <paramref name="key"/>, or the key itself when no language has it.</summary>
    public string this[string key] => _current.GetValueOrDefault(key) ?? _fallback.GetValueOrDefault(key) ?? key;

    /// <summary>The culture of the language in use: numbers and dates written the way its readers expect.</summary>
    public CultureInfo Culture => CultureInfo.GetCultureInfo(Language);

    public string Format(string key, params object[] args) => string.Format(Culture, this[key], args);

    /// <summary>
    /// A count in words: the string "<paramref name="key"/>.one" for one (and for zero in French), else
    /// "<paramref name="key"/>.other", with {0} the count ("files.items.one": "{0} item").
    /// </summary>
    public string Plural(string key, long count) =>
        Format((Language == "fr" ? count <= 1 : count == 1) ? $"{key}.one" : $"{key}.other", count);

    private static string Resolve(string setting)
    {
        if (Languages.Contains(setting))
            return setting;
        var os = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        return Languages.Contains(os) ? os : DefaultLanguage;
    }

    /// <summary>
    /// The strings of one language: <c>&lt;code&gt;.json</c> for the shell, merged with each module's own
    /// <c>&lt;module&gt;.&lt;code&gt;.json</c> (gallery.en.json, files.fr.json), so a module's strings go with it.
    /// </summary>
    private static Dictionary<string, string> Load(string code)
    {
        var strings = new Dictionary<string, string>();
        var files = AssetLoader.GetAssets(new Uri("avares://Bodyshell/Assets/i18n/"), null)
            .Where(uri => Path.GetFileName(uri.AbsolutePath) is var name && (name == $"{code}.json" || name.EndsWith($".{code}.json", StringComparison.Ordinal)))
            .OrderBy(uri => uri.AbsolutePath, StringComparer.Ordinal);
        foreach (var uri in files)
        {
            try
            {
                using var stream = AssetLoader.Open(uri);
                foreach (var (key, text) in JsonSerializer.Deserialize(stream, LocalizerJsonContext.Default.DictionaryStringString) ?? [])
                    strings[key] = text;
            }
            catch (Exception ex) when (ex is FileNotFoundException or JsonException)
            {
                AppLog.Error(ex, $"Could not read the strings of {uri.AbsolutePath}");
            }
        }
        return strings;
    }
}

/// <summary>Reads a language's JSON file without reflection (trimming and AOT keep working).</summary>
[JsonSerializable(typeof(Dictionary<string, string>))]
internal sealed partial class LocalizerJsonContext : JsonSerializerContext;
