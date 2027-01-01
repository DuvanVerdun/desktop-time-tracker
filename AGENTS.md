# Instructions for coding agents

This is TimeWindow, a private time tracker for Windows. The name [may still change](docs/product.md#name).

## Read first

| Before you... | Read |
|---|---|
| choose or change a feature | [docs/product.md](docs/product.md) |
| write or move code | [docs/architecture.md](docs/architecture.md) |
| make or change a decision | [docs/decisions.md](docs/decisions.md) |
| change how the page looks | [docs/design.md](docs/design.md) |
| build, test, commit or merge | [docs/development.md](docs/development.md) |

## Code

- Prefer the simplest code that works. Add nothing "for later".
- Give each file and function one job, and a name that says what it does.
- Keep files under 300 lines. Split a longer one by topic.
- Do calculations in small functions without side effects: the same input always gives the same result. Pass them what they need, even the current time.
- Write each rule once. If two places need it, share it.
- Free resources automatically (RAII and smart pointers). No raw `new` or `delete`.
- Handle every error, and tell the user in plain words. Never hide one.
- Never build SQL by joining texts. Bind the values, so no text can run as SQL.
- Test all logic. A bug fix starts with a test that fails.
- Fix a warning instead of silencing it. If that is impossible, silence only that exact rule and give the reason in the doc comment.
- Learn from other projects, but never copy their code.

### Comments

Write only doc comments, in one pattern: `///` (Doxygen) in C++ headers and `/** */` (TSDoc) in TypeScript.

```cpp
/// Returns the entries that overlap the range, oldest first.
/// @throws DatabaseError if the file cannot be read.
```

- Put one on every public type and function. Start with one short sentence that says what it does.
- Add `@param`, `@return` or `@throws` only for what the name and types don't say.
- Write no other comments, in any file. If code needs explaining, rename or split it.

## Privacy

The repository is public. Never commit tracked data, screenshots, secrets, or details about a person or their PC. Use invented data in tests.

## Docs

- Write each fact once, in the doc that owns it. Link to it from anywhere else.
- Update the docs in the same branch as the change.
- Every feature or fix also updates the version and `CHANGELOG.md`, as described in [Versions](docs/development.md#versions).
- Keep them short and in plain words.

## Explaining

The owner knows TypeScript, Python and React, and is learning C and C++. Explain new concepts simply, and compare them to those when it helps.
