# Contributing

Bug reports, ideas and pull requests are welcome, in English or Arabic.

If a chart doesn't run the way you expect, attach its `.fprg` file and say what you expected to see. Please check that it holds nothing private first.

## Set up

You need a Mac with Apple silicon, macOS 15 or later, Xcode's command line tools, and [Blood](https://github.com/anomalyco/blood) 0.0.28.

```bash
cd app
blood check      # types and rules
blood test       # all tests
mac/build.sh     # builds build.noindex/Masar.app
```

## What each file does

Everything here is in `app/`.

| File | Contents |
|---|---|
| `model.blood` | Charts, shapes and functions |
| `expr.blood`, `compile.blood`, `vm.blood` | Reading expressions, checking a chart, and running it |
| `explain.blood` | The sentence that explains each step |
| `codegen.blood` | Code in every language |
| `lessons.blood`, `samples.blood` | Exercises and examples |
| `fprg.blood` | Opening and saving `.fprg` files |
| `layout.blood`, `picture.blood` | Placing the shapes, and exporting PNG and PDF |
| `app.blood`, `view.blood`, `ring.blood`, `sheets.blood`, `walk.blood`, `about.blood`, `look.blood`, `main.blood` | The window |
| `pack.blood`, `notation.blood`, `json.blood` | The `.masar` format: question sets, charts and results |
| `marker.blood`, `craft.blood` | Marking answers, changing numbers, planting bugs, and checking that a question works |
| `sitting.blood` | Practice, exams and results |
| `forms.blood`, `side.blood`, `draft.blood` | Panels and sheets shared by the Mac window and the browser, and the teacher's editor |
| `prompt.blood`, `server.blood` | Working with AI: the requests to copy, and the MCP server |
| `teacher.blood`, `lock.blood`, `../web/teacher.*` | The teacher's page, and the code that locks records |
| `film.blood` | Recording how a chart was built, and playing it back |
| `web.blood`, `../web/` | The browser version |
| `tool.blood` | The Terminal commands |
| `mac/` | Icon, app information, build script, and a small bridge to macOS |
| `*_tests.blood` | Tests |

## Before a pull request

- `blood check`, `blood test` and `./scripts/check-privacy.sh` pass.
- Every text has English and Arabic.
- Generated code gives the same result as running the chart.
- New screens follow Apple's Human Interface Guidelines, in both languages and in light and dark.
- Don't add charts from other sites unless their license allows it.

An exercise is a good first contribution: they are all in `app/lessons.blood`, each with its text, three hints and tests.
