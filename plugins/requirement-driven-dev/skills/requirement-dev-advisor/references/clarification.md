# Clarification protocol

## Asking
- Resolve L0/L1 from existing evidence and preserve behavior on L2. Ask only unresolved L3 and required intake questions.
- Batch questions **across requirements**: deduplicate, then ask at most 3–5 per round, highest implementation impact first.
- Prefer the environment's structured question tool when one exists; otherwise ask in plain text.
- For each question give the options and the consequence of each, and which REQ-IDs it affects.
- Typical order, skipping what is irrelevant: (A) goals, actors, scope, non-goals → (B) flows, permissions, errors, data contracts, boundaries → (C) constraints, dependencies, migration, rollout, testing.
- Optional: if a dedicated interviewing skill (e.g. `grill-me`) is actually available, you may follow it for the questioning, while keeping this protocol's tracking and gates.

## Tracking (`open-questions.md`)
| Q-ID | REQ-IDs | 问题 | 阻塞 | 来源/歧义点 | 用户答复 | 状态 (open/answered/deferred) | 影响 |
|---|---|---|---|---|---|---|---|

## Rules
- Never invent answers; role deliberation is not a user answer.
- "Continue with assumptions" applies only to nonblocking questions: label each assumption and add a validation task. Blocking ones keep the requirement `BLOCKED`.
- Stop when no consequential ambiguity remains or the user defers the rest.
