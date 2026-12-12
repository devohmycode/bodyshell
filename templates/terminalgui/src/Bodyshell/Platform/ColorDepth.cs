namespace Bodyshell.Platform;

/// <summary>How many colours the terminal shows.</summary>
public enum ColorDepth
{
    /// <summary>24-bit colours: <c>COLORTERM</c> is <c>truecolor</c> or <c>24bit</c>, or <c>WT_SESSION</c> is set.</summary>
    TrueColor,

    /// <summary>The 256 colours of xterm: <c>TERM</c> holds <c>256</c>.</summary>
    Ansi256,

    /// <summary>The 16 colours of the terminal, which keeps its own background and text.</summary>
    Ansi16,

    /// <summary><c>NO_COLOR</c> is set: no colour at all.</summary>
    NoColor,
}
