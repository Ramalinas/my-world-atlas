# MY WORLD ATLAS

A personal travel journal built around an interactive 3D Earth.

## Features
- Deep Space responsive interface for desktop and mobile.
- Interactive globe with drag, zoom, auto-rotation and pause/resume.
- City and place search powered by OpenStreetMap Nominatim.
- Separate Visited and Wishlist collections.
- Country highlighting and a visited-country list.
- Local browser persistence and JSON export/import.
- Legacy browser-data migration from `atlas-personal-v2` and `atlas-personal-v3`.

## Run locally
This is a static site using ES modules. Serve the repository root over HTTP (not `file://`), for example:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Checks
Requires Node.js 22 or later:

```bash
npm run check
npm test
```

## Data and privacy
Saved places are stored in the browser's LocalStorage on the device where the site is used. Export a JSON backup before clearing site data or changing devices. Place search sends the search text to OpenStreetMap's Nominatim service. The 3D globe library, Earth textures and country boundaries are loaded from public CDNs/data sources and therefore require an internet connection.

## Current limitations
- No account-based cloud sync yet; backups are portable JSON files.
- Browser rendering, touch interaction and performance still need real-device acceptance testing.
- Country names in the boundary dataset are used as the saved country identifiers.

## Credits
- [globe.gl](https://globe.gl/) for the WebGL globe.
- [OpenStreetMap Nominatim](https://nominatim.org/) for place search.
- [datasets/geo-countries](https://github.com/datasets/geo-countries) for country boundaries.
