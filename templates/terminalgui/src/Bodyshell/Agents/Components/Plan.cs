using Bodyshell.Localization;
using Bodyshell.Theming;

namespace Bodyshell.Agents;

/// <summary>Plan: the agent's task list with a count of what is done (<c>Plan 1/3</c>), each task with the mark of its state.</summary>
public sealed class Plan : LinesView
{
    private IReadOnlyList<PlanTask> _tasks;

    public Plan(Theme theme, IReadOnlyList<PlanTask> tasks)
        : base(theme)
    {
        _tasks = tasks;
    }

    /// <summary>Shows another list.</summary>
    public void Show(IReadOnlyList<PlanTask> tasks)
    {
        if (ReferenceEquals(tasks, _tasks))
        {
            return;
        }

        _tasks = tasks;
        Changed();
    }

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Theme.Ground ground = Theme.Page;
        string ellipsis = Theme.Symbols.Ellipsis;
        int done = _tasks.Count(task => task.State == TaskState.Done);
        List<StyledLine> lines = [new StyledLine(new Span(Wrapped.Fit(I18n.T("agent.plan", ("done", done), ("total", _tasks.Count)), width, ellipsis), ground.Text))];
        foreach (PlanTask task in _tasks)
        {
            string mark = Marks.Of(task.State);
            lines.Add(new StyledLine(
                new Span("  ", ground.Text),
                new Span(mark, AgentMarks.Tone(ground, task.State)),
                new Span(" ", ground.Text),
                new Span(Wrapped.Fit(task.Title, width - 3 - mark.Length, ellipsis), task.State == TaskState.Cancelled ? ground.Muted : ground.Text)));
        }

        return lines;
    }
}
