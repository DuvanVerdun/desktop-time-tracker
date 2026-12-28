# Instructions for coding agents

## Read first

| Before you... | Read |
|---|---|
| choose or change a feature | [docs/product.md](docs/product.md) |
| write or move code | [docs/architecture.md](docs/architecture.md) |
| make or change a decision | [docs/decisions.md](docs/decisions.md) |
| build, test, commit or merge | [docs/development.md](docs/development.md) |

## Code

- Prefer the simplest code that works. Add nothing "for later".
- Give each file and function one job, and a name that says what it does.
- Free resources automatically (RAII and smart pointers). No raw `new` or `delete`.
- Handle every error. Never hide one.
- Test all logic. A bug fix starts with a test that fails.
- Fix a warning instead of silencing it. If that is impossible, comment why.
- Learn from other projects, but never copy their code.

## Privacy

The repository is public. Never commit tracked data, screenshots, secrets, or details about a person or their PC. Use invented data in tests.

## Docs

- Write each fact once, in the doc that owns it. Link to it from anywhere else.
- Update the docs in the same branch as the change.
- Keep them short and in plain words.

## Explaining

The owner knows TypeScript, Python and React, and is learning C and C++. Explain new concepts simply, and compare them to those when it helps.
