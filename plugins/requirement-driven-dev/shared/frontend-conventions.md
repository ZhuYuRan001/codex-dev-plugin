# Frontend implementation conventions

Read for `frontend` and `fullstack` perspectives. Guides must apply these and record each decision in "模块职责与接口契约".

**Precedence**: when project instructions (AGENTS.md, README, lint rules, existing patterns) explicitly conflict with a rule below, follow the project and note the conflict in the guide. Otherwise apply these rules. Never add a production dependency just to follow them.

## 1. UI / logic separation
- Components only render and bind events. State, requests, derived data and side effects live in hooks (React) / composables (Vue) named `useXxx`. Split business logic by requirement responsibility even for small tasks. Reuse the owning hook where possible.
- A component may keep purely presentational local state (hover, local toggle) that no other component needs.

## 2. Shared state
Share the state owner within one business instance. Isolate independent instances. Prefer passing state and callbacks from the parent when sufficient. Calling a hook does not share state by itself, in either framework.

### Detect first (during repository reconnaissance)
Check `package.json` and existing usage for: `@tanstack/react-query` / `@tanstack/vue-query` (or legacy `react-query`), and stores (`pinia`, `vuex`, `zustand`, `jotai`, `redux`/`@reduxjs/toolkit`). Record the result as `CODE` evidence. Follow how the project already uses them (query key style, store module layout).

### Server state (data from APIs)
| Project has | Use |
|---|---|
| TanStack Query | `useQuery` with a shared `queryKey` factory (keys as constants); writes via `useMutation` + `invalidateQueries`. `useMutation` state is per call — expose it from the shared hook or use `useMutationState` if other components need it. |
| No TanStack Query | Fetch once per owner. Check whether overlapping responses can overwrite current data, loading or errors. Reuse existing protections. Add concurrency controls only for demonstrated risks. |

### Client state (selection, drawer open, form draft, filters)
**Vue**
| Situation | Use |
|---|---|
| Several independent instances can coexist (two drawers, one list per tab), or state must die with a page/subtree | `provide/inject`: typed `InjectionKey`, a `provideXxx()` called once in the top component, `useXxx()` that throws if not provided |
| Exactly one instance for the whole app | Module-level `ref`/`reactive` at the top of the composable file; define reset triggers only where retention would violate the intended lifetime |
| Shared across pages and the project already has Pinia/Vuex | Existing store |
| SSR | Never module-level state (leaks across requests) |

**React**
| Situation | Use |
|---|---|
| Shared within a subtree / feature | Context + Provider: the provider calls the hook once; consumers use `useXxx()` that throws outside the provider. Split state and actions contexts, or memoize the value, to avoid needless re-renders |
| Shared app-wide and the project has a store | Existing store (Zustand/Jotai/Redux) |
| Shared app-wide, no store | Module-level store subscribed with `useSyncExternalStore` |

- `useMemo` / `computed` only derive values; they never share state. Derive from the shared source.
- The guide must state, per hook/composable: which option, why, and how its lifetime ends. Natural unmount is sufficient for component-local state. Check reuse, v-show, KeepAlive, persistent stores and switching context before adding reset code.

## 3. Types
- Object shapes, API request/response types, unions and any type reused across files go into a dedicated types file, in the project's existing location (e.g. `src/typings/`, `types.ts` next to the feature). Inline only trivial, single-use types.

## 4. No hardcoding
- First reuse existing constants with matching meaning. Avoid business literals. Status values, permission codes, route names, query keys, storage keys, magic numbers (sizes, limits, timeouts) become constants or enums in a constants file.
- `enum` vs `as const` object: follow the project; if no precedent, use `as const` objects with a derived union type.
- UI copy: use the project's i18n if it has one; otherwise keep copy verbatim from the prototype in a constants file.
