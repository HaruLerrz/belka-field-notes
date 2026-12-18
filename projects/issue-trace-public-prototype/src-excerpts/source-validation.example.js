// Sanitized example: check whether AI-cited source IDs exist in a known source map.
// This is not production code.

const { normalizeUrl } = require('./source-selection.example.js');

function validateCitedSources({ citedIds = [], sourceMap = [] }) {
  const known = new Map(
    sourceMap.map(source => [String(source.sourceId || source.source_id || '').trim().toUpperCase(), source])
  );

  const seenIds = new Set();
  const seenUrls = new Set();
  const valid = [];
  const missing = [];

  for (const rawId of citedIds) {
    const id = String(rawId || '').trim().toUpperCase();
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    if (known.has(id)) {
      const source = known.get(id);
      const url = normalizeUrl(source.url);
      if (url && seenUrls.has(url)) continue;
      if (url) seenUrls.add(url);
      valid.push({ id, source });
    } else {
      missing.push(id);
    }
  }

  return {
    validCount: valid.length,
    missingCount: missing.length,
    valid,
    missing,
    allMapped: missing.length === 0
  };
}

module.exports = { validateCitedSources };
