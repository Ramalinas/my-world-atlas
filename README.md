# MY WORLD ATLAS

A personal travel journal built around an interactive 3D globe.

## Foundation
- Responsive Deep Space interface for desktop and mobile.
- 3D Earth powered by pinned globe.gl 2.46.2.
- City and place search through OpenStreetMap Nominatim.
- Visited and wishlist collections.
- Country boundary highlighting and visited-country toggles.
- Local persistence with legacy storage-key migration.
- JSON backup export and import.

## Run locally
Serve the repository root over HTTP (for example with VS Code Live Server). Opening index.html directly as a file may block ES module loading.

## Data and privacy
Places are stored in browser localStorage. Search requests go to OpenStreetMap Nominatim. Export a JSON backup before clearing browser data or changing devices.

GitHub Pages can serve these static files directly from the repository root.