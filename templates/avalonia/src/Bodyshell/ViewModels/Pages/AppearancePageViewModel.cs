// Appearance: style (Soft / Material You), light/dark, accent colour, softness (corner radius), the system font,
// reduce animations, and the window size (UiZoom). Changes apply live and are saved at once.

using Avalonia;
using Avalonia.Media;
using Avalonia.Styling;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using Bodyshell.Services;
using Bodyshell.Settings;

namespace Bodyshell.ViewModels.Pages;

public sealed partial class AppearancePageViewModel : ObservableObject, IDisposable
{
    private readonly SettingsStore _store;
    private readonly Localizer _loc;
    private readonly bool _loading;
    private bool _settingPresetOrMode;

    public AppearancePageViewModel(SettingsStore store, Localizer loc)
    {
        _store = store;
        _loc = loc;
        _loading = true;
        var theme = store.Settings.Theme;
        Style = theme.Style;
        Mode = theme.Mode;
        if (FindPreset(theme.PresetKey) is { } preset)
            Accent = preset.ActiveColor(IsDarkNow);
        else
            Accent = Color.TryParse(theme.Accent, out var c) ? c : Color.Parse(SoftPalette.DefaultAccent);
        AccentHex = Hex(Accent);
        CornerRadius = theme.CornerRadius;
        ReduceMotion = theme.ReduceMotion ?? SystemMotion.PrefersReduced();
        UseSystemFont = theme.UseSystemFont;
        SelectedLanguage = LanguageOptions.FirstOrDefault(o => o.Code == store.Settings.Language) ?? LanguageOptions[0];
        _loading = false;
        UiZoom.Changed += OnZoomChanged;
        loc.LanguageChanged += OnLanguageChanged;
        App.ThemeVariantSwitched += OnVariantSwitched;
        Motion.Changed += OnMotionChanged;
    }

    public IReadOnlyList<Color> Swatches { get; } = ThemeService.Swatches.Select(Color.Parse).ToList();

    /// <summary>One choice of the language list: "auto" (the system's) or a language code.</summary>
    public sealed record LanguageOption(string Code, string Name)
    {
        public override string ToString() => Name;
    }

    /// <summary>The system's language, then each language in its own name.</summary>
    public IReadOnlyList<LanguageOption> LanguageOptions =>
    [
        new(Localizer.SystemLanguage, _loc["theme.language_system"]),
        .. Localizer.Languages.Select(code => new LanguageOption(code, Localizer.Names.GetValueOrDefault(code, code))),
    ];

    public sealed record PresetItem(string Key, string Name, Color Color);

    /// <summary>The pastel presets, each in the colour of the variant on screen (they pair a light and a dark accent).</summary>
    public IReadOnlyList<PresetItem> PastelPresets =>
        ThemeService.Presets.Select(p => new PresetItem(p.Key, _loc[$"theme.preset.{p.Key}"], p.ActiveColor(IsDarkNow))).ToList();

    private bool IsDarkNow =>
        Mode == ThemeMode.Dark || (Mode == ThemeMode.System && Application.Current?.ActualThemeVariant == ThemeVariant.Dark);

    [ObservableProperty, NotifyPropertyChangedFor(nameof(IsSoft), nameof(IsMaterialYou))] private ThemeStyle _style;

    [ObservableProperty, NotifyPropertyChangedFor(nameof(IsModeSystem), nameof(IsModeLight), nameof(IsModeDark), nameof(PastelPresets))]
    private ThemeMode _mode;

    public bool IsSoft => Style == ThemeStyle.Soft;
    public bool IsMaterialYou => Style == ThemeStyle.MaterialYou;

    // The three mode buttons mark the one that is on.
    public bool IsModeSystem => Mode == ThemeMode.System;
    public bool IsModeLight => Mode == ThemeMode.Light;
    public bool IsModeDark => Mode == ThemeMode.Dark;

    [ObservableProperty] private Color _accent;
    [ObservableProperty] private string _accentHex = "";
    [ObservableProperty] private double _cornerRadius;
    [ObservableProperty] private bool _reduceMotion;
    [ObservableProperty] private bool _useSystemFont;
    [ObservableProperty] private LanguageOption? _selectedLanguage;

    /// <summary>The window zoom in percent (UiZoom): the buttons below, Ctrl + wheel, Ctrl + / - / 0.</summary>
    public double WindowSize => Math.Round(UiZoom.Scale * 100);

    public string WindowSizeHint => _loc.Format("theme.window_size_hint", OperatingSystem.IsMacOS() ? "Cmd" : "Ctrl");

    [RelayCommand(CanExecute = nameof(CanZoomOut))]
    private void ZoomOut() => UiZoom.ZoomOut();

    [RelayCommand(CanExecute = nameof(CanZoomIn))]
    private void ZoomIn() => UiZoom.ZoomIn();

    [RelayCommand(CanExecute = nameof(CanResetZoom))]
    private void ResetZoom() => UiZoom.Reset();

    private static bool CanZoomOut() => UiZoom.Scale > UiZoom.Min + 1e-9;
    private static bool CanZoomIn() => UiZoom.Scale < UiZoom.Max - 1e-9;
    private static bool CanResetZoom() => Math.Abs(UiZoom.Scale - 1) > 1e-9;

    // Ctrl + wheel in any window changes it too.
    private void OnZoomChanged(object? sender, EventArgs e)
    {
        OnPropertyChanged(nameof(WindowSize));
        ZoomOutCommand.NotifyCanExecuteChanged();
        ZoomInCommand.NotifyCanExecuteChanged();
        ResetZoomCommand.NotifyCanExecuteChanged();
    }

    private void OnLanguageChanged(object? sender, EventArgs e)
    {
        OnPropertyChanged(nameof(WindowSizeHint));
        OnPropertyChanged(nameof(PastelPresets));
        // "System" is named in the new language: rebuild the list and choose the same entry again, without saving.
        var code = SelectedLanguage?.Code ?? Localizer.SystemLanguage;
        OnPropertyChanged(nameof(LanguageOptions));
        _quietLanguage = true;
        try
        {
            SelectedLanguage = LanguageOptions.FirstOrDefault(o => o.Code == code);
        }
        finally
        {
            _quietLanguage = false;
        }
    }

    private bool _quietLanguage;

    // The OS switched between light and dark while Mode is System: the presets show the other colour of their pair.
    private void OnVariantSwitched(object? sender, EventArgs e)
    {
        OnPropertyChanged(nameof(PastelPresets));
        if (FindPreset(_store.Settings.Theme.PresetKey) is { } preset)
            SetAccentQuietly(preset.ActiveColor(IsDarkNow));
    }

    public void Dispose()
    {
        UiZoom.Changed -= OnZoomChanged;
        _loc.LanguageChanged -= OnLanguageChanged;
        App.ThemeVariantSwitched -= OnVariantSwitched;
        Motion.Changed -= OnMotionChanged;
    }

    // Following the system, its animation effects can change while the page is open: the switch shows the new state.
    private void OnMotionChanged(object? sender, EventArgs e)
    {
        if (_store.Settings.Theme.ReduceMotion is null)
            ReduceMotionQuietly(!Motion.Enabled);
    }

    [RelayCommand]
    private void SetStyle(ThemeStyle target) => Style = target;

    [RelayCommand]
    private void SetMode(ThemeMode target) => Mode = target;

    [RelayCommand]
    private void PickSwatch(Color color) => Accent = color;

    [RelayCommand]
    private void PickPreset(PresetItem preset)
    {
        Save(t => t.PresetKey = preset.Key);
        SetAccentQuietly(preset.Color);
    }

    [RelayCommand]
    private void ResetAll()
    {
        var defaults = new ThemeSettings();
        Style = defaults.Style;
        Mode = defaults.Mode;
        Accent = Color.Parse(defaults.Accent);
        CornerRadius = defaults.CornerRadius;
        UseSystemFont = defaults.UseSystemFont;
        Save(t => t.ReduceMotion = null);
        ReduceMotionQuietly(SystemMotion.PrefersReduced());
        UiZoom.Reset();
    }

    partial void OnStyleChanged(ThemeStyle value) => Save(t => t.Style = value);

    partial void OnModeChanged(ThemeMode value)
    {
        // A preset keeps its pair: the accent on screen becomes the other variant's colour.
        var preset = FindPreset(_store.Settings.Theme.PresetKey);
        Save(t => t.Mode = value);
        if (preset is not null)
            SetAccentQuietly(preset.ActiveColor(IsDarkNow));
    }

    partial void OnAccentChanged(Color value)
    {
        var hex = Hex(value);
        if (!string.Equals(AccentHex, hex, StringComparison.OrdinalIgnoreCase))
            AccentHex = hex;
        // Picking a colour by hand leaves the preset; a preset or a mode change sets the accent without leaving it.
        if (_settingPresetOrMode)
            Save(t => t.Accent = hex);
        else
            Save(t =>
            {
                t.PresetKey = null;
                t.Accent = hex;
            });
    }

    // Custom colour typed as #RRGGBB; ignored until it parses.
    partial void OnAccentHexChanged(string value)
    {
        if (Color.TryParse(value.Trim(), out var color) && Color.FromRgb(color.R, color.G, color.B) != Accent)
            Accent = Color.FromRgb(color.R, color.G, color.B);
    }

    partial void OnCornerRadiusChanged(double value) => Save(t => t.CornerRadius = Math.Round(value));

    private bool _quietMotion;

    partial void OnReduceMotionChanged(bool value)
    {
        if (!_quietMotion)
            Save(t => t.ReduceMotion = value);
    }

    partial void OnUseSystemFontChanged(bool value) => Save(t => t.UseSystemFont = value);

    partial void OnSelectedLanguageChanged(LanguageOption? value)
    {
        if (!_loading && !_quietLanguage && value is not null && value.Code != _store.Settings.Language)
            _store.Update(s => s.Language = value.Code);
    }

    private void SetAccentQuietly(Color color)
    {
        _settingPresetOrMode = true;
        try
        {
            Accent = color;
        }
        finally
        {
            _settingPresetOrMode = false;
        }
    }

    private void ReduceMotionQuietly(bool value)
    {
        _quietMotion = true;
        ReduceMotion = value;
        _quietMotion = false;
    }

    private static ThemeService.ThemePreset? FindPreset(string? key) =>
        string.IsNullOrEmpty(key) ? null : ThemeService.Presets.FirstOrDefault(p => string.Equals(p.Key, key, StringComparison.OrdinalIgnoreCase));

    private static string Hex(Color c) => $"#{c.R:X2}{c.G:X2}{c.B:X2}";

    private void Save(Action<ThemeSettings> change)
    {
        if (_loading)
            return;
        _store.Update(s => change(s.Theme)); // App re-applies the theme on SettingsChanged
    }
}
