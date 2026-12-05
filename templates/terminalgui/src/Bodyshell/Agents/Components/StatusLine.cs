using Bodyshell.Localization;
using Bodyshell.Theming;
using Attribute = Terminal.Gui.Drawing.Attribute;

namespace Bodyshell.Agents;

/// <summary>
/// Status line: the model's name, the context used over its limit with a percentage, and what the agent is doing. The
/// meter turns to the warning colour from 80 % and to the danger colour from 95 %.
/// </summary>
public sealed class StatusLine : LinesView
{
    private string _model;
    private int _used;
    private int _limit;
    private AgentStatus _status;

    public StatusLine(Theme theme, string model, int used = 0, int limit = 0, AgentStatus status = AgentStatus.Ready)
        : base(theme)
    {
        _model = model;
        _used = used;
        _limit = limit;
        _status = status;
    }

    /// <summary>Shows the model, the context and the agent's state.</summary>
    public void Show(string model, int used, int limit, AgentStatus status)
    {
        if (model == _model && used == _used && limit == _limit && status == _status)
        {
            return;
        }

        (_model, _used, _limit, _status) = (model, used, limit, status);
        Changed();
    }

    /// <summary>How full the context is, in percent, rounded.</summary>
    public static int Percent(int used, int limit) => limit > 0 ? (int)Math.Round(used * 100.0 / limit, MidpointRounding.AwayFromZero) : 0;

    /// <summary>The state's words: <c>ready</c>, <c>thinking…</c>, <c>waiting for approval</c>…</summary>
    public static string Words(AgentStatus status, string ellipsis) => status switch
    {
        AgentStatus.Thinking => I18n.T("agent.state.thinking", ("ellipsis", ellipsis)),
        AgentStatus.Writing => I18n.T("agent.state.writing", ("ellipsis", ellipsis)),
        AgentStatus.Tool => I18n.T("agent.state.tool", ("ellipsis", ellipsis)),
        AgentStatus.Approval => I18n.T("agent.state.approval"),
        AgentStatus.Stopped => I18n.T("agent.state.stopped"),
        AgentStatus.Error => I18n.T("agent.state.error"),
        _ => I18n.T("agent.state.ready"),
    };

    protected override IReadOnlyList<StyledLine> Render(int width)
    {
        Theme.Ground ground = Theme.Page;
        string ellipsis = Theme.Symbols.Ellipsis;
        string dot = $" {Theme.Symbols.Dot} ";
        int percent = Percent(_used, _limit);
        Attribute meter = percent >= 95 ? ground.Danger : percent >= 80 ? ground.Warning : ground.Muted;
        string context = I18n.T("agent.context", ("used", AgentText.Tokens(_used)), ("limit", AgentText.Tokens(_limit)), ("percent", percent));
        List<Span> spans = [new Span(_model, ground.Muted)];
        if (_limit > 0)
        {
            spans.Add(new Span(dot, ground.Muted));
            spans.Add(new Span(context, meter));
        }

        spans.Add(new Span(dot, ground.Muted));
        spans.Add(new Span(Words(_status, ellipsis), _status == AgentStatus.Error ? ground.Danger : ground.Muted));
        return [new StyledLine(AgentText.Cut(spans, width, ellipsis))];
    }
}
