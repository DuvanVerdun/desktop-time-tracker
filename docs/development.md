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

Exit the app before building it. Building replaces it and removes old copies of the program. Run commands from the project folder in PowerShell.

| Goal | Command |
|---|---|
| Set up a new copy (once) | `git config core.hooksPath .githooks` |
| Build the app and the Chrome add-on into `build\app` | `powershell -ExecutionPolicy Bypass -File scripts\build.ps1` |
| Run every check | `powershell -ExecutionPolicy Bypass -File scripts\check.ps1` |
| Run one part (`style`, `cpp` or `ui`) | Add its name to the command above |
| Work on the page with instant changes, while the app runs | `npm --prefix ui run dev` |
| Try the page with invented data, without the app | `npm --prefix ui run sample` |
| Fix page formatting | `npm --prefix ui run format` |

CMake downloads the C++ libraries, at the exact versions listed in `cmake/dependencies.cmake`.

## Checks

They run before each commit (`.githooks`) and again on GitHub for each pull request (`.github/workflows`). If one fails, the commit or merge is blocked.

If only `.md` files in the project folder or `docs` changed, `cpp` and `ui` pass without running. Code never depends on those files. After a merge, GitHub runs every check on `main`.

The tests of the Chrome add-on are in `ui/extension` and use an invented Chrome, so also try changes to it in the real one.

One difference: the deep, slow part of clang-tidy (`clang-analyzer`) skips test files on your PC and covers them on GitHub.

| Check | C++ | Page |
|---|---|---|
| Types and warnings | Strict warnings, treated as errors | TypeScript strict mode |
| Lint | clang-tidy | ESLint |
| Format | clang-format | Prettier |
| Comments | Own check in `scripts/check.ps1` | Same |
| Folders and file length | Own check in `scripts/structure.ps1` | Same |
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
4. Delete the branch once it is merged or no longer used. GitHub deletes its own copy after a merge; delete the one on your PC with `git branch -D <name>`.

## Versions

Versions are `MAJOR.MINOR.PATCH`. Each part is a whole number, so 0.10.0 comes after 0.9.0.

| Part | Goes up when | Example |
|---|---|---|
| `MAJOR` | The app is ready for other people (1.0.0). After that, when an update breaks something users rely on | 0.9.0 to 1.0.0 |
| `MINOR` | There is a new feature | 0.1.0 to 0.2.0 |
| `PATCH` | Something is fixed | 0.2.0 to 0.2.1 |

When one part goes up, the parts after it go back to 0. Changes the user can't notice, such as docs, tests or refactors, keep the version.

1. In the feature or fix branch, change the version in `CMakeLists.txt`, the only place it is written.
2. In the same branch, add the version to `CHANGELOG.md` with its date and one line per change: `Added`, `Changed`, `Fixed` or `Removed`. Reasons go in [Decisions](decisions.md).
3. After merging, tag the commit on `main`: `git tag -a v0.2.0 -m "0.2.0"`, then `git push origin v0.2.0`.
