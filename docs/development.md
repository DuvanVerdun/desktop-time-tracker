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

Commands are added here with the build setup.

## Checks

Not set up yet. Once they are, they run before each commit and again on GitHub Actions.

| Check | C++ | Page |
|---|---|---|
| Types and warnings | Strict warnings, treated as errors | TypeScript strict mode |
| Lint | clang-tidy | ESLint |
| Format | clang-format | Prettier |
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
