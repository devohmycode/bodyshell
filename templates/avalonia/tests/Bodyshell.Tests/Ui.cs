// What the tests do with the interface: open the main window as the app does, press keys, move the pointer, let
// time pass, find the focus and the controls.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Headless;
using Avalonia.Input;
using Avalonia.LogicalTree;
using Avalonia.Threading;
using Avalonia.VisualTree;
using Bodyshell.ViewModels;
using Bodyshell.Views;

namespace Bodyshell.Tests;

public static class Ui
{
    private static bool _started;

    /// <summary>Runs a test's body on the app's UI thread (see TestApp).</summary>
    public static Task Run(Action body) =>
        HeadlessUnitTestSession.GetOrStartForAssembly(typeof(Ui).Assembly)
            .Dispatch(body, TestContext.Current.CancellationToken);

    /// <summary>What App does at start-up with a desktop lifetime, which the headless platform has not: settings,
    /// texts in English, theme.</summary>
    private static void Start()
    {
        if (_started)
            return;
        _started = true;
        App.Store.Load();
        App.Localizer.Attach(Application.Current!);
        App.Localizer.SetLanguage("en");
        App.Theme.Apply(App.Store.Settings.Theme, App.Localizer.Language);
    }

    /// <summary>Opens the main window on the page whose title key is given (nav.home, nav.components…).</summary>
    public static Window MainWindow(string page = "nav.home")
    {
        Start();
        var vm = new MainWindowViewModel(App.Store, App.Localizer);
        var window = new MainWindow { DataContext = vm, Width = 1280, Height = 900 };
        window.Show();
        vm.Navigate(page);
        Settle();
        return window;
    }

    /// <summary>Runs what the UI thread has queued: layout, bindings, posted work.</summary>
    public static void Settle() => Dispatcher.UIThread.RunJobs();

    /// <summary>Lets <paramref name="time"/> pass with the UI thread's loop running, so its timers tick.</summary>
    public static void Wait(TimeSpan time)
    {
        var frame = new DispatcherFrame();
        DispatcherTimer.RunOnce(() => frame.Continue = false, time);
        Dispatcher.UIThread.PushFrame(frame);
        Settle();
    }

    public static void Press(this TopLevel top, PhysicalKey key, RawInputModifiers modifiers = RawInputModifiers.None)
    {
        top.KeyPressQwerty(key, modifiers);
        // The key may have closed the window (Escape in a dialog).
        if (top.PlatformImpl is not null)
            top.KeyReleaseQwerty(key, modifiers);
        Settle();
    }

    public static void Tab(this TopLevel top, int times = 1)
    {
        for (var i = 0; i < times; i++)
            top.Press(PhysicalKey.Tab);
    }

    public static void ShiftTab(this TopLevel top) => top.Press(PhysicalKey.Tab, RawInputModifiers.Shift);

    /// <summary>Types text in the focused control, one key and its character at a time.</summary>
    public static void Type(this TopLevel top, string text)
    {
        top.KeyTextInput(text);
        Settle();
    }

    public static IInputElement? Focused(this TopLevel top) => top.FocusManager?.GetFocusedElement();

    /// <summary>The control the focus is in, or one of its ancestors of type <typeparamref name="T"/>.</summary>
    public static T? FocusedAs<T>(this TopLevel top) where T : Visual =>
        (top.Focused() as Visual)?.FindAncestorOfType<T>(includeSelf: true);

    /// <summary>The control named <paramref name="name"/> (x:Name) anywhere in the window.</summary>
    public static T Named<T>(this TopLevel top, string name) where T : Control =>
        top.GetLogicalDescendants().OfType<T>().FirstOrDefault(c => c.Name == name)
        ?? top.GetVisualDescendants().OfType<T>().First(c => c.Name == name);

    /// <summary>Tabs until <paramref name="found"/> holds for the focused control; fails after a full lap.</summary>
    public static void TabTo(this TopLevel top, Func<IInputElement?, bool> found, int max = 120)
    {
        for (var i = 0; i < max; i++)
        {
            top.Tab();
            if (found(top.Focused()))
                return;
        }
        Assert.Fail("Tab never reached the control.");
    }

    public static void TabTo(this TopLevel top, Control control) => top.TabTo(e => ReferenceEquals(e, control));

    /// <summary>Moves the pointer over the centre of <paramref name="control"/>.</summary>
    public static void Hover(this TopLevel top, Visual control)
    {
        var centre = control.TranslatePoint(new Point(control.Bounds.Width / 2, control.Bounds.Height / 2), top)
                     ?? throw new InvalidOperationException("The control is not in this window.");
        top.MouseMove(centre);
        Settle();
    }

    /// <summary>Moves the pointer to the window's top left corner, away from the controls.</summary>
    public static void Unhover(this TopLevel top)
    {
        top.MouseMove(new Point(1, 1));
        Settle();
    }
}
