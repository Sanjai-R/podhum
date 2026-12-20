import { cp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { spawnSync } from 'node:child_process';

const output = 'site-dist';
await rm(output, { recursive: true, force: true });
await cp('site', output, { recursive: true, filter: (path) => !path.endsWith('.zip') });

// Vercel supplies the deployment URL. SITE_URL overrides it for a custom domain.
const host =
  process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const siteUrl = host ? `https://${host.replace(/^https?:\/\//, '').replace(/\/$/, '')}` : null;
for (const name of ['index.html', 'privacy.html', 'sitemap.xml', 'robots.txt']) {
  const path = join(output, name);
  let contents = await readFile(path, 'utf8');
  if (siteUrl) {
    contents = contents.replaceAll('https://podhum.example', siteUrl);
  } else {
    if (name === 'index.html') {
      contents = contents.replace(/^.*<link rel="canonical".*\n/gm, '');
      contents = contents.replace(/^.*<meta property="og:(url|image)".*\n/gm, '');
      contents = contents.replace(/,\n        "url": "https:\/\/podhum\.example\/"/, '');
    }
    if (name === 'privacy.html') contents = contents.replace(/^.*<link rel="canonical".*\n/gm, '');
    if (name === 'sitemap.xml') contents = ''; // No sitemap with made-up URLs.
    if (name === 'robots.txt') contents = contents.replace(/^Sitemap:.*\n/gm, '');
  }
  await writeFile(path, contents);
}

const files = [];
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await collect(path);
    else files.push(relative('dist', path));
  }
}
await cp('LICENSE', 'dist/LICENSE');
await collect('dist');
const zip = spawnSync('zip', ['-q', '-X', join('..', output, 'podhum.zip'), ...files], {
  cwd: 'dist',
  stdio: 'inherit',
});
if (zip.error) throw zip.error;
if (zip.status !== 0) throw new Error(`zip exited with status ${zip.status}`);
console.log(`Built ${output}/ with ${files.length} extension files.`);

const sources = [
  'src',
  'public',
  'scripts',
  'site',
  'package.json',
  'package-lock.json',
  'vite.config.ts',
  'tsconfig.json',
  'tsconfig.node.json',
  'eslint.config.js',
  'README.md',
  'LICENSE',
  'vercel.json',
  'docs',
  '.prettierrc.json',
  '.prettierignore',
];
const sourceZip = spawnSync(
  'zip',
  ['-qrX', join(output, 'podhum-source.zip'), ...sources, '-x', '*.zip', '*/.DS_Store'],
  { stdio: 'inherit' },
);
if (sourceZip.error) throw sourceZip.error;
if (sourceZip.status !== 0) throw new Error('Could not package the source code');
