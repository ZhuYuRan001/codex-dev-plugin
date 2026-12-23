# Review roles and orchestration

## Review packet (one per requirement)
Original quotes or faithful paraphrases, source anchors, perspective, related REQ-IDs, relevant `CODE` findings, known unknowns.

## Roles
- **Product analyst** — user value, actors, flows, invariants, acceptance criteria, exclusions.
- **Architecture reviewer** — interface/data contracts, integration points, state and data flow, alternatives, implementation dependencies.
- **Skeptical reviewer** — contradictions, failure modes, security, performance, accessibility, observability, rollout, hidden assumptions.
- **Guide author** — implementation phases, reconnaissance steps, test matrix, Definition of Done.

Each role returns: `findings`, `evidence`, `assumptions`, `questions`, `confidence`, `disagreements`.

`light` requirements: one pass covering all four lenses, no separate role outputs.

## Execution modes
- `REAL_SUBAGENTS` — only with authorization and tool support. Prefer **one sub-agent per requirement** (it runs all four roles) over one per role, and cap concurrency at ~4. Give each a self-contained packet and the return schema above; wait for completion and record failures.
- `SEQUENTIAL_ROLES` — default fallback. Run roles one after another and report them as sequential role analysis.

## Reconciliation
1. Merge duplicate findings.
2. Resolve conflicts by source role and effective version per [decision policy](../../../shared/policy.md). Keep current and intended behavior distinct.
3. Unresolvable factual gaps become questions (see `clarification.md`).
4. After answers, revise outputs and re-check high-risk decisions.
5. Cross-requirement pass: shared modules, delivery order, contract consistency, migrations.
