# Development

## Tools

| Tool | Used for |
|---|---|
| Visual Studio Build Tools 2026 (C++ workload and Clang tools) | C++ compiler (MSVC), lint and format |
| CMake | Describes and runs the C++ build |
| Node.js 22 | Builds the page |
| Git and GitHub CLI | Versions and pull requests |
| VS Code | Editor |

## Build and run

Exit the app before building it. Run commands from the project folder in PowerShell.

| Goal | Command |
|---|---|
| Set up a new copy (once) | `git config core.hooksPath .githooks` |
| Build the app into `build\app` | `powershell -ExecutionPolicy Bypass -File scripts\build.ps1` |
| Run every check | `powershell -ExecutionPolicy Bypass -File scripts\check.ps1` |
| Run one part (`style`, `cpp` or `ui`) | Add its name to the command above |
| Work on the page with instant changes, while the app runs | `npm --prefix ui run dev` |
| Fix page formatting | `npm --prefix ui run format` |

CMake downloads the C++ libraries, at the exact versions listed in `cmake/dependencies.cmake`.

## Checks

They run before each commit (`.githooks`) and again on GitHub for each pull request (`.github/workflows`). If one fails, the commit or merge is blocked.

One difference: the deep, slow part of clang-tidy (`clang-analyzer`) skips test files on your PC and covers them on GitHub.

| Check | C++ | Page |
|---|---|---|
| Types and warnings | Strict warnings, treated as errors | TypeScript strict mode |
| Lint | clang-tidy | ESLint |
| Format | clang-format | Prettier |
| Comments | Own check in `scripts/check.ps1` | Same |
| Tests | GoogleTest | Vitest |
| Memory bugs | AddressSanitizer | Not needed |

## Commits

- Title only: `type(scope): message`, such as `feat(db): save window entries`.
- Types: `feat`, `fix`, `refactor`, `test`, `docs`, `build`, `ci`, `chore`.
- Scope: the part that changes, such as `core`, `db`, `server`, `tracker`, `ui` or `repo`.
- One meaningful change per commit. Push it once the checks pass.

## Branches

1. Create one branch per feature or fix, named like `feat/timeline-zoom`.
2. Open one pull request for it.
3. Merge only when every check passes. Keep the individual commits.
