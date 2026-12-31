Masar is a Mac flowchart app for people learning to program, written in Blood 0.0.28 (the package is in `app/`).

- Run `blood guide` for syntax, `blood guide std` for the standard library, and `blood guide list` for all topics.
- After edits, run `blood check` and `blood test` inside `app/`. `app/mac/build.sh` builds `build.noindex/Masar.app`.
- See CONTRIBUTING.md for what each file does.
- Every text in the app has Arabic and English: `a.say("عربي", "English")`.
- Follow Apple's Human Interface Guidelines, and look at the window in both languages and both appearances after changing it.
- Generated code must give the same result as running the chart. Try it with the real compiler of each language you touch.
