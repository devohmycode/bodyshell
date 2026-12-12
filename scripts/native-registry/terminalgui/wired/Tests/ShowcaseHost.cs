using System.Drawing;
using NativeApp.Localization;
using NativeApp.Platform;
using NativeApp.Theming;
using Terminal.Gui.App;
using Terminal.Gui.Drivers;
using Terminal.Gui.Input;
using Terminal.Gui.Testing;
using Terminal.Gui.Time;
using Xunit.Sdk;
using Xunit.v3;
using Attribute = Terminal.Gui.Drawing.Attribute;

// The tests run one after the other: the language and Terminal.Gui's glyphs are one value for the whole process.
[assembly: Parallelization(Mode = ParallelMode.None)]

namespace NativeApp.Tests;

/// <summary>
/// The showcase on a simulated terminal: Terminal.Gui's ANSI driver with no terminal behind it, its screen read back as
/// rows of text, its keys sent one by one, its clock moved only by the test.
/// </summary>
public sealed class ShowcaseHost : IDisposable
{
    public const int Width = Showcase.Left + 2 + Showcase.Right;

    public const int Height = 50;

    private readonly SessionToken? _session;
    private readonly Language _language = I18n.Current;

    // Terminal.Gui reads this variable: no real terminal is looked for, whatever runs the tests.
    static ShowcaseHost() => Environment.SetEnvironmentVariable("DisableRealDriverIO", "1");

    public ShowcaseHost(Language language = Language.English, bool ascii = false, ColorDepth depth = ColorDepth.TrueColor, bool dark = true)
    {
        I18n.Current = language;
        Time = new VirtualTimeProvider();
        App = Application.Create(Time);
        App.Init(DriverRegistry.Names.ANSI);
        App.Driver!.SetScreenSize(Width, Height);
        Theme = new Theme(dark, depth, ascii);
        Theme.Symbols.Apply();
        App.Driver.Force16Colors = Theme.Force16Colors;
        Showcase = new Showcase(Theme);
        _session = App.Begin(Showcase);
    }

    public IApplication App { get; }

    public VirtualTimeProvider Time { get; }

    public Theme Theme { get; }

    public Showcase Showcase { get; }

    /// <summary>The screen, drawn again, as one text, rows ending without their trailing spaces.</summary>
    public string Text()
    {
        App.LayoutAndDraw();
        string text = App.Driver!.ToString() ?? string.Empty;
        return string.Join('\n', text.TrimEnd('\r', '\n').Split('\n').Select(row => row.TrimEnd('\r').TrimEnd()));
    }

    /// <summary>The colours and the style of a cell.</summary>
    public Attribute AttributeAt(int column, int row)
    {
        App.LayoutAndDraw();
        return App.Driver!.Contents![row, column].Attribute ?? default;
    }

    /// <summary>Presses keys, one after the other.</summary>
    public void Press(params Key[] keys)
    {
        foreach (Key key in keys)
        {
            App.InjectKey(key);
        }
    }

    /// <summary>Types a text, one character after the other.</summary>
    public void Type(string text)
    {
        foreach (char character in text)
        {
            App.InjectKey(new Key(character));
        }
    }

    /// <summary>Clicks a cell with the left button.</summary>
    public void Click(int column, int row)
    {
        App.LayoutAndDraw();
        App.InjectSequence(InputInjectionExtensions.LeftButtonClick(new Point(column, row)));
    }

    /// <summary>Moves the app's clock forward, a twentieth of a second at a time, running the timers that come due.</summary>
    public void Advance(TimeSpan span)
    {
        TimeSpan step = TimeSpan.FromMilliseconds(50);
        for (TimeSpan gone = TimeSpan.Zero; gone < span; gone += step)
        {
            Time.Advance(step);
            App.TimedEvents?.RunTimers();
        }
    }

    public void Dispose()
    {
        if (_session is not null && Showcase.IsRunning)
        {
            App.End(_session);
        }

        Showcase.Dispose();
        App.Dispose();
        I18n.Current = _language;
    }
}
