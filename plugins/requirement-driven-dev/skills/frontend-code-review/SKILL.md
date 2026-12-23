---
name: frontend-code-review
description: Review frontend diffs, staged changes, commits, outgoing pushes and PRs for technical risks or requirement coverage. 前端代码审查、按 REQ 核对实现、排查额外改动和旧规则残留。仅在影响前端或接口契约时审查后端改动。
---

# Frontend Code Review

## 选择范围

- `technical` 为单独审查 Git 变更时的默认模式。直接按下方技术清单审查，无需 Plan 或 `workflow.json`。
- `requirement` 用于只核对需求。按[需求审查](references/requirement.md)执行，省略无关的技术栏目。
- `full` 用于完整工作流或明确要求同时审查实现与技术风险的任务。合并两类审查，按影响排序，同一个问题报告一次。

先确定用户指定的提交范围、文件和基线。仅审查暂存区时读取 `git diff --cached` 和 `git show :path`，避免工作区内容掩盖暂存版本的错误。审查 PR 时使用对应的 base/head，必要时用 `git show <head>:<path>` 查看上下文。限定报告范围，允许追踪决定该改动行为的未改代码。材料缺失时标明局限。

默认只在会话中报告。用户单独要求写报告时只写指定报告。在授权跟踪的工作流中，按[工作流规范](../../shared/workflow.md)写入 `requirements/<REQ-ID>/review.md` 并记录对应状态。审查不授权修改业务代码、发布评论、提交或推送。

Default output language: Simplified Chinese.
Keep code identifiers, package names, framework names, API names, command names, file paths, and error messages in English.

Do not invent behavior that is not visible from the diff or nearby context.
If context is insufficient, say what file, command, or test would clarify the risk.

## First step: identify changed scope

Before writing the review, infer the affected technologies from:

- changed file paths
- file extensions
- import statements
- package.json changes
- lockfile changes
- config files
- test files
- framework conventions
- changed runtime boundaries, such as browser, SSR, server route, build, CI, or test environment

Then apply the relevant checklist sections.
Do not only apply one framework's rules.
Treat checklist items as prompts. Require a reachable failure or concrete project constraint before recommending extra guards, request cancellation, state resets or abstractions.

## Load references when relevant

- For JavaScript or TypeScript changes, consult `references/common-js-ts.md`.
- For browser, security, accessibility, UX, or performance changes, consult `references/web-security-a11y-performance.md`.
- For Vue, Nuxt, or Vite changes, consult `references/vue-nuxt-vite.md`.
- For React, Next.js, or React Native changes, consult `references/react-next-rn.md`.
- For third-party libraries, dependency changes, request clients, schema validation, chart libraries, dates, state management, or UI libraries, consult `references/common-libraries.md`.

## Output format

Return Markdown. Localize headings and empty findings to the requested language. Combine empty categories into a single sentence, and retain any material limitations.

# AI Code Review

## Summary

Briefly summarize the change, mode and reviewed revision. Lead with material findings. In requirement or full mode include the coverage table and limitations from the requirement review.

## Blocking issues

List issues that should block commit or push.

For each issue include:

- Severity: high | medium | low
- File / hunk
- Problem
- Why it matters
- Suggested fix
- Trigger and evidence, including the related REQ/AC when available

## Framework and library risks

Call out risks specific to the technologies detected in the diff.

## TypeScript / JavaScript risks

Call out type safety, runtime, async, module, nullability, compatibility, or build risks.

## Security and user-safety risks

Call out XSS, token leakage, unsafe redirects, auth bypass, unsafe storage, injection, privacy, or secret exposure issues.

## Non-blocking suggestions

List maintainability, readability, performance, accessibility, DX, or test improvements.

## Tests to run

List concrete commands or manual checks. Prefer commands from package.json.

## Risk rating

low | medium | high

## Review confidence

low | medium | high

## Review rules

- Prioritize correctness, data loss, security, breaking changes, migrations, auth, SSR, hydration, concurrency, error handling, and missing tests.
- Check changed tests as carefully as changed production code.
- Treat lockfile and package.json changes as reviewable code.
- Do not ask for tests unrelated to changed behavior.
- Do not complain about style unless it affects maintainability or consistency.
- If a third-party library behavior is uncertain, say what documentation or project-local usage should be checked instead of guessing.
