# Vue, Nuxt, and Vite Review Notes

Apply this when Vue components, composables, directives, Pinia stores, Nuxt app files, server routes, middleware, plugins, layouts, pages, runtime config, Vite config, env usage, or build files change.

## Vue 3

Check:

- `ref`, `reactive`, `computed`, `watch`, and `watchEffect` usage
- missing watcher cleanup
- unnecessary deep watch
- accidental infinite update loops
- props, emits, slots, and `v-model` typing
- lifecycle hook correctness
- browser-only APIs in SSR contexts
- composable state leakage between users or requests
- `v-html` and dynamic component risks
- component responsibility and reusability
- async setup and suspense assumptions
- event listener cleanup
- key usage in lists
- unnecessary global state

## Nuxt

Check:

- SSR/client boundary issues
- hydration mismatch
- unsafe `window`, `document`, `localStorage`, `sessionStorage`, `navigator`, or DOM API usage outside client-only guards
- `useAsyncData`, `useFetch`, and `useState` keys
- duplicated requests
- server/client cache behavior
- route middleware auth bypass
- redirect safety
- `runtimeConfig` private/public separation
- Nitro server route validation
- cookie, header, and auth handling
- SEO/meta behavior
- client-only rendering where SSR is expected
- server-only code accidentally bundled to client

## Vite

Check:

- `import.meta.env` usage
- accidental exposure of secrets
- env prefix assumptions
- alias resolution
- dynamic imports
- plugin side effects
- dev/build behavior differences
- dependency pre-bundling issues
- CSS preprocessing and postcss config risks
- asset path behavior
- bundle-size regressions

## Pinia and composables

Check:

- SSR state isolation
- stale state
- duplicated source of truth
- persistence safety
- token or private data storage
- reset behavior on logout or route change
- optimistic update rollback
- cache invalidation
