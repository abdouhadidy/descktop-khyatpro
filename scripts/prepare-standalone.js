const fs = require('fs');
const path = require('path');

const root = process.cwd();
const standaloneDir = path.join(root, '.next', 'standalone');
const staticSrc = path.join(root, '.next', 'static');
const publicSrc = path.join(root, 'public');

if (!fs.existsSync(standaloneDir)) {
  console.error('Missing .next/standalone — run npm run build first');
  process.exit(1);
}

function findServerEntries(dir, results = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.next') {
      findServerEntries(fullPath, results);
    } else if (entry.isFile() && entry.name === 'server.js') {
      results.push(path.dirname(fullPath));
    }
  }
  return results;
}

const targetDirs = findServerEntries(standaloneDir);
if (targetDirs.length === 0) {
  targetDirs.push(standaloneDir);
}

for (const target of targetDirs) {
  if (fs.existsSync(staticSrc)) {
    fs.cpSync(staticSrc, path.join(target, '.next', 'static'), {
      recursive: true,
      force: true,
    });
  }
  if (fs.existsSync(publicSrc)) {
    fs.cpSync(publicSrc, path.join(target, 'public'), {
      recursive: true,
      force: true,
    });
  }
  console.log('Prepared standalone folder:', target);
}