import {readFileSync, writeFileSync, readdirSync} from 'node:fs';
const root = new URL('../', import.meta.url);
for (const folder of ['', 'games/']) {
  for (const name of readdirSync(new URL(folder, root)).filter(name => name.endsWith('.html'))) {
    const file = new URL(folder + name, root);
    let html = readFileSync(file, 'utf8');
    for (const tag of ['header','footer']) {
      const template = readFileSync(new URL('scripts/site-' + tag + '.html', root), 'utf8').trim();
      const pattern = new RegExp('<' + tag + ' class="site-' + tag + '">[\\s\\S]*?</' + tag + '>');
      if (!pattern.test(html)) throw Error('Missing site ' + tag + ' in ' + name);
      html = html.replace(pattern, template);
    }
    writeFileSync(file, html);
  }
}
