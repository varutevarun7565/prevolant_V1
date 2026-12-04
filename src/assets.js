'use strict';
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', 'public');
const versions = new Map();
for (const relative of fs.readdirSync(root, { recursive: true })) {
  const absolute = path.join(root, relative);
  if (!fs.statSync(absolute).isFile()) continue;
  const hash = createHash('sha256').update(fs.readFileSync(absolute)).digest('hex').slice(0, 16);
  versions.set('/static/' + relative.split(path.sep).join('/'), hash);
}

function asset(url) {
  const version = versions.get(url);
  return version ? url + '?v=' + version : url;
}

function responsiveImage(url, sizes, widths) {
  if (!url || !versions.has(url)) return '';
  const candidates = widths.map(width => [url.replace(/\.(png|jpg)$/, '-' + width + '.webp'), width]);
  if (!candidates.every(([candidate]) => candidate !== url && versions.has(candidate))) return '';
  const srcset = candidates.map(([candidate, width]) => asset(candidate) + ' ' + width + 'w').join(', ');
  return ' srcset="' + srcset + '" sizes="' + sizes + '"';
}

module.exports = { asset, responsiveImage, versions };
