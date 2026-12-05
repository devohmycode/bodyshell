// The tests' entry point: doctest's own, with one more rule. CTest runs each suite on its own
// (`--test-suite=shell`, see CMakeLists.txt); a suite that holds no test, or a name that matches none, fails
// instead of passing in silence.

#define DOCTEST_CONFIG_IMPLEMENT
#include <doctest/doctest.h>

#include <iostream>

namespace {

/// Counts the tests of a run.
struct Counter : doctest::IReporter {
  static inline unsigned ran = 0;

  explicit Counter(const doctest::ContextOptions& /*options*/) {}

  void test_run_end(const doctest::TestRunStats& stats) override { ran = stats.numTestCasesPassingFilters; }

  void report_query(const doctest::QueryData& /*query*/) override {}
  void test_run_start() override {}
  void test_case_start(const doctest::TestCaseData& /*test*/) override {}
  void test_case_reenter(const doctest::TestCaseData& /*test*/) override {}
  void test_case_end(const doctest::CurrentTestCaseStats& /*stats*/) override {}
  void test_case_exception(const doctest::TestCaseException& /*exception*/) override {}
  void subcase_start(const doctest::SubcaseSignature& /*subcase*/) override {}
  void subcase_end() override {}
  void log_assert(const doctest::AssertData& /*assert*/) override {}
  void log_message(const doctest::MessageData& /*message*/) override {}
  void test_case_skipped(const doctest::TestCaseData& /*test*/) override {}
};

}  // namespace

REGISTER_LISTENER("counter", 1, Counter);

int main(int argc, char** argv) {
  doctest::Context context(argc, argv);
  const int result = context.run();
  if (context.shouldExit()) {
    return result;  // a question was asked (--help, --list-test-cases): no test was meant to run
  }
  if (result == 0 && Counter::ran == 0) {
    std::cerr << "No test ran: the suite named holds no test, or no suite has that name.\n";
    return 1;
  }
  return result;
}
