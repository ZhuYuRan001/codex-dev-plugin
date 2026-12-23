# Final validation

- [ ] Perspective confirmed by the user before analysis.
- [ ] Source inventory complete; unreadable pages, images and attachments disclosed.
- [ ] Readable handoff prototypes saved under `prototypes/` with original links or attachment references in README; each assigned to a REQ or listed as out of scope. Missing target images and affected criteria are explicit.
- [ ] When using a Figma index, confirmed scope and unresolved candidates are visible. Verified Node IDs have a link or metadata source. Selected local Pxx files map to the correct version/group/Frame and REQ. Cache entries reused as evidence point to readable local content. Rate limits or inaccessible design details are reported when they affect coverage.
- [ ] Each frontend/fullstack REQ with prototypes has a 界面规格 section (layout, ordered elements, verbatim copy, component mapping) and visual acceptance criteria; its guide requires opening the prototypes and a screenshot comparison.
- [ ] Frontend/fullstack guides list components, hooks/composables, types and constants files, and a shared-state decision (option, reason, reset timing) per hook/composable based on detected libraries (TanStack Query, stores); conflicts with project conventions noted.
- [ ] Analysis-only images stayed in a temp directory and were cleaned up; no credentials appeared in commands.
- [ ] Repository reconnaissance done when a repo was accessible; `CODE` evidence has file:line.
- [ ] Each requirement has a unique ID, source anchors, depth (`light`/`standard`) and a status from the single status set.
- [ ] Each REQ has a justified strategy consistent across summary, guide and index. BDD scenarios distinguish preserved behavior from changed behavior. ATDD cases precede implementation. TDD guides start with a failing behavior test.
- [ ] Changed behavior is linked to prior rules where available. L2 stays out of scope. Every AC has a stable ID and a confirmed source. Acceptance criteria are testable (Given/When/Then or equivalent).
- [ ] Execution mode reported honestly (`REAL_SUBAGENTS` vs `SEQUENTIAL_ROLES`).
- [ ] No blocking question answered without the user; blocked parts marked `BLOCKED`.
- [ ] No invented files, symbols, APIs or stack; unverified items marked `待核实`.
- [ ] Each guide has prerequisites, applicable phases, tests, checkpoints and Definition of Done.
- [ ] `overview.md`, `dependencies.md`, `open-questions.md`, `README.md` and paired files per requirement exist; re-runs kept existing IDs.
- [ ] No secrets, credentials or unauthorized private content.
