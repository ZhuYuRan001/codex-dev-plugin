# Common JavaScript and TypeScript Review Notes

Apply this when `.js`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.vue`, type declarations, shared types, build scripts, test files, or frontend config files change.

## JavaScript runtime risks

Check:

- unhandled promises
- missing `await`
- swallowed errors
- async race conditions
- stale closures
- mutation of shared objects
- incorrect truthy/falsy assumptions
- accidental global state
- timer cleanup
- event listener cleanup
- memory leaks
- timezone and date parsing issues
- ESM / CJS interop issues
- browser compatibility assumptions

## TypeScript risks

Check:

- unnecessary `any`
- unsafe type assertions
- incorrect generic constraints
- nullable and optional state
- API response assumptions
- missing discriminated unions for variant states
- incorrect event, props, emits, slot, or callback types
- type-only imports
- public composable/hook/store return types
- shared frontend/backend type drift
- tsconfig changes that weaken safety

## Async and state risks

Check:

- stale requests updating newer UI state
- missing request cancellation
- duplicated requests
- loading/error state mismatch
- partial failure handling
- optimistic update rollback
- cache invalidation
- cleanup on unmount or route change

## Testing

Recommend:

- typecheck for type changes
- unit tests for pure logic
- component tests for interaction behavior
- E2E tests for critical user flows
- build checks for config, bundling, SSR, and framework integration
