# Common Third-Party Library Review Notes

Apply this when dependency changes, import statements, configuration, or usage patterns reference third-party libraries.

First identify:

- library name
- changed usage
- whether it runs client-side, server-side, build-time, or test-only
- whether it affects bundle size, SSR, auth, user data, or critical flows

If behavior is uncertain, say what documentation or project-local usage should be checked instead of guessing.

## Request libraries

Examples: `axios`, `ky`, `ofetch`, `fetch` wrappers, GraphQL clients.

Check:

- timeout behavior
- cancellation
- retry behavior
- auth headers
- CSRF/CORS assumptions
- SSR cookie/header forwarding
- interceptor side effects
- error normalization
- response validation
- duplicate requests
- leaking tokens in logs or URLs

## Schema validation

Examples: `zod`, `yup`, `valibot`.

Check:

- `parse` vs `safeParse`
- parse failure handling
- error message exposure
- API contract drift
- `optional`, `nullable`, and `default` semantics
- unknown key behavior
- runtime validation for untrusted data

## State and query libraries

Examples: Pinia, Redux, Zustand, TanStack Query, Apollo.

Check:

- cache invalidation
- stale data
- optimistic update rollback
- error states
- SSR cache separation
- logout/reset behavior
- duplicated source of truth
- persistence of private data

## UI libraries

Examples: Element Plus, Naive UI, Ant Design, Radix, Headless UI, MUI.

Check:

- controlled/uncontrolled state
- accessibility
- keyboard behavior
- portal/teleport behavior
- style override fragility
- bundle impact
- SSR compatibility
- form validation integration

## CSS and styling

Examples: Tailwind CSS, UnoCSS, Sass, PostCSS, CSS Modules.

Check:

- class name generation
- purge/content config
- responsive behavior
- theming
- dark mode
- global CSS leakage
- specificity problems
- build-only failures

## Chart and visualization libraries

Examples: ECharts, Chart.js, D3.

Check:

- client-only rendering
- dynamic import
- cleanup/dispose on unmount
- resize listener cleanup
- large data performance
- bundle size
- accessibility fallback

## Date libraries

Examples: dayjs, date-fns, luxon.

Check:

- timezone assumptions
- locale loading
- invalid date handling
- serialization format
- DST behavior
- server/client timezone differences

## Utility libraries

Examples: lodash, ramda.

Check:

- tree-shaking
- whether native APIs are sufficient
- accidental large imports
- mutation vs immutable behavior
