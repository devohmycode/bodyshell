// Every component the registry's items brought, on Avalonia's headless platform: the window that shows them loads in
// English and in French with its texts found, the table sorts, the dialogs open over it and a toast shows in it.

using Avalonia;
using Avalonia.Controls;
using Avalonia.Controls.Notifications;
using Avalonia.Headless;
using Avalonia.Interactivity;
using Avalonia.Threading;
using Avalonia.VisualTree;
using NativeApp.Controls;
using NativeApp.Tests;
using NativeApp.Views;
using Spinner = NativeApp.Controls.Spinner;

[assembly: AvaloniaTestApplication(typeof(TestApp))]
// One App for the whole run: its texts (App.Localizer) are static.
[assembly: AvaloniaTestIsolation(AvaloniaTestIsolationLevel.PerAssembly)]

namespace NativeApp.Tests;

public static class TestApp
{
    public static AppBuilder BuildAvaloniaApp() => AppBuilder.Configure<App>().UseHeadless(new AvaloniaHeadlessPlatformOptions());
}

public class ComponentsTests
{
    private static Task Run(Action body) =>
        HeadlessUnitTestSession.GetOrStartForAssembly(typeof(ComponentsTests).Assembly).Dispatch(body, TestContext.Current.CancellationToken);

    /// <summary>A text of the language in use, found in the project's Assets/i18n files (not its key).</summary>
    private static string Text(string key)
    {
        var text = App.Localizer[key];
        Assert.NotEqual(key, text);
        return text;
    }

    private static MainWindow Open(string language)
    {
        App.Localizer.SetLanguage(language);
        var window = new MainWindow();
        window.Show();
        Dispatcher.UIThread.RunJobs();
        return window;
    }

    [Theory]
    [InlineData("en")]
    [InlineData("fr")]
    public Task Every_component_shows_with_its_texts(string language) => Run(() =>
    {
        var window = Open(language);
        var toggle = window.GetVisualDescendants().OfType<ToggleSwitch>().Single();
        Assert.Equal(Text("common.on"), toggle.OnContent);
        Assert.Equal(Text("common.off"), toggle.OffContent);
        Assert.NotEmpty(window.GetVisualDescendants().OfType<TableViewRow>());
        Assert.NotNull(window.GetVisualDescendants().OfType<Spinner>().Single());
        window.Close();
    });

    [Fact]
    public Task The_table_sorts_from_its_header() => Run(() =>
    {
        var window = Open("en");
        var sort = window.GetVisualDescendants().OfType<Button>().Single(b => b.Classes.Contains("sort"));
        sort.RaiseEvent(new RoutedEventArgs(Button.ClickEvent));
        Assert.Equal(["a.txt", "b.txt", "c.txt"], window.Rows.Select(r => r.Name));
        window.Close();
    });

    [Fact]
    public Task The_dialogs_open_over_the_window() => Run(() =>
    {
        var window = Open("fr");
        var confirm = new ConfirmDialog();
        _ = confirm.ShowDialog<bool>(window);
        Dispatcher.UIThread.RunJobs();
        Assert.Equal(Text("components.dialog.title"), confirm.Title);
        Assert.Contains(confirm.GetVisualDescendants().OfType<Button>(), b => Equals(b.Content, Text("common.delete")) && b.Classes.Contains("danger"));
        confirm.Close();

        var dialog = new AppDialog { Heading = "Rename", Body = new TextBox(), PrimaryText = "Save", SecondaryText = "Cancel" };
        _ = AppDialog.Show(window.FindControl<Button>("OpenButton")!, dialog);
        Dispatcher.UIThread.RunJobs();
        Assert.Equal("Rename", dialog.Title);
        dialog.Close();

        window.Close();
    });

    [Fact]
    public Task A_toast_shows_in_the_window() => Run(() =>
    {
        var window = Open("en");
        // The window's toast area, asked for early as Toast.For says, so that the first toast shows at once.
        Toast.For(window);
        Dispatcher.UIThread.RunJobs();
        Toast.Show(window.FindControl<Button>("OpenButton")!, AlertKind.Success, "Saved", "Done");
        Dispatcher.UIThread.RunJobs();
        Assert.Single(window.GetVisualDescendants().OfType<NotificationCard>());
        window.Close();
    });
}
