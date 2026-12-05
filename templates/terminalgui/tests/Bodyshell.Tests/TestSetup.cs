using Xunit.Sdk;
using Xunit.v3;

// The tests run one after the other: the language of the interface and Terminal.Gui's glyphs (Unicode or ASCII) are
// one value for the whole process, so two tests at once would draw with each other's.
[assembly: Parallelization(Mode = ParallelMode.None)]
