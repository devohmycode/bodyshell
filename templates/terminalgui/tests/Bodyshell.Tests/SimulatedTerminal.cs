using System.Drawing;
using Terminal.Gui.App;
using Terminal.Gui.Drivers;
using Terminal.Gui.Input;
using Terminal.Gui.Testing;
using Terminal.Gui.Time;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Tests;

/// <summary>
/// A simulated terminal: Terminal.Gui's ANSI driver with no terminal behind it. The screen has the size the test
/// gives it and is read back as rows of text; keys and clicks are sent one by one; the clock moves only when the test
/// moves it, so that nothing ever waits.
/// <para>
/// The tests run one after the other (see <c>TestSetup.cs</c>): the language and Terminal.Gui's glyphs are one value
/// for the whole process.
/// </para>
/// </summary>
public abstract class SimulatedTerminal : IDisposable
{
    // Terminal.Gui reads this variable: no real terminal is looked for, whatever runs the tests.
    static SimulatedTerminal() => Environment.SetEnvironmentVariable("DisableRealDriverIO", "1");

    protected SimulatedTerminal(int width, int height)
    {
        Time = new VirtualTimeProvider();
        App = Application.Create(Time);
        App.Init(DriverRegistry.Names.ANSI);
        App.Driver!.SetScreenSize(width, height);
    }

    public IApplication App { get; }

    /// <summary>The clock of the app: it moves with <see cref="Advance"/>.</summary>
    public VirtualTimeProvider Time { get; }

    /// <summary>The screen, drawn again, row by row.</summary>
    public string[] Screen()
    {
        App.LayoutAndDraw();
        string text = App.Driver!.ToString() ?? string.Empty;
        return [.. text.TrimEnd('\r', '\n').Split('\n').Select(row => row.TrimEnd('\r'))];
    }

    /// <summary>The screen as one text, rows ending without their trailing spaces.</summary>
    public string Text() => string.Join('\n', Screen().Select(row => row.TrimEnd()));

    /// <summary>The screen as the escape sequences the terminal would get: what tells the colours written.</summary>
    public string Ansi()
    {
        App.LayoutAndDraw();
        return App.Driver!.ToAnsi();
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

    /// <summary>Turns the wheel over a cell.</summary>
    public void Wheel(int column, int row, bool down)
    {
        App.LayoutAndDraw();
        App.InjectMouse(new Mouse { ScreenPosition = new Point(column, row), Flags = down ? MouseFlags.WheeledDown : MouseFlags.WheeledUp });
    }

    /// <summary>Gives the terminal another size.</summary>
    public void Resize(int width, int height) => App.Driver!.SetScreenSize(width, height);

    /// <summary>Moves the clock forward, a twentieth of a second at a time, running the timers that come due.</summary>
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
        Close();
        App.Dispose();
        GC.SuppressFinalize(this);
    }

    /// <summary>Ends what the terminal shows, before the app is let go.</summary>
    protected abstract void Close();
}
