using NativeApp;
using NativeApp.Localization;
using NativeApp.Platform;
using NativeApp.Theming;
using Terminal.Gui.App;
using Terminal.Gui.Drivers;

// Every component of the registry on one screen, set up as the base item's docs say: the language from the system,
// the terminal's colour depth, the theme's glyphs handed to Terminal.Gui and its 16 colours when it has no more.
if (!Driver.IsAttachedToTerminal(out _, out _))
{
    Console.Error.WriteLine("native_app needs a terminal.");
    return 1;
}

string? Variable(string name) => Environment.GetEnvironmentVariable(name) is { Length: > 0 } value ? value : null;

I18n.Current = I18n.FromLocale(Variable("LC_ALL") ?? Variable("LANG"));
ColorDepth depth = Environment.GetEnvironmentVariable("NO_COLOR") is not null ? ColorDepth.NoColor
    : Variable("COLORTERM") is "truecolor" or "24bit" || Variable("WT_SESSION") is not null ? ColorDepth.TrueColor
    : Variable("TERM")?.Contains("256", StringComparison.Ordinal) == true ? ColorDepth.Ansi256
    : ColorDepth.Ansi16;

using IApplication app = Application.Create();
app.Init();
Theme theme = new(dark: true, depth, ascii: false);
theme.Symbols.Apply();
app.Driver!.Force16Colors = theme.Force16Colors;
using Showcase showcase = new(theme);
app.Run(showcase);
return 0;
