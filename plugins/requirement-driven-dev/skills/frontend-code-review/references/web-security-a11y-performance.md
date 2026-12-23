# Web Security, Accessibility, UX, and Performance Review Notes

Apply this to browser-facing code, UI components, routing, forms, storage, auth flows, and user-facing behavior.

## Security

Check:

- unsafe `v-html`, `dangerouslySetInnerHTML`, or raw HTML injection
- unsafe URL redirects
- token leakage through URL, logs, localStorage, public runtime config, client env vars, or error messages
- unsafe use of cookies, localStorage, sessionStorage, or IndexedDB
- XSS through user-generated content
- missing input validation
- leaking private headers or cookies during SSR
- overly broad CORS assumptions
- CSRF assumptions when cookies are used for auth

## Accessibility

Check:

- keyboard navigation
- focus management
- semantic HTML
- accessible names for buttons, links, form controls, and icons
- modal/dialog focus trap and escape behavior
- color contrast risk when visible from code
- ARIA misuse
- loading, empty, disabled, and error states
- screen reader behavior for dynamic updates

## UX

Check:

- loading state
- empty state
- error state
- retry path
- offline or slow network behavior when relevant
- form validation timing
- duplicate submissions
- disabled states
- i18n and hardcoded copy
- responsive behavior

## Performance

Check:

- unnecessary re-renders
- unnecessary reactive dependencies
- large dependencies
- bundle-size regressions
- missing dynamic imports
- repeated expensive computation
- image loading and layout shift
- memory leaks
- unused polyfills
- server/client duplication
