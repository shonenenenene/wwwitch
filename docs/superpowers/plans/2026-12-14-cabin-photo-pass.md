# Cabin photo pass Implementation Plan

> For agentic workers: use superpowers:subagent-driven-development or superpowers:executing-plans.

Goal: bring the existing cabin closer to the photos without changing movement.
Architecture: independent exterior shell pass and interior furnishing pass; keep the single textured cabin mesh and existing interaction.
Tech stack: TypeScript, Three.js, React, Node test.
Spec: docs/superpowers/specs/2026-12-14-cabin-photo-pass.md

- [ ] Exterior: modify shell.ts only; preserve window apertures for geometry, no new obstruction, verify start-area geometry tests.
- [ ] Interior: modify kitchen.ts and quarters.ts; modify the localized monitor render if needed without altering interaction or other screens; verify basin depth without blocking existing kitchen approach and run tests.
- [ ] Review both changes, run the full project tests and typecheck, and visually inspect if a browser is available. Preserve existing local edits; no commit or push.