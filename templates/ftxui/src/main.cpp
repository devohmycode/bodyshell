// Bodyshell: a terminal app on FTXUI. This file takes the terminal, runs the event loop and gives the terminal
// back. The shell is in shell.cpp, the pages in pages/, the components in components/.

#include <iostream>
#include <memory>

#include <ftxui/component/app.hpp>

#include "env.hpp"
#include "settings.hpp"
#include "shell.hpp"
#include "terminal.hpp"

int main() {
  const app::terminal::Env env = app::terminal::detect();
  const auto path = app::settings::file(app::process_env);
  const app::settings::Settings settings = path ? app::settings::load(*path) : app::settings::Settings{};

  // Leaving gives the terminal back as it was, also after an error nothing caught.
  const app::terminal::ConsoleCodePages code_pages;
  app::terminal::install_crash_handler();
  return app::terminal::run_guarded(
      [&] {
        // FTXUI takes the terminal: the alternate screen, keys one by one, mouse reports. It gives it back when
        // the loop ends, on q, on Ctrl+C and on the signals that stop a program.
        ftxui::App screen = ftxui::App::Fullscreen();
        // Ctrl+C is one of the shell's keys: it quits like q, and FTXUI does not also end the process.
        screen.ForceHandleCtrlC(false);
        const auto shell = std::make_shared<app::Shell>(settings, path, env);
        shell->on_quit = screen.ExitLoopClosure();
        screen.Loop(shell);
      },
      app::terminal::give_back, std::cerr);
}
