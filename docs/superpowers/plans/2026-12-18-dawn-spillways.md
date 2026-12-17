# Dawn spillways and storm break

**Goal:** The player leaves one of a series of metal outlets in an apparently unbounded dam. The final terraces should remain legible without flickering.

- [x] Diagnose flicker at the actual base/plinth geometry and from the player route. Remove only demonstrated surface conflicts or material aliasing; preserve the dry route.
- [x] Build repeated, aligned dam outlets. Reuse the waterfall batch and keep the playable bore and fall clear.
- [x] Keep the top and side edges outside the playable views; fade the upper and outer dam into the same cloud field as the sky instead of a separate flat color.
- [x] Add layered receding clouds and a restrained warm opening, without changing the other levels.
- [x] Verify bore/geometry regressions, WebGL still and moving views from the exit and terrace, and the complete production build and test suite.

No commits, deployment, external texture downloads, or changes to the earlier route.

Verified: production build and 381 tests; muted Chromium through the DEV menu, outlet, plunge, stairs and finish. Touch/reduced-motion preview checked at 390 by 844. The projected upper fade differs from the open sky by no more than one palette step in the sampled view. The auxiliary streams share the existing waterfall and spray batches.
