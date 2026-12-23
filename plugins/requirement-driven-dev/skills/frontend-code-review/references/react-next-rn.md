# React, Next.js, and React Native Review Notes

Apply this when React components, hooks, context, reducers, Next.js routes, server components, client components, React Native screens, navigation, native modules, or mobile UI files change.

## React

Check:

- hook dependency arrays
- stale closures
- unnecessary re-renders
- unstable callbacks passed to children
- memoization that hides bugs or adds complexity
- controlled vs uncontrolled state
- derived state bugs
- effect cleanup
- race conditions in effects
- context overuse
- key usage in lists
- error boundaries when relevant

## Next.js

Check:

- App Router server/client component boundary
- unnecessary `use client`
- server-only code accidentally imported by client components
- client-only APIs in server components
- data fetching cache behavior
- route handler validation and auth
- redirect safety
- middleware auth bypass
- env var exposure
- metadata and SEO behavior
- streaming and loading/error boundary behavior
- image optimization and layout shift
- dynamic route param assumptions

## React Native

Check:

- platform-specific behavior for iOS and Android
- navigation lifecycle
- safe area handling
- keyboard handling
- permission flows
- deep links
- app state changes
- memory leaks in listeners
- native module availability
- performance of lists and images
- accessibility labels and roles
- offline/network behavior
- bundle size and Hermes compatibility when relevant
