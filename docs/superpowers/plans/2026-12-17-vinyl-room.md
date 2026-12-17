# Vinyl: record tone and concrete reflections

- Add a test of the vinyl-only audio graph, with a gentle band limit and separate dark echo/room returns. Keep the analyser before processing and preserve the original spatial emitter, room attenuation and lift transition.
- Implement a small Web Audio insert, built once on first use: EQ, one filtered slapback, and a short generated stereo concrete-room impulse. Automate only wet level across the garage boundary; keep the track, mastering and ambient buses unchanged.
- Verify unit regressions and full production build; render the effect offline in Chromium to check colour, output level and decay without playing sound on the user's computer.
