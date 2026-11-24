# ADR-004: Global styles as a plain stylesheet

## Status

Proposed (PR for P-05, after #72 is merged).

## Context

The global styles, about 1,300 lines of CSS, lived in a JSX component. That mixes
presentation with React rendering, and the file cannot be read or linted as CSS.

## Decision

Move the styles to `src/ui/common/GlobalStyles.css`, imported once in
`src/app/main.jsx`. Remove the component and its use in `App.jsx`.

## Consequences

- The stylesheet is a plain CSS file, so editors and tools can read it.
- The PR must include before/after measures, as required by P-05.
