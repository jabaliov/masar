Masar is a Mac flowchart app for people learning to program, written in Blood 0.0.28 (the package is in `app/`).

- Run `blood guide` for syntax, `blood guide std` for the standard library, and `blood guide list` for all topics.
- After edits, run `blood check` and `blood test` inside `app/`. `app/mac/build.sh` builds `build.noindex/Masar.app`.
- The browser version in `web/` shows what `app/web.blood` answers. `node scripts/web-dev.mjs` serves it at localhost:8137 from the Mac build; CI builds the real `masar.wasm`.
- The Mac window and the page share their rows (`forms.blood`, `side.blood`). Change both at once.
- See CONTRIBUTING.md for what each file does.
- Every text in the app has Arabic and English: `a.say("عربي", "English")`.
- Follow Apple's Human Interface Guidelines, and look at the window in both languages and both appearances after changing it.
- Generated code must give the same result as running the chart. Try it with the real compiler of each language you touch.
