using System.Reflection;
using System.Text.Json;

namespace Bodyshell.Localization;

/// <summary>A language of the interface.</summary>
public enum Language
{
    English,
    French,
}

/// <summary>
/// The texts of the interface, in English and in French.
/// <para>
/// Every text the interface shows has a key (<c>home.title</c>) in the catalogues of <c>Locales/</c>:
/// <c>en.json</c> and <c>fr.json</c>, and one pair per module (<c>gallery.en.json</c>, <c>gallery.fr.json</c>). The code
/// asks for it with <see cref="T(string)"/>, or with <see cref="T(string, ValueTuple{string, object?}[])"/> when the
/// text holds values (<c>"Welcome to {app}"</c>). A key written as a literal in a call to <c>T</c> is what the tests
/// look for: they fail when a key is missing from a catalogue, or left in one that the code no longer uses.
/// </para>
/// <para>
/// To add a language: a value in <see cref="Language"/>, its code in <see cref="Code"/>, its name in
/// <see cref="NameOf"/>, and its catalogues beside the others.
/// </para>
/// </summary>
public static class I18n
{
    private static readonly Dictionary<Language, IReadOnlyDictionary<string, string>> Loaded = [];

    /// <summary>The language of the interface (from the settings).</summary>
    public static Language Current { get; set; } = Language.English;

    /// <summary>Every language, in the order the Appearance page lists them.</summary>
    public static IReadOnlyList<Language> All { get; } = [Language.English, Language.French];

    /// <summary>The text of a key in the language of the interface; in English when the language lacks it.</summary>
    public static string T(string key)
    {
        if (Catalogue(Current).TryGetValue(key, out string? text) || Catalogue(Language.English).TryGetValue(key, out text))
        {
            return text;
        }

        return key;
    }

    /// <summary>The text of a key, each <c>{name}</c> replaced by its value.</summary>
    public static string T(string key, params (string Name, object? Value)[] values) => Fill(T(key), values);

    /// <summary>Each <c>{name}</c> of a text replaced by its value. Pure.</summary>
    public static string Fill(string text, params (string Name, object? Value)[] values)
    {
        foreach ((string name, object? value) in values)
        {
            text = text.Replace("{" + name + "}", Convert.ToString(value, System.Globalization.CultureInfo.InvariantCulture), StringComparison.Ordinal);
        }

        return text;
    }

    /// <summary>The language's name, in itself.</summary>
    public static string NameOf(Language language) => language switch
    {
        Language.French => "Français",
        _ => "English",
    };

    /// <summary>The code that names the language's catalogues: <c>en.json</c>, <c>gallery.en.json</c>.</summary>
    public static string Code(Language language) => language switch
    {
        Language.French => "fr",
        _ => "en",
    };

    /// <summary>The language a locale names (<c>fr_FR.UTF-8</c>, <c>fr-CA</c>, <c>en_US</c>): French when it starts with <c>fr</c>, else English.</summary>
    public static Language FromLocale(string? locale) =>
        locale?.Trim().StartsWith("fr", StringComparison.OrdinalIgnoreCase) == true ? Language.French : Language.English;

    /// <summary>Every text of a language, by key: its catalogue and those of the modules, read once.</summary>
    public static IReadOnlyDictionary<string, string> Catalogue(Language language)
    {
        lock (Loaded)
        {
            if (!Loaded.TryGetValue(language, out IReadOnlyDictionary<string, string>? texts))
            {
                texts = Read(language);
                Loaded[language] = texts;
            }

            return texts;
        }
    }

    /// <summary>The names of the catalogues of a language, as the app carries them: <c>Locales/en.json</c>, <c>Locales/gallery.en.json</c>.</summary>
    public static IReadOnlyList<string> CatalogueNames(Language language)
    {
        string code = Code(language);
        return
        [
            .. typeof(I18n).Assembly.GetManifestResourceNames()
                .Where(name => name == $"Locales/{code}.json" || (name.StartsWith("Locales/", StringComparison.Ordinal) && name.EndsWith($".{code}.json", StringComparison.Ordinal)))
                .Order(StringComparer.Ordinal),
        ];
    }

    private static Dictionary<string, string> Read(Language language)
    {
        Dictionary<string, string> texts = new(StringComparer.Ordinal);
        Assembly assembly = typeof(I18n).Assembly;
        foreach (string name in CatalogueNames(language))
        {
            using Stream? stream = assembly.GetManifestResourceStream(name);
            if (stream is null)
            {
                continue;
            }

            using JsonDocument document = JsonDocument.Parse(stream);
            foreach (JsonProperty text in document.RootElement.EnumerateObject())
            {
                if (text.Value.ValueKind == JsonValueKind.String)
                {
                    texts[text.Name] = text.Value.GetString() ?? string.Empty;
                }
            }
        }

        return texts;
    }
}
