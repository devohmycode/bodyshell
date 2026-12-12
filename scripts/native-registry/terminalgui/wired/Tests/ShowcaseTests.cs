using NativeApp.Agents;
using NativeApp.Localization;
using NativeApp.Platform;
using NativeApp.Theming;
using Terminal.Gui.Input;

namespace NativeApp.Tests;

/// <summary>
/// The registry's items in a project not made by create-bodyshell: every component on one screen, set up as the base
/// item's docs say, drawn in English and in French with its texts found, in Unicode and in ASCII, and used with its
/// keys.
/// </summary>
public sealed class ShowcaseTests
{
    [Fact]
    public void Every_base_component_draws_on_the_screen()
    {
        using ShowcaseHost host = new();
        string text = host.Text();
        Assert.Contains("┌ Card ", text);
        Assert.Contains("A titled box on the theme's surface.", text);
        Assert.Contains("┌ Folders ", text);
        Assert.Contains("Inbox", text);
        Assert.Contains("┌ Files ", text);
        Assert.Contains("Program.cs", text);
        Assert.Contains("┌ Name ", text);
        Assert.Contains("[ ] Send me a weekly summary", text);
        Assert.Contains("General", text);
        Assert.Contains("The general settings.", text);
        Assert.Contains("( ) System   (•) Dark   ( ) Light", text);
        Assert.Contains("Light or dark colours.", text);
        Assert.Matches(@"\[ English +▾ \]", text);
        Assert.Contains(" 50%", text);
        Assert.Contains("Stopped", text);
        Assert.Contains("[ Delete… ]", text);
        Assert.Contains("Settings saved", text);
    }

    [Fact]
    public void The_base_components_take_their_keys()
    {
        using ShowcaseHost host = new();
        Showcase showcase = host.Showcase;

        showcase.List.SetFocus();
        host.Press(Key.CursorDown, Key.Enter);
        Assert.Equal(1, showcase.Picked);

        showcase.Table.SetFocus();
        host.Press(Key.CursorDown);
        Assert.Equal(1, showcase.Table.Row);

        showcase.Field.SetFocus();
        host.Type("Ada q?");
        host.Press(Key.Enter);
        Assert.Equal("Ada q?", showcase.Sent);

        showcase.Check.SetFocus();
        host.Press(Key.Space);
        Assert.True(showcase.Check.Ticked);
        Assert.Contains("[✓] Send me a weekly summary", host.Text());

        showcase.Tabs.SetFocus();
        host.Press(Key.CursorRight);
        Assert.Equal(1, showcase.Tabs.Selected);
        Assert.Contains("How the app looks.", host.Text());

        showcase.Radio.SetFocus();
        host.Press(Key.CursorRight);
        Assert.Equal(2, showcase.Radio.Selected);

        showcase.Select.SetFocus();
        host.Press(Key.Enter);
        Assert.True(showcase.Select.Open);
        host.Press(Key.CursorDown, Key.Enter);
        Assert.Equal(1, showcase.Select.Selected);
        Assert.Matches(@"\[ Français +▾ \]", host.Text());

        showcase.Progress.SetFocus();
        host.Press(Key.CursorRight);
        Assert.Equal(60, showcase.Progress.Percent);

        showcase.Spinner.SetFocus();
        host.Press(Key.Enter);
        Assert.True(showcase.Spinner.Turning);
        host.Advance(TimeSpan.FromMilliseconds(300));
        Assert.Contains("Working…", host.Text());
        host.Press(Key.Enter);
        Assert.False(showcase.Spinner.Turning);
    }

    [Fact]
    public void The_dialog_opens_over_the_screen_and_esc_cancels_it()
    {
        using ShowcaseHost host = new();
        Showcase showcase = host.Showcase;
        showcase.Delete.SetFocus();
        host.Press(Key.Enter);
        Assert.NotNull(showcase.Dialog);
        string text = host.Text();
        Assert.Contains("Delete the file?", text);
        Assert.Contains("It cannot be undone.", text);
        Assert.Contains("[ Cancel ]", text);

        host.Press(Key.Esc);
        Assert.Null(showcase.Dialog);
        Assert.False(showcase.Deleted);
        Assert.DoesNotContain("Delete the file?", host.Text());
    }

    [Fact]
    public void The_demo_plays_into_the_agent_components_in_english()
    {
        using ShowcaseHost host = new();
        string asking = Ask(host);
        Assert.Contains("You", asking);
        Assert.Contains("Rename the settings module", asking);
        Assert.Contains("Thought for 4 s", asking);
        Assert.Contains("Plan 1/3", asking);
        Assert.Contains("read_file", asking);
        Assert.Contains("Allow edit_file?", asking);
        Assert.Contains("[ Allow once ]", asking);
        Assert.Contains("[ Deny ]", asking);
        Assert.Contains("waiting for approval", asking);
        Assert.Contains("demo-model", asking);

        string done = Answer(host);
        Assert.Contains("allowed once", done);
        Assert.Contains("src/settings.rs", done);
        Assert.Contains("the 12 tests pass.", done);
        Assert.Contains("ready", done);
        Assert.DoesNotContain("agent.", done);
    }

    [Fact]
    public void The_demo_plays_into_the_agent_components_in_french()
    {
        using ShowcaseHost host = new(Language.French);
        string asking = Ask(host);
        Assert.Contains("Vous", asking);
        Assert.Contains("Réflexion de 4 s", asking);
        Assert.Contains("Autoriser edit_file ?", asking);
        Assert.Contains("[ Autoriser une fois ]", asking);
        Assert.Contains("[ Refuser ]", asking);
        Assert.Contains("risque faible", asking);
        Assert.Contains("attend votre accord", asking);
        Assert.DoesNotContain("agent.", asking);

        string done = Answer(host);
        Assert.Contains("autorisé une fois", done);
        Assert.Contains("prêt", done);
        Assert.DoesNotContain("agent.", done);
    }

    [Fact]
    public void Ascii_and_no_colour_draw_every_component_without_unicode()
    {
        using ShowcaseHost host = new(ascii: true, depth: ColorDepth.NoColor);
        Assert.Same(Palette.None, host.Theme.Palette);
        string asking = Ask(host);
        Assert.Contains("+ Folders ", asking);
        Assert.Contains("(*) Dark", asking);
        Assert.Matches(@"\[ English +v \]", asking);
        Assert.Contains("[ Delete... ]", asking);
        Assert.Contains("Allow edit_file?", asking);
        Assert.DoesNotContain("┌", asking);
        Assert.DoesNotContain("▸", asking);
        Assert.DoesNotContain("…", asking);
    }

    [Fact]
    public void Every_text_of_the_items_exists_in_both_languages()
    {
        Assert.Equal(
            I18n.CatalogueNames(Language.English).Select(name => name.Replace("en.json", "fr.json", StringComparison.Ordinal)),
            I18n.CatalogueNames(Language.French));
        IReadOnlyDictionary<string, string> english = I18n.Catalogue(Language.English);
        IReadOnlyDictionary<string, string> french = I18n.Catalogue(Language.French);
        Assert.NotEmpty(english);
        Assert.Equal(english.Keys.Order(StringComparer.Ordinal), french.Keys.Order(StringComparer.Ordinal));
        Assert.All(french, text => Assert.False(string.IsNullOrWhiteSpace(text.Value), text.Key));
    }

    [Theory]
    [InlineData(false, ColorDepth.TrueColor)]
    [InlineData(true, ColorDepth.TrueColor)]
    [InlineData(false, ColorDepth.Ansi16)]
    [InlineData(false, ColorDepth.NoColor)]
    public void The_theme_takes_the_palette_of_its_depth(bool dark, ColorDepth depth)
    {
        Theme theme = new(dark, depth, ascii: false);
        Palette expected = depth switch
        {
            ColorDepth.TrueColor => dark ? Palette.Dark : Palette.Light,
            ColorDepth.NoColor => Palette.None,
            _ => Palette.Ansi16,
        };
        Assert.Same(expected, theme.Palette);
        Assert.Equal(depth != ColorDepth.TrueColor, theme.Force16Colors);
    }

    // A message sent from the composer, and the demo played until it asks before editing: the screen then.
    private static string Ask(ShowcaseHost host)
    {
        Showcase showcase = host.Showcase;
        showcase.Composer.SetFocus();
        host.Type("Rename the settings module");
        host.Press(Key.Enter);
        showcase.Advance(TimeSpan.FromSeconds(20));
        Assert.Equal(AgentStatus.Approval, showcase.Session.Chat.Status);
        return host.Text();
    }

    // y on the approval, and the demo played to the end: the screen then.
    private static string Answer(ShowcaseHost host)
    {
        Showcase showcase = host.Showcase;
        showcase.Conversation.SetFocus();
        showcase.Conversation.ApprovalFocused = true;
        host.Type("y");
        showcase.Advance(TimeSpan.FromSeconds(60));
        Assert.Equal(AgentStatus.Ready, showcase.Session.Chat.Status);
        return host.Text();
    }
}
