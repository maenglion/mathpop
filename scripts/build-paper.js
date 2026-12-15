// Build an offline, double-clickable artifact. The browser and test suite use one engine.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
export async function buildPaper(){
  const [html,css,ui,engine]=await Promise.all(['examples/paper/index.html','examples/paper/style.css',
    'examples/paper/app.js','src/paper/index.js'].map(read));
  const names=[...engine.matchAll(/export function (\w+)/g)].map(match=>match[1]);
  const lib='const paper=(()=>{\n'+engine.replaceAll('export function ','function ')+'\nreturn {'+names.join(',')+'};})();';
  const js=ui.replace(/^import .*;$/m,()=>lib);
  const offline=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
   .replace('<script type="module" src="app.js"></script>',()=>'<script type="module">'+js+'</script>');
  return offline;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const offline=await buildPaper();
  await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
  await writeFile(new URL('../dist/MathPop_Paper.html',import.meta.url),offline);
}
