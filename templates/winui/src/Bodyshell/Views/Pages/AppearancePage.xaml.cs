using Bodyshell.Services;
using Bodyshell.Views;
using Bodyshell.Settings;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media;

namespace Bodyshell.Views.Pages;

public sealed partial class AppearancePage : LocalizedPage
{
    /// <summary>True while the page shows the saved settings: the choices it makes then are not changes.</summary>
    private bool _showing;

    public AppearancePage()
    {
        InitializeComponent();
        Loaded += (_, _) =>
        {
            Show();
            SystemPreferences.Changed += SystemPreferences_Changed;
        };
        Unloaded += (_, _) => SystemPreferences.Changed -= SystemPreferences_Changed;
    }

    // A contrast theme or transparency effects changed in Windows while the page is open.
    private void SystemPreferences_Changed(object? sender, EventArgs e) => ShowBackdropFallback();

    /// <summary>Says when Windows draws a plain background in place of the chosen material.</summary>
    private void ShowBackdropFallback() =>
        BackdropFallback.Visibility = ThemeService.SystemForcesSolid && Theme.Backdrop != Backdrop.Solid
            ? Visibility.Visible
            : Visibility.Collapsed;

    protected override void UpdateTexts()
    {
        Bindings.Update();
        // The "System" choice of the language list is a text of the interface too.
        if (LanguageChoice.Items.FirstOrDefault() is ComboBoxItem system) system.Content = Loc["theme.language_system"];
    }

    public bool MicaSupported { get; } = ThemeService.IsMicaSupported;

    public bool AcrylicSupported { get; } = ThemeService.IsAcrylicSupported;

    private static ThemeSettings Theme => App.Store.Settings.Theme;

    /// <summary>Puts the saved settings in the page's controls.</summary>
    private void Show()
    {
        _showing = true;
        Check(ThemeChoices, Theme.Mode.ToString());
        // The choice as saved (or what this computer draws of it): a plain background asked for by Windows is said apart.
        Check(BackdropChoices, ThemeService.Supported(Theme.Backdrop).ToString());
        ShowBackdropFallback();
        ShowAccents();
        ShowLanguages();
        _showing = false;
    }

    private void ShowAccents()
    {
        AccentSwatches.Children.Clear();
        foreach (var hex in ThemeService.Accents)
        {
            AccentService.TryParse(hex, out var color);
            var chosen = string.Equals(Theme.Accent, hex, StringComparison.OrdinalIgnoreCase);
            var swatch = new Button
            {
                Width = 32,
                Height = 32,
                Padding = new Thickness(0),
                CornerRadius = new CornerRadius(16),
                Background = new SolidColorBrush(color),
                BorderThickness = new Thickness(chosen ? 2 : 1),
                BorderBrush = (Brush)Application.Current.Resources[chosen ? "TextFillColorPrimaryBrush" : "ControlStrokeColorDefaultBrush"],
                Content = chosen ? new FontIcon { Glyph = "", FontSize = 12, Foreground = new SolidColorBrush(Microsoft.UI.Colors.White) } : null,
                Tag = hex,
            };
            AutomationProperties.SetName(swatch, hex);
            ToolTipService.SetToolTip(swatch, hex);
            swatch.Click += (sender, _) => SetAccent((string)((Button)sender).Tag);
            AccentSwatches.Children.Add(swatch);
        }
        SystemAccentButton.Style = (Style)Application.Current.Resources[Theme.Accent is null ? "AccentButtonStyle" : "DefaultButtonStyle"];
        if (AccentService.TryParse(Theme.Accent, out var current)) AccentPicker.Color = current;
    }

    private void ShowLanguages()
    {
        LanguageChoice.Items.Clear();
        LanguageChoice.Items.Add(new ComboBoxItem { Content = Loc["theme.language_system"], Tag = Localizer.SystemLanguage });
        foreach (var (code, name) in Localizer.Languages)
            LanguageChoice.Items.Add(new ComboBoxItem { Content = name, Tag = code });
        LanguageChoice.SelectedItem = LanguageChoice.Items.OfType<ComboBoxItem>()
            .FirstOrDefault(item => item.Tag as string == App.Store.Settings.Language) ?? LanguageChoice.Items[0];
    }

    private void SetAccent(string? hex)
    {
        App.Store.Update(settings => settings.Theme.Accent = hex);
        ShowAccents();
    }

    /// <summary>Checks the radio button of a group whose Tag is the value.</summary>
    private static void Check(Panel group, string value)
    {
        foreach (var button in group.Children.OfType<RadioButton>()) button.IsChecked = button.Tag as string == value;
    }

    private void Theme_Checked(object sender, RoutedEventArgs e)
    {
        if (_showing || !Enum.TryParse<ThemeMode>(((RadioButton)sender).Tag as string, out var mode) || mode == Theme.Mode) return;
        App.Store.Update(settings => settings.Theme.Mode = mode);
        // The swatch borders follow the theme.
        ShowAccents();
    }

    private void Backdrop_Checked(object sender, RoutedEventArgs e)
    {
        if (_showing || !Enum.TryParse<Backdrop>(((RadioButton)sender).Tag as string, out var backdrop) || backdrop == Theme.Backdrop) return;
        App.Store.Update(settings => settings.Theme.Backdrop = backdrop);
    }

    private void LanguageChoice_SelectionChanged(object sender, SelectionChangedEventArgs e)
    {
        if (_showing || LanguageChoice.SelectedItem is not ComboBoxItem { Tag: string code }) return;
        App.Store.Update(settings => settings.Language = code);
    }

    private void SystemAccent_Click(object sender, RoutedEventArgs e) => SetAccent(null);

    private void ApplyCustomAccent_Click(object sender, RoutedEventArgs e)
    {
        CustomAccentFlyout.Hide();
        SetAccent(AccentService.ToHex(AccentPicker.Color));
    }

    private void Reset_Click(object sender, RoutedEventArgs e)
    {
        App.Store.Update(settings => settings.Theme = new ThemeSettings());
        Show();
    }
}
