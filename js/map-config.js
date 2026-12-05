/* =========================================================
   Map data services
   ---------------------------------------------------------
   Default setup needs NO API keys:
   • Base map (roads, rivers, places, forests, rail): OpenFreeMap
     vector tiles, from OpenStreetMap data. Free, no key; attribution required.
   • Elevation / 3D terrain: AWS Open Data "Terrain Tiles" (Terrarium
     encoding, from SRTM and other public DEMs). Free, no key.
   • District boundaries: OpenStreetMap (ODbL), bundled in /data.

   Optional for production: set MAPTILER_KEY to use MapTiler's terrain
   (higher-resolution, with an SLA). Use a key restricted to your domain
   in the MapTiler dashboard. Never commit an unrestricted key.
   ========================================================= */
window.MIZO_MAP_CONFIG = {
  MAPTILER_KEY: '',   // e.g. 'abc123' — leave empty to use the free sources below

  vectorTiles: 'https://tiles.openfreemap.org/planet',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  terrainTiles: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
  terrainEncoding: 'terrarium',

  attribution:
    '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · ' +
    '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · ' +
    'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">AWS Terrain Tiles</a>',
};
