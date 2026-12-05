using System.Diagnostics;
using Terminal.Gui.App;

namespace Bodyshell.Agents;

/// <summary>
/// The clock the demo plays on and the page counts thinking time with: the app's timers in the app
/// (<see cref="AppClock"/>), a clock the tests move by hand (<see cref="ManualClock"/>).
/// </summary>
public interface IClock
{
    /// <summary>The time, from any origin.</summary>
    TimeSpan Now { get; }

    /// <summary>Runs <paramref name="run"/> once, <paramref name="delay"/> from now; returns what <see cref="Cancel"/> takes.</summary>
    object Later(TimeSpan delay, Action run);

    void Cancel(object handle);
}

/// <summary>Real time, and the app's timers: what they run, they run on the app's thread.</summary>
public sealed class AppClock(Func<IApplication?> app) : IClock
{
    private readonly Stopwatch _watch = Stopwatch.StartNew();

    public TimeSpan Now => _watch.Elapsed;

    public object Later(TimeSpan delay, Action run)
    {
        object? handle = app()?.AddTimeout(delay, () =>
        {
            run();
            return false;
        });
        return handle ?? new object();
    }

    public void Cancel(object handle) => app()?.RemoveTimeout(handle);
}

/// <summary>A clock that moves only when told to: <see cref="Advance"/> runs, in their order, the calls that fall due.</summary>
public sealed class ManualClock : IClock
{
    private readonly List<(TimeSpan At, long Order, object Handle, Action Run)> _queue = [];
    private long _count;

    public TimeSpan Now { get; private set; }

    /// <summary>How many calls are still to come.</summary>
    public int Waiting => _queue.Count;

    public object Later(TimeSpan delay, Action run)
    {
        object handle = new();
        _queue.Add((Now + (delay < TimeSpan.Zero ? TimeSpan.Zero : delay), ++_count, handle, run));
        return handle;
    }

    public void Cancel(object handle) => _queue.RemoveAll(entry => ReferenceEquals(entry.Handle, handle));

    /// <summary>Moves time forward, running each call that falls due on the way, those they ask for included.</summary>
    public void Advance(TimeSpan span)
    {
        TimeSpan end = Now + span;
        while (true)
        {
            int next = -1;
            for (int i = 0; i < _queue.Count; i++)
            {
                if (_queue[i].At <= end && (next < 0 || _queue[i].At < _queue[next].At || (_queue[i].At == _queue[next].At && _queue[i].Order < _queue[next].Order)))
                {
                    next = i;
                }
            }

            if (next < 0)
            {
                break;
            }

            (TimeSpan at, _, _, Action run) = _queue[next];
            _queue.RemoveAt(next);
            Now = at > Now ? at : Now;
            run();
        }

        Now = end;
    }
}
