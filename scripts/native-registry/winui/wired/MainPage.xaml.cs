using Microsoft.UI.Dispatching;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using NativeApp.Controls;
using NativeApp.Views;

namespace NativeApp;

/// <summary>
/// Every component at work: the table sorted, a toast shown, a confirmation opened and closed. With NATIVE_APP_SMOKE
/// set to a file, the app writes there what it found once the page is on screen, and ends: 0 when every component
/// loaded and the table's texts came in French, else an error code (2 for an error, which it writes there).
/// </summary>
public sealed partial class MainPage : LocalizedPage
{
    public MainPage()
    {
        InitializeComponent();
        Table.Columns.Add(new DataTableColumn { Header = "Name", Text = row => (string)row });
        Table.ItemsSource = new List<object> { "report.pdf", "notes.txt" };
        Loaded += Page_Loaded;
    }

    /// <summary>Writes to the file NATIVE_APP_SMOKE names, if any.</summary>
    public static void Report(string text)
    {
        if (Environment.GetEnvironmentVariable("NATIVE_APP_SMOKE") is { Length: > 0 } path) File.AppendAllText(path, text + Environment.NewLine);
    }

    private async void Page_Loaded(object sender, RoutedEventArgs e)
    {
        try
        {
            await ShowEveryComponent();
        }
        catch (Exception error)
        {
            Report(error.ToString());
            Environment.Exit(2);
        }
    }

    private async Task ShowEveryComponent()
    {
        Table.SortBy(0);
        Toasts.Show(InfoBarSeverity.Success, "Saved", "Every component loaded.", "Undo", () => { });
        var confirm = new ContentDialog
        {
            XamlRoot = XamlRoot,
            Title = "Delete the file?",
            PrimaryButtonText = "Delete",
            CloseButtonText = "Keep",
            DefaultButton = ContentDialogButton.Close,
            PrimaryButtonStyle = (Style)Application.Current.Resources["DangerButtonStyle"],
        };
        DispatcherQueue.TryEnqueue(DispatcherQueuePriority.Low, () => confirm.Hide());
        await confirm.ShowAsync();
        if (Environment.GetEnvironmentVariable("NATIVE_APP_SMOKE") is not { Length: > 0 }) return;
        var text = Loc.Get("table.sorted_ascending");
        Report($"table.sorted_ascending: {text}");
        Environment.Exit(text == "tri croissant" ? 0 : 3);
    }
}
