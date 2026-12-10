// The interface's texts, from Strings/<language>/Resources.resw. English (en-US) is the source: every key is there,
// and fr-FR has the same keys. A page shows a text with {x:Bind Loc['home.title'], Mode=OneWay}; when the language
// changes, the Localizer tells every binding at once, so texts change without restarting.

using System.ComponentModel;
using System.Globalization;
using Microsoft.Windows.ApplicationModel.Resources;

namespace Bodyshell.Services;

public sealed partial class Localizer : INotifyPropertyChanged
{
    /// <summary>The setting value that follows the language of Windows.</summary>
    public const string SystemLanguage = "auto";

    /// <summary>The languages of the app, each named in its own language. Add one with its Strings folder.</summary>
    // An array rather than a collection expression, which CsWinRT's trimming analyzer (CsWinRT1032) refuses for an
    // interface type in some projects.
    public static readonly IReadOnlyList<(string Code, string Name)> Languages = new (string Code, string Name)[]
    {
        ("en-US", "English"),
        ("fr-FR", "Français"),
    };

    public static Localizer Current { get; } = new();

    private readonly ResourceManager _manager = new();
    private ResourceContext _context;

    private Localizer()
    {
        _context = _manager.CreateResourceContext();
        Language = Languages[0].Code;
    }

    public event PropertyChangedEventHandler? PropertyChanged;

    /// <summary>The language the interface speaks now, as a code of Languages.</summary>
    public string Language { get; private set; }

    /// <summary>The text of a key in the current language, or the key itself when it is missing.</summary>
    public string this[string key] => Get(key);

    public string Get(string key) =>
        // The .resw resource "home.title" is stored as "home/title": a dot separates the parts of a resource name.
        _manager.MainResourceMap.TryGetValue("Resources/" + key.Replace('.', '/'), _context)?.ValueAsString ?? key;

    /// <summary>A text with values put in its {0}, {1}…</summary>
    public string Format(string key, params object[] values) =>
        string.Format(CultureInfo.CurrentCulture, Get(key), values);

    /// <summary>The language chosen in the settings: a code of Languages, or SystemLanguage.</summary>
    public string? Preference { get; private set; }

    /// <summary>Switches the language: a code of Languages, or SystemLanguage. The same choice again does nothing.</summary>
    public void SetLanguage(string preference)
    {
        if (preference == Preference) return;
        Preference = preference;
        var code = preference == SystemLanguage ? FromWindows() : preference;
        if (!Languages.Any(language => language.Code == code)) code = Languages[0].Code;
        Language = code;
        _context = _manager.CreateResourceContext();
        _context.QualifierValues["Language"] = code;
        CultureInfo.CurrentUICulture = CultureInfo.CurrentCulture = new CultureInfo(code);
        // The texts that WinUI's controls carry themselves (a date picker's placeholder, a number box's buttons) follow
        // this language in the controls made from now on.
        Microsoft.Windows.Globalization.ApplicationLanguages.PrimaryLanguageOverride = code;
        // An empty name refreshes every binding of every key.
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(string.Empty));
    }

    /// <summary>The first language of Windows that the app speaks, else English.</summary>
    private static string FromWindows()
    {
        foreach (var tag in Windows.System.UserProfile.GlobalizationPreferences.Languages)
        {
            var match = Languages.FirstOrDefault(language =>
                string.Equals(language.Code.Split('-')[0], tag.Split('-')[0], StringComparison.OrdinalIgnoreCase));
            if (match.Code is not null) return match.Code;
        }
        return Languages[0].Code;
    }
}
