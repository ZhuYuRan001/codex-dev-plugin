# Perspective checklists

Apply only items relevant to the requirement; do not pad outputs with irrelevant checks. Distinguish existing (inspected, `CODE`) from proposed components, endpoints and models.

## Frontend
- Visual fidelity to prototypes: screen inventory, layout regions, element order, exact copy, control types, table columns/form fields order, visual hierarchy (primary vs secondary actions). Map each element to an existing component (`CODE`) or mark it new.
- Every UI state shown or implied by designs/screenshots: loading, empty, error, partial, disabled, no-permission.
- User journeys, routing and deep links, form validation, async and concurrency (duplicate submits, stale responses, cache invalidation).
- Accessibility, i18n, responsiveness, performance, telemetry.
- API assumptions the UI depends on; reuse of existing components and project conventions found during reconnaissance.
- Code organization per [frontend conventions](../../../shared/frontend-conventions.md): UI/logic split, shared-state decision per hook/composable, types and constants placement.

## Backend
- API and schema contracts, authentication/authorization, idempotency, transactions, consistency, concurrency.
- Migrations, background jobs, rate limiting, observability, performance, backward compatibility, rollback.

## Fullstack
Both of the above, plus explicit ownership and contracts between layers: payloads, error codes, pagination, validation split, state synchronization, feature flags, deploy order, end-to-end tests.

## All perspectives
Security and privacy proportional to the requirement.
