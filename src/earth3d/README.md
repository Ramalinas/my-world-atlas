# Earth Engine Lab

A separate Three.js prototype for MY WORLD ATLAS. It is intentionally isolated from the stable application.

## Preview

Open `earth-lab.html` through a static server or a GitHub Pages preview.

## Current prototype features

- Custom Three.js sphere and directional sunlight.
- Vector-derived land surface and country boundary geometry from Natural Earth GeoJSON.
- Seamless multi-octave procedural cloud systems and atmospheric rim shader.
- Warm city lights visible on the night side.
- Tap/click a country to toggle its visited state.
- Reads saved cities and wishlist entries from the existing `my-world-atlas:v1` localStorage record when hosted on the same origin.
- Mobile-aware renderer settings, pointer rotation and pinch/wheel zoom.

## Not yet complete

This is not yet a replacement for the main atlas. Country selection, saved-city integration, lighting, texture alignment, and mobile performance still need real-device testing. High-resolution geography, real satellite cloud/weather data, elevation-backed terrain, and polished city glow effects are later milestones.

## Validation

GitHub Actions checks JavaScript module syntax and the prototype entry-point reference. Visual WebGL testing must still be done in a browser.
