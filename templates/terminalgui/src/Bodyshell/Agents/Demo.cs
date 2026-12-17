using System.Text.RegularExpressions;

namespace Bodyshell.Agents;

/// <summary>
/// The demo agent: a script of events, each after a wait, played on a clock. No model, no network, no key.
/// <para>
/// The first message plays <see cref="First"/>, every later one <see cref="Second"/>, a shorter exchange that calls
/// the same tool again (once it is always allowed, it runs without asking). An approval holds the script until the
/// person answers; Deny plays the step's <c>Denied</c> steps instead of the rest, and <see cref="Stop"/> drops what is
/// left. The sample exchange (messages, file names, code) is data, in English only: the labels around it are in the
/// catalogues. To plug a real agent in, write an <see cref="IAgentSource"/> (README, "Plugging your agent in").
/// </para>
/// </summary>
public sealed partial class DemoAgent(IClock clock) : IAgentSource
{
    public const string ModelName = "demo-model";

    public const int Limit = 200_000;

    private List<Step> _steps = [];
    private object? _timer;
    private string? _waiting;
    private IReadOnlyList<Step> _denied = [];
    private Action<AgentEvent> _emit = _ => { };

    /// <summary>A step of the script: wait <paramref name="After"/> milliseconds, then send the event, or ask.</summary>
    /// <param name="Denied">For a question: what follows a Deny instead of the rest.</param>
    public sealed record Step(int After, AgentEvent Event, IReadOnlyList<Step>? Denied = null);

    public string Model => ModelName;

    public int ContextLimit => Limit;

    /// <summary>How many messages it was sent.</summary>
    public int Sent { get; private set; }

    /// <summary>The first exchange: think, plan, read, ask before editing, edit, run the tests.</summary>
    public static IReadOnlyList<Step> First { get; } =
    [
        At(300, new TurnStarted(Who.Assistant)),
        At(300, new ReasoningPiece("The field is read in two places, ")),
        At(600, new ReasoningPiece("and one test names it.")),
        At(3400, new ReasoningEnded()),
        .. Pieces("I'll rename the module, then run the tests.", 60),
        At(200, Plan(TaskState.Running, TaskState.Waiting, TaskState.Waiting)),
        At(100, new UsageSet(8_200, Limit)),
        At(300, new ToolStarted("read", "read_file", "src/settings.rs")),
        At(200, new ToolEnded("read", TaskState.Done, new CodeResult(new CodeData("rust", SettingsRs)), 0.2)),
        At(200, Plan(TaskState.Done, TaskState.Running, TaskState.Waiting)),
        At(100, new UsageSet(12_400, Limit)),
        new Step(300, new ApprovalAsked("edit", "edit_file", "src/settings.rs  +1 -1", Risk.Low),
        [
            At(300, new ToolEnded("edit", TaskState.Cancelled, null, 0)),
            At(100, Plan(TaskState.Done, TaskState.Cancelled, TaskState.Cancelled)),
            At(100, new TurnDone()),
        ]),
        At(200, new ToolStarted("edit", "edit_file", "src/settings.rs")),
        At(100, new ToolEnded("edit", TaskState.Done, new DiffResult(Rename), 0.1)),
        At(200, Plan(TaskState.Done, TaskState.Done, TaskState.Running)),
        At(200, new ToolStarted("tests", "run_tests", "cargo test", "cargo test --all")),
        At(3400, new ToolEnded("tests", TaskState.Done, new TextResult(Tests), 3.4)),
        At(200, Plan(TaskState.Done, TaskState.Done, TaskState.Done)),
        At(100, new UsageSet(15_100, Limit)),
        .. Pieces("Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.", 60),
        At(200, new TurnDone()),
    ];

    /// <summary>The second, shorter exchange: show the new type, then call edit_file again.</summary>
    public static IReadOnlyList<Step> Second { get; } =
    [
        At(300, new TurnStarted(Who.Assistant)),
        At(100, new UsageSet(18_200, Limit)),
        .. Pieces("It is an enum with the three choices of the Appearance page:\n", 60),
        .. Pieces("```rust\npub enum Theme {\n    System,\n    Dark,\n    Light,\n}\n```\n", 120),
        new Step(300, new ApprovalAsked("comment", "edit_file", "src/theme.rs  +1 -0", Risk.Low),
        [
            At(300, new ToolEnded("comment", TaskState.Cancelled, null, 0)),
            At(100, new TurnDone()),
        ]),
        At(200, new ToolStarted("comment", "edit_file", "src/theme.rs")),
        At(100, new ToolEnded("comment", TaskState.Done, new DiffResult(Comment), 0.1)),
        .. Pieces("I also gave it a comment that says where it is chosen.", 60),
        At(100, new UsageSet(19_000, Limit)),
        At(200, new TurnDone()),
    ];

    private static string SettingsRs => """
        // The settings kept between launches, in settings.toml of the
        // app's configuration folder. A missing or unreadable file gives
        // the defaults; a value the app does not know gives its default.

        use std::path::PathBuf;

        use serde::{Deserialize, Serialize};

        /// What the Appearance page changes.
        #[derive(Clone, Debug, Deserialize, Serialize)]
        #[serde(default)]
        pub struct Settings {
            pub theme: String,
            pub language: String,
            pub symbols: String,
            pub pane: bool,
        }

        impl Settings {
            pub fn path() -> PathBuf {
                crate::config_dir().join("settings.toml")
            }
        }
        """;

    private static DiffData Rename => new(
        "src/settings.rs",
        [
            new DiffLine(DiffKind.Context, 12, "pub struct Settings {"),
            new DiffLine(DiffKind.Remove, 13, "    pub theme: String,"),
            new DiffLine(DiffKind.Add, 13, "    pub theme: Theme,"),
            new DiffLine(DiffKind.Context, 14, "    pub language: String,"),
        ]);

    private static string Tests => """
        running 12 tests
        test settings::tests::defaults_when_missing ... ok
        test settings::tests::unknown_value_gives_default ... ok
        test settings::tests::written_then_read_back ... ok
        test settings::tests::theme_is_an_enum ... ok
        test theme::tests::palette_has_nine_colours ... ok
        test theme::tests::fallbacks_for_256_colours ... ok
        test theme::tests::fallbacks_for_16_colours ... ok
        test i18n::tests::every_text_has_its_french ... ok
        test i18n::tests::no_orphan_translation ... ok
        test app::tests::fits_in_80_by_24 ... ok
        test app::tests::too_small_below_60_by_20 ... ok
        test app::tests::keys_of_the_pane ... ok

        test result: ok. 12 passed; 0 failed; 0 ignored
        """;

    private static DiffData Comment => new(
        "src/theme.rs",
        [
            new DiffLine(DiffKind.Add, 1, "/// The three choices of the Appearance page."),
            new DiffLine(DiffKind.Context, 2, "pub enum Theme {"),
        ]);

    internal void Interrupt() => Stop(quietly: true);

    internal void Replay(Action<AgentEvent> emit)
    {
        Sent = Math.Max(0, Sent - 1);
        Send(string.Empty, emit);
    }

    public void Send(string text, Action<AgentEvent> emit)
    {
        Stop(quietly: true);
        Sent++;
        _emit = emit;
        _steps = [.. Sent == 1 ? First : Second];
        Next();
    }

    public void Answer(string id, Decision decision)
    {
        if (_waiting != id)
        {
            return;
        }

        _waiting = null;
        if (decision == Decision.Deny)
        {
            _steps = [.. _denied];
        }

        Next();
    }

    public void Stop() => Stop(quietly: false);

    private static Step At(int after, AgentEvent e) => new(after, e);

    private static PlanSet Plan(params TaskState[] states)
    {
        string[] titles = ["Read the module", "Rename it", "Run the tests"];
        return new PlanSet([.. titles.Select((title, i) => new PlanTask(title, i < states.Length ? states[i] : TaskState.Waiting))]);
    }

    // A text sent in pieces (words, spaces and signs), `every` milliseconds apart, as a model streams it.
    private static IEnumerable<Step> Pieces(string text, int every) =>
        PieceOfText().Matches(text).Select(match => At(every, new TextPiece(match.Value)));

    [GeneratedRegex(@"\s+|\w+|[^\w\s]+")]
    private static partial Regex PieceOfText();

    private void Next()
    {
        if (_waiting is not null || _steps.Count == 0)
        {
            return;
        }

        _timer = clock.Later(TimeSpan.FromMilliseconds(_steps[0].After), Play);
    }

    private void Play()
    {
        _timer = null;
        if (_steps.Count == 0)
        {
            return;
        }

        Step step = _steps[0];
        _steps.RemoveAt(0);
        if (step.Event is ApprovalAsked asked)
        {
            // Waits for the answer, which may come at once, while the event is applied (a tool always allowed).
            _waiting = asked.Id;
            _denied = step.Denied ?? [];
            _emit(asked);
            return;
        }

        _emit(step.Event);
        Next();
    }

    private void Stop(bool quietly)
    {
        if (_timer is not null)
        {
            clock.Cancel(_timer);
            _timer = null;
        }

        bool running = _steps.Count > 0 || _waiting is not null;
        _steps = [];
        _waiting = null;
        if (running && !quietly)
        {
            _emit(new TurnStopped());
        }
    }
}
