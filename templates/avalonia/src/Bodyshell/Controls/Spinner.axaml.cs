// Spinner: an indeterminate busy indicator (Spinner.axaml). IsActive starts and stops it; Label names it for assistive
// technology. It follows "Reduce animations" (Motion) while it is shown.

using Avalonia;
using Avalonia.Automation;
using Avalonia.Controls;
using Bodyshell.Services;

namespace Bodyshell.Controls;

public partial class Spinner : UserControl
{
    public static readonly StyledProperty<bool> IsActiveProperty =
        AvaloniaProperty.Register<Spinner, bool>(nameof(IsActive), defaultValue: true);

    public static readonly StyledProperty<string?> LabelProperty =
        AvaloniaProperty.Register<Spinner, string?>(nameof(Label));

    /// <summary>True while the task runs: the arc turns. False hides it.</summary>
    public bool IsActive
    {
        get => GetValue(IsActiveProperty);
        set => SetValue(IsActiveProperty, value);
    }

    /// <summary>What is going on, read by assistive technology ("Loading the projects").</summary>
    public string? Label
    {
        get => GetValue(LabelProperty);
        set => SetValue(LabelProperty, value);
    }

    public Spinner()
    {
        InitializeComponent();
        UpdateState();
    }

    protected override void OnAttachedToVisualTree(VisualTreeAttachmentEventArgs e)
    {
        base.OnAttachedToVisualTree(e);
        Motion.Changed += OnMotionChanged;
        UpdateState();
    }

    protected override void OnDetachedFromVisualTree(VisualTreeAttachmentEventArgs e)
    {
        Motion.Changed -= OnMotionChanged;
        base.OnDetachedFromVisualTree(e);
    }

    protected override void OnPropertyChanged(AvaloniaPropertyChangedEventArgs change)
    {
        base.OnPropertyChanged(change);
        if (change.Property == IsActiveProperty)
            UpdateState();
        else if (change.Property == LabelProperty)
            AutomationProperties.SetName(this, Label);
    }

    private void OnMotionChanged(object? sender, EventArgs e) => UpdateState();

    private void UpdateState()
    {
        PseudoClasses.Set(":active", IsActive);
        PseudoClasses.Set(":reduced", !Motion.Enabled);
        AutomationProperties.SetIsOffscreenBehavior(this, IsActive ? IsOffscreenBehavior.Default : IsOffscreenBehavior.Offscreen);
    }
}
