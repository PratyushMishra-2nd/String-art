# String art: council brief

## Goal
A browser app: drop in a photo and get a portrait made from one continuous thread wound around nails, plus the instructions to
make it for real. The heavy maths is written in Blood (github.com/anomalyco/blood) and compiled to WebAssembly. It should be good
enough that people share it and actually build the thing. Generators already exist, so "it works" is not enough.

The council decides what version 1 is. Nothing is decided yet: nail count, algorithm, frame shape, colour and features are all open.

## Who reads your report
The lead, then critics who will try to break it, then the owner. The owner likes bold ideas and plain words.

## What is here
- Windows 11, Intel i7-14650HX. Bun 1.3 and Node 22 on Windows. This project: `C:\Users\Pratyush Mishra\string-art`.
- Blood 0.0.28 and clang 21 in WSL. The default WSL distro is Docker's, so name Ubuntu. From Git Bash:
  `MSYS_NO_PATHCONV=1 wsl.exe -d Ubuntu -e bash -lc '. ~/blood-env.sh; blood --version'`
- WSL has about 7 GB of memory, shared by all of you.
- A working example of Blood in a browser page, by the owner: `C:\Users\Pratyush Mishra\kill-the-clock`. See `blood/storm.blood`,
  `blood/build.sh`, `src/storm.ts` (loader and TypeScript copy), `bench/` and `tools/bench.ts`. Read it, don't change it.
- Its lesson: there Blood beat TypeScript by 1.9 to 6.8 times in Node, but in Bun, TypeScript was about level and won two of five
  jobs. Measure in both engines.

## How to work
- You have every tool: web, shell, WSL, files, code, packages, a headless browser, and agents of your own if they truly help.
  No idea is too wild, and there is no limit on what you may propose. Prototype whatever you want to prove.
- Keep prototypes in your own folder so you don't overwrite each other: `string-art/council/lab/<your name>/` on Windows and
  `~/string-art/<your name>/` in WSL.
- The job is research and prototypes for this project. Publishing, posting, sending messages and pushing are not part of it.
- Mark each claim as measured (give the command), sourced (give the link) or a guess.

## Added by the owner after round 1 started
This is built for fun, not for money. Build everything that makes sense and only the best version: a good experience matters more
than a small first release.
The owner has said yes to a hidden (headless) browser tonight, for testing this app and for looking at rival string art sites.
The look and feel must be top notch: treat the interface and the experience as seriously as the maths.
