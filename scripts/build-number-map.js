import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const root=path=>new URL('../'+path,import.meta.url);
export async function buildNumberMap() {
  const [html,css,engine,terms,ui]=await Promise.all(['examples/number-map/index.html','examples/number-map/style.css',
    'src/number-map/index.js','examples/number-map/terms.js','examples/number-map/app.js'].map(path=>readFile(root(path),'utf8')));
  const script=[engine,terms,ui].join('\n').replace(/^import .*;$/gm,'').replace(/^export /gm,'');
  return html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
    .replace('<script type="module" src="app.js"></script>',()=>'<script type="module">'+script+'</script>');
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  await mkdir(root('dist/'),{recursive:true});
  await writeFile(root('dist/MathPop_Numbers.html'),await buildNumberMap());
}
