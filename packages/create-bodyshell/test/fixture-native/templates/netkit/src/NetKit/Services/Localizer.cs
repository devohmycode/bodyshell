// The app's texts, from Strings/<language>/Resources.resw.

namespace NetKit.Services;

public sealed class Localizer
{
    public static string Title => Get("app.title");

    public static string Get(string key) => key;
}
