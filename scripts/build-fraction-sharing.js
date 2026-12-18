import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const file = path => new URL('../' + path, import.meta.url);
export async function buildFractionSharing() {
  const [html, style, app, engine] = await Promise.all([
    'examples/fraction-sharing/index.html', 'examples/fraction-sharing/style.css',
    'examples/fraction-sharing/app.js', 'src/fraction-sharing/index.js'
  ].map(path => readFile(file(path), 'utf8')));
  const js = app.replace(/^import .*;$/m, () => engine.replace(/^export function /gm, 'function '));
  return html.replace('<link rel="stylesheet" href="style.css">', () => '<style>' + style + '</style>')
    .replace('<script type="module" src="app.js"></script>', () => '<script type="module">' + js + '</script>');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await mkdir(file('dist/'), {recursive: true});
  await writeFile(file('dist/MathPop_Fractions.html'), await buildFractionSharing());
}
