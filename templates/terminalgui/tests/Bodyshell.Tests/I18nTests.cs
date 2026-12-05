using System.Reflection;
using System.Text.RegularExpressions;
using Bodyshell.Localization;

namespace Bodyshell.Tests;

/// <summary>
/// The texts of the interface: every text exists in English and in French, every key the code asks for is in the
/// catalogues, and no catalogue holds a text the code no longer uses.
/// </summary>
public partial class I18nTests
{
    /// <summary>The keys the app's code asks for with <c>T("…")</c>, each with a file that names it.</summary>
    private static Dictionary<string, string> KeysOfTheCode()
    {
        string source = typeof(I18nTests).Assembly.GetCustomAttributes<AssemblyMetadataAttribute>().Single(attribute => attribute.Key == "AppSource").Value!;
        Assert.True(Directory.Exists(source), $"the app's code is in {source}");
        char separator = Path.DirectorySeparatorChar;
        Dictionary<string, string> keys = [];
        foreach (string file in Directory.EnumerateFiles(source, "*.cs", SearchOption.AllDirectories))
        {
            if (file.Contains($"{separator}bin{separator}", StringComparison.Ordinal) || file.Contains($"{separator}obj{separator}", StringComparison.Ordinal))
            {
                continue;
            }

            foreach (Match call in TextCall().Matches(File.ReadAllText(file)))
            {
                keys.TryAdd(call.Groups[1].Value, Path.GetFileName(file));
            }
        }

        return keys;
    }

    // The names between braces of a text: "Welcome to {app}" holds "app".
    private static string[] Values(string text) => [.. Placeholder().Matches(text).Select(match => match.Value).Order(StringComparer.Ordinal)];

    [Fact]
    public void Every_text_of_the_interface_exists_in_both_languages()
    {
        IReadOnlyDictionary<string, string> english = I18n.Catalogue(Language.English);
        Assert.NotEmpty(english);
        // each catalogue has its French: en.json and fr.json, and one pair per module
        Assert.Equal(
            I18n.CatalogueNames(Language.English).Select(name => name.Replace("en.json", "fr.json", StringComparison.Ordinal)),
            I18n.CatalogueNames(Language.French));

        foreach (Language language in I18n.All)
        {
            IReadOnlyDictionary<string, string> texts = I18n.Catalogue(language);
            string[] missing = [.. english.Keys.Where(key => !texts.ContainsKey(key)).Order(StringComparer.Ordinal)];
            string[] extra = [.. texts.Keys.Where(key => !english.ContainsKey(key)).Order(StringComparer.Ordinal)];
            Assert.True(missing.Length == 0, $"{I18n.NameOf(language)} lacks: {string.Join(", ", missing)}");
            Assert.True(extra.Length == 0, $"{I18n.NameOf(language)} has texts that English lacks: {string.Join(", ", extra)}");
            foreach ((string key, string text) in texts)
            {
                Assert.False(string.IsNullOrWhiteSpace(text), $"{I18n.NameOf(language)}: \"{key}\" is empty");
                // the same values in a text and in its translation
                Assert.Equal(Values(english[key]), Values(text));
            }
        }
    }

    [Fact]
    public void Every_text_the_code_asks_for_is_in_the_catalogues_and_none_is_left_over()
    {
        Dictionary<string, string> code = KeysOfTheCode();
        IReadOnlyDictionary<string, string> english = I18n.Catalogue(Language.English);
        Assert.NotEmpty(code);

        string[] missing = [.. code.Where(key => !english.ContainsKey(key.Key)).Select(key => $"{key.Key} ({key.Value})").Order(StringComparer.Ordinal)];
        Assert.True(missing.Length == 0, $"texts the code asks for that no catalogue has: {string.Join(", ", missing)}");

        string[] unused = [.. english.Keys.Where(key => !code.ContainsKey(key)).Order(StringComparer.Ordinal)];
        Assert.True(unused.Length == 0, $"texts of the catalogues that the code no longer uses: {string.Join(", ", unused)}");
    }

    [Fact]
    public void A_text_comes_in_the_language_of_the_interface_and_in_english_when_it_lacks_one()
    {
        Language before = I18n.Current;
        try
        {
            I18n.Current = Language.French;
            Assert.Equal("Accueil", I18n.T("nav.home"));
            Assert.Equal($"Bienvenue dans {AppInfo.AppName}", I18n.T("home.title", ("app", AppInfo.AppName)));
            I18n.Current = Language.English;
            Assert.Equal("Home", I18n.T("nav.home"));
            // a key no catalogue has shows as itself: the tests above keep that from happening
            Assert.Equal("no.such.text", I18n.T("no.such.text"));
        }
        finally
        {
            I18n.Current = before;
        }
    }

    [Fact]
    public void Values_take_their_place_in_a_text()
    {
        Assert.Equal("3 of 12", I18n.Fill("{n} of {total}", ("n", 3), ("total", 12)));
        Assert.Equal("Welcome to Notes", I18n.Fill("Welcome to {app}", ("app", "Notes")));
        Assert.Equal("Nothing to fill", I18n.Fill("Nothing to fill"));
    }

    [Fact]
    public void A_locale_gives_french_only_when_it_is_french()
    {
        Assert.Equal(Language.French, I18n.FromLocale("fr_FR.UTF-8"));
        Assert.Equal(Language.French, I18n.FromLocale("fr-CA"));
        Assert.Equal(Language.English, I18n.FromLocale("en_GB.UTF-8"));
        Assert.Equal(Language.English, I18n.FromLocale("de_DE"));
        Assert.Equal(Language.English, I18n.FromLocale("C"));
        Assert.Equal(Language.English, I18n.FromLocale(null));
    }

    // A call to T with its key written as a literal: T("home.title") or I18n.T("home.title", …).
    [GeneratedRegex(@"\bT\(\s*""([^""\\]+)""")]
    private static partial Regex TextCall();

    [GeneratedRegex(@"\{[a-z]+\}")]
    private static partial Regex Placeholder();
}
