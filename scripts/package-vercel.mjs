import { cpSync, mkdirSync } from 'node:fs';

const files = [
  'index.html', 'projects.html', 'certifications.html', '404.html', 'offline.html',
  'style.css', 'script.js', 'sw.js', 'sitemap.xml', 'robots.txt',
  'fonts', 'site.css', 'Images', 'cv', 'certificates', 'games', 'js',
];
mkdirSync('dist', { recursive: true });
for (const file of files) {
  cpSync(file, `dist/${file}`, {
    recursive: true,
    filter: path => !/(?:^|[\\/])tests(?:[\\/]|$)|\.md$/i.test(path),
  });
}
