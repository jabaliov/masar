<div align="center">

<img src="docs/images/icon.png" width="128" alt="Masar icon">

# Masar

### Flowcharts that run.

Draw your program as shapes. Run it and watch every step.<br>
Then read the same program in seven real languages.

[![Build](https://github.com/jabaliov/masar/actions/workflows/ci.yml/badge.svg)](https://github.com/jabaliov/masar/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/jabaliov/masar)](https://github.com/jabaliov/masar/releases/latest)
![macOS 15 or later](https://img.shields.io/badge/macOS-15%20or%20later-black?logo=apple)
[![Written in Blood](https://img.shields.io/badge/written%20in-Blood-b3122a)](https://github.com/anomalyco/blood)
[![MIT license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[**Try it in your browser**](https://jabaliov.github.io/masar/) · [**Download for Mac**](https://github.com/jabaliov/masar/releases/latest/download/Masar.zip) · [Install](#install) · [First chart](#your-first-chart) · [Features](#features) · [Credits](#credits)

<img src="docs/images/hero.png" width="860" alt="Draw it, run it, read the code. The Masar window shows a flowchart that asks for a grade, with the shape that is running highlighted next to its line of Python">

</div>

Masar (Arabic for *path*) is for anyone learning to program, and anyone teaching it. You think about the logic first, and the semicolons later. It's free and needs no account. Use it [in your browser](https://jabaliov.github.io/masar/) on any computer, tablet or phone, or install the Mac app, which also works offline.

## Watch it run

<img src="docs/images/run.gif" width="860" alt="A countdown chart running step by step. Each shape lights up together with its line of Python, and a sentence below explains what happened. It ends with 3, 2, 1, Liftoff! on the console">

## Install

The Mac app needs **Apple silicon** (M1 or later) and **macOS 15 or later**. On Windows, Linux, an Intel Mac or a phone, [open Masar in your browser](https://jabaliov.github.io/masar/). There is nothing to install.

### Quick way

Paste this into Terminal. It downloads the latest release, checks it, puts it in Applications and opens it.

```bash
curl -fsSL https://raw.githubusercontent.com/jabaliov/masar/main/scripts/install.sh | bash
```

You can [read the script](scripts/install.sh) first. It's short.

### By hand

1. [Download Masar.zip](https://github.com/jabaliov/masar/releases/latest/download/Masar.zip) and open it.
2. Move **Masar** to your **Applications** folder and open it.
3. macOS says it can't check the app, because it isn't notarized by Apple. Click **Done**.
4. Open **System Settings > Privacy & Security**, scroll down, and click **Open Anyway**. You only do this once.

**To update**, click **About** in Masar, then **Download Update**. Masar checks the download, and installs it when you relaunch. On 0.3.0, which has no update button, quit Masar and install again the same way. **To remove it**, drag Masar from Applications to the Trash. Your charts are ordinary files and stay where you saved them.

## Your first chart

1. Open Masar and click the **+** on the arrow between Start and End.
2. A ring of shapes opens. Choose **Output**, then type `"Hello!"` with the quotation marks.
3. Click **Run**. Your message appears in the Console.
4. Click **Code** to see the same program in Python, or any other language in the list.

Next, open **Examples** to see finished charts, or **Exercises** to solve your first problem.

You can do all of it without the mouse:

| To do this | Press |
|---|---|
| Move around the chart, in and out of branches | <kbd>←</kbd> <kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> |
| Edit the shape, or open the ring at a **+** | <kbd>return</kbd> |
| Add a shape after this one | <kbd>⌘</kbd> <kbd>return</kbd> |
| Pick a shape in the ring | <kbd>1</kbd> to <kbd>9</kbd>, or the arrows |
| Delete | <kbd>delete</kbd> |
| Select several, move them | <kbd>⇧</kbd> <kbd>↓</kbd> and <kbd>⌥</kbd> <kbd>↓</kbd> |
| Run or pause | <kbd>⌘</kbd> <kbd>R</kbd> |
| One step forward, one step back | <kbd>⌘</kbd> <kbd>'</kbd> and <kbd>⌘</kbd> <kbd>;</kbd> |
| Stop | <kbd>⌘</kbd> <kbd>.</kbd> |
| Copy, cut, paste, duplicate shapes | <kbd>⌘</kbd> <kbd>C</kbd>, <kbd>X</kbd>, <kbd>V</kbd>, <kbd>D</kbd> |
| Undo, redo | <kbd>⌘</kbd> <kbd>Z</kbd> and <kbd>⇧</kbd> <kbd>⌘</kbd> <kbd>Z</kbd> |
| Export a picture or PDF | <kbd>⌘</kbd> <kbd>E</kbd> |
| Zoom | <kbd>⌘</kbd> <kbd>=</kbd>, <kbd>⌘</kbd> <kbd>-</kbd>, <kbd>⌘</kbd> <kbd>0</kbd> |
| See every shortcut | <kbd>⌘</kbd> <kbd>/</kbd> |

## Features

### Every shape, one press away

<img src="docs/images/ring.png" width="860" alt="A ring of eleven shapes open around a plus sign on the chart, with If highlighted and explained in the middle">

Press any **+** and choose from the ring. The middle tells you what each shape is for.

### Your shapes become code

<img src="docs/images/shapes.png" width="860" alt="Four flowchart shapes, each with an arrow to its line of Python">

Click a shape and its line lights up. Click a line and its shape lights up.

### It tells you why

<img src="docs/images/why.png" width="860" alt="A condition with the Yes path taken, and the explanation: grade >= 60 is true because grade = 75, so we took the Yes path">

Step forward, or step **back** to see what you missed. The Trace tab lists how every variable changed, like the table you'd draw on paper.

### Exercises that mark themselves

<img src="docs/images/exercises.png" width="860" alt="A factorial exercise that fails with the message: with 4 typed in, expected 24 but it showed 0. After the fix it passes every test">

From the area of a rectangle to prime numbers. The hints get clearer one at a time, so you can still find the answer yourself.

### Exams, and questions of your own

<img src="docs/images/exam.png" width="860" alt="Question 4 of 6 in a timed exam. The chart has a bug to find: it checks whether a height is over 120, but 120 itself should pass">

- **Five kinds of questions:** build a chart, fix a broken one, complete it, put it in order, or predict what it shows
- **Practice** has hints and no clock. **Exams** can have a time limit, move to the next question by themselves, and show the result at the end
- **Write your own** in Masar: open **Exercises**, then **New Set**. Masar runs your answer against your tests before it accepts a question
- **Fewer shared answers:** numbers, the order of questions and the planted bug can change from student to student
- **See how they got there:** give the exam a teacher's code, then open the results on the [teacher's page](https://jabaliov.github.io/masar/teacher.html) and watch each chart being built, like a video. It suggests what to ask a student about. It never proves cheating
- **No server:** send a set to your students as a `.masar` file, and they send their result back the same way

### Works with your AI app

Ask any AI for questions about a topic, at a student's level. In **Exercises**, choose **Make with AI**, copy the request, and paste the answer back. Masar solves every question itself first, and refuses a set with a mistake in it.

When a student is stuck, **I'm Stuck** copies the question, their chart and what goes wrong, and asks the AI to guide them without giving the answer. It's closed during exams.

An app that supports [MCP](https://modelcontextprotocol.io) can do this by itself on your Mac. In Claude Code:

```bash
claude mcp add masar -- /Applications/Masar.app/Contents/MacOS/Masar --mcp
```

In other apps, add this to their MCP settings:

```json
{ "mcpServers": { "masar": { "command": "/Applications/Masar.app/Contents/MacOS/Masar", "args": ["--mcp"] } } }
```

The AI app can then read your progress and question sets, add sets, run charts, and save charts as new files. It can't open exams someone else made, or replace your chart files.

### One chart, seven languages

<img src="docs/images/langs.png" width="860" alt="One loop shown in Python, JavaScript, Java, C#, C++, Swift and Blood">

Python, JavaScript, Java, C#, C++, Swift and Blood, plus pseudocode. Copy the code and run it anywhere.

### English and Arabic

<img src="docs/images/bilingual.png" width="860" alt="Masar in English with the light appearance, and in Arabic with the dark appearance and a right-to-left layout">

The whole app, including the exercises and explanations, works in both languages. Switch any time from the toolbar.

### And more

- Functions with parameters, arrays, conditions, and three kinds of loops
- Drag shapes to move them, or select several at once
- Right-click a shape to copy, move or delete it
- Export charts as PNG or PDF, copy them as a picture, or print them
- Unsaved work comes back if Masar closes unexpectedly
- Opens and saves Flowgorithm's `.fprg` files

## Use it in Terminal

The app also works without its window:

```bash
alias masar=/Applications/Masar.app/Contents/MacOS/Masar

echo 5 | masar --run samples/factorial.fprg
masar --code python samples/grades.fprg
masar --export samples/sort.fprg sort.pdf
```

## Good to know

- **It's an early version.** If something looks wrong, [tell me](https://github.com/jabaliov/masar/issues).
- **Privacy:** Masar has no accounts, ads or tracking. Your charts, answers and progress stay on your device, in the browser too. An AI app sees them only if you connect it or paste them there. With each exercise and exam, Masar keeps a record of how the answers were reached, for the teacher. In an exam with a teacher's code, that record also keeps each change to the chart. It's encrypted and opens only with the code. It leaves your device only when you send your result. The teacher's page reads files on the teacher's own device and uploads nothing. The only time the Mac app connects to the internet is to ask GitHub for the latest version number when it opens, and to download an update when you click for one. You can turn the automatic check off in **About**.
- **Exams run on the student's own device.** That suits classes and homework. It isn't protected enough for an exam that decides something important.
- **Flowgorithm files:** all ten example charts published on flowgorithm.org open and run in Masar. I haven't yet tested opening Masar's files in Flowgorithm itself, so reports are welcome.

## Build it yourself

You need Xcode's command line tools and [Blood](https://github.com/anomalyco/blood) 0.0.28, on a Mac with Apple silicon.

```bash
git clone https://github.com/jabaliov/masar.git
cd masar/app
blood test
mac/build.sh
open ../build.noindex/Masar.app
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for how the code is organized. Using an AI assistant? Point it at [AGENTS.md](AGENTS.md).

## Credits

**[Flowgorithm](http://www.flowgorithm.org/)**, by Devin Cook, is the project that inspired Masar. It has helped students learn programming with flowcharts that run for years, it's free, and its file format is the one Masar uses. If you're on Windows, use Flowgorithm. It also has features Masar doesn't, such as turtle graphics and more than 18 programming languages.

**[Blood](https://github.com/anomalyco/blood)** is the language Masar is written in: the engine, the code generators and the window itself. It's young and still changing quickly, and a real desktop app is a good way to see what it can do. Only a small bridge to macOS is in Objective-C.

Masar is an independent project. It isn't made or endorsed by the makers of Flowgorithm or Blood, and contains no Flowgorithm code. Licenses for the included code are in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Made by

**Mohammed Jabali** ([@jabaliov](https://github.com/jabaliov)) makes small, useful tools and some interesting games.

- [Contacty](https://github.com/jabaliov/contacty): finds and fixes problems in your Mac contacts
- [Call Cleaner](https://github.com/jabaliov/call-cleaner): clears the calls you're done with from your Mac and iPhone call list
- [Hazzer Al Kalima](https://github.com/jabaliov/hazzer-al-kalima): an accessible Arabic word puzzle

If Masar helps you or your students, a star helps other people find it.

## License

[MIT](LICENSE). Use it, change it, share it, or sell it.
