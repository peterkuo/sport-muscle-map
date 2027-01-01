import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

// Package the original markup, never a visitor's live data or preferences.
export function offlineHTML() {
  const source = read('index.html');
  const scripts = [...source.matchAll(/<script defer src="\.\/([^"]+)"><\/script>/g)]
    .map(match => match[1])
    .filter(file => !['site.js', 'download.js', 'versions.js'].includes(file))
    .map(file => {
      const code = read(file);
      if (/<\/script/i.test(code)) throw Error('Unsafe inline script in ' + file);
      return '<script>\n' + code + '</script>';
    });
  const notice = read('LICENSE').trimEnd().replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  return source
    .replace(/<meta\b[^>]*\bname\s*=\s*(?:"robots"|'robots'|robots\b)[^>]*>\s*/gi, '')
    .replace(/<!-- web:head -->[\s\S]*?<!-- \/web:head -->/, () =>
      '<meta name="robots" content="noindex">\n  <style>\n' + read('style.css') + '</style>')
    .replace(/ *<!-- web:install -->[\s\S]*?<!-- \/web:install -->\n/, '    <p data-text="fixedVersion"></p>\n')
    .replace(/<p class="attr-box" dir="ltr">[\s\S]*?<\/p>/, '<p class="attr-box" dir="ltr">\n      Muscle activation dataset adapted from Booca All Sports (https://booca.org), licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Curated 64-sport subset with bilateral [L, R] aggregation. App code &amp; 2D SVG artwork: MIT License.\n    </p>')
    .replace(/<a href="\.\/LICENSE" dir="ltr">([^<]+)<\/a>/, (_, label) =>
      '<details dir="ltr" lang="en"><summary>' + label + '</summary><pre>' + notice + '</pre></details>')
    .replace('</body>', () => scripts.join('\n') + '\n</body>');
}

export function buildOffline() {
  writeFileSync('offline.html', offlineHTML());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildOffline();
