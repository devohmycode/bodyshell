namespace Bodyshell.Agents;

/// <summary>
/// Where the Agent page's events come from: the demo (<c>DemoAgent</c>) until an app plugs in its own model or
/// agent. The template holds no network code and no key.
/// </summary>
public interface IAgentSource
{
    /// <summary>The model's name, for the status line.</summary>
    string Model { get; }

    /// <summary>How many tokens its context holds, for the context meter.</summary>
    int ContextLimit { get; }

    /// <summary>
    /// Starts answering <paramref name="text"/> and reports what happens through <paramref name="emit"/>, one event at a
    /// time, on the app's thread (from another thread, go through <c>App.Invoke</c>), until it sends
    /// <see cref="TurnDone"/>, <see cref="TurnStopped"/> or <see cref="TurnFailed"/>.
    /// </summary>
    void Send(string text, Action<AgentEvent> emit);

    /// <summary>The person's answer to the approval of the tool call <paramref name="id"/>.</summary>
    void Answer(string id, Decision decision);

    /// <summary>Stops the answer in progress. The page ends the turn at once and drops what comes afterwards.</summary>
    void Stop();
}

/// <summary>
/// The conversation and what changes it: the person's messages and answers, and the agent's events. It outlives the
/// page's views, which the shell makes anew when the theme, the language or the symbols change; the page draws it again
/// on <see cref="Changed"/>.
/// </summary>
public sealed class AgentSession
{
    /// <summary>How often the time of a reasoning in progress is counted again.</summary>
    public static readonly TimeSpan Tick = TimeSpan.FromSeconds(1);

    private readonly List<string> _history = [];
    private object? _tick;
    private int _run;

    public AgentSession(IAgentSource source, IClock clock)
    {
        Source = source;
        Clock = clock;
        Chat = new Chat { Limit = source.ContextLimit };
    }

    public IAgentSource Source { get; }

    public IClock Clock { get; }

    /// <summary>The conversation, as the page draws it.</summary>
    public Chat Chat { get; private set; }

    /// <summary>The messages sent, the latest last (↑ in an empty composer brings it back).</summary>
    public IReadOnlyList<string> History => _history;

    /// <summary>What the composer holds, kept while the page's views are made anew.</summary>
    public string Draft { get; set; } = string.Empty;

    /// <summary>Something changed: the page draws the conversation again.</summary>
    public event Action? Changed;

    /// <summary>Sends a message; false when the agent is still answering or the message is empty.</summary>
    public bool Send(string text)
    {
        string message = text.Trim();
        if (Chat.Busy || message.Length == 0)
        {
            return false;
        }

        _history.Add(message);
        Draft = string.Empty;
        int run = ++_run;
        Apply(new TurnStarted(Who.User, message));
        Source.Send(message, e =>
        {
            // An answer stopped, or one before it: what it still sends is dropped.
            if (run == _run)
            {
                Emit(e);
            }
        });
        return true;
    }

    /// <summary>Applies an event of the agent and draws the result.</summary>
    public void Emit(AgentEvent e)
    {
        Apply(e);
        if (e is ApprovalAsked asked && Chat.Asking()?.Id != asked.Id)
        {
            // The tool is always allowed: the agent goes on without asking.
            Source.Answer(asked.Id, Decision.Always);
        }
    }

    /// <summary>The person's answer to the approval the agent waits for.</summary>
    public void Answer(string id, Decision decision)
    {
        if (Chat.Asking()?.Id != id)
        {
            return;
        }

        Apply(new ApprovalAnswered(id, decision));
        Source.Answer(id, decision);
    }

    /// <summary>Stops the answer in progress: the turn ends at once, and what the agent sends afterwards is dropped.</summary>
    public void Stop()
    {
        if (!Chat.Busy)
        {
            return;
        }

        Source.Stop();
        if (Chat.Busy)
        {
            Apply(new TurnStopped());
        }

        _run++;
    }

    /// <summary>Folds or unfolds a reasoning or a tool call.</summary>
    public void Toggle((int Turn, int Block) position)
    {
        Chat = Chat.Toggled(position);
        Changed?.Invoke();
    }

    internal void FailDemo(string message)
    {
        if (Source is DemoAgent demo && Chat.Busy)
        {
            _run++;
            demo.Interrupt();
            Apply(new TurnFailed(message));
        }
    }

    internal void ResumeDemo()
    {
        if (Source is not DemoAgent demo || Chat.Status is not (AgentStatus.Error or AgentStatus.Stopped))
        {
            return;
        }

        int run = ++_run;
        Chat = Chat with { Status = AgentStatus.Thinking };
        Changed?.Invoke();
        demo.Replay(e =>
        {
            if (_run == run)
            {
                Emit(e);
            }
        });
    }

    private void Apply(AgentEvent e)
    {
        Chat = Events.Apply(Chat, e, Clock.Now);
        CountSeconds();
        Changed?.Invoke();
    }

    // While the model thinks, the time it has thought for moves every second.
    private void CountSeconds()
    {
        bool thinking = Chat.Turns.Count > 0 && Chat.Turns[^1].Blocks.Any(block => block is ReasoningBlock { Running: true });
        if (thinking && _tick is null)
        {
            _tick = Clock.Later(Tick, () =>
            {
                _tick = null;
                CountSeconds();
                Changed?.Invoke();
            });
        }
    }
}
