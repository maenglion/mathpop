import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export async function buildStrategy(){
  const [html,...sources]=await Promise.all(['examples/strategy/index.html','src/strategy/rules.js',
    'src/strategy/index.js','examples/strategy/app.js'].map(path=>readFile(new URL('../'+path,import.meta.url),'utf8')));
  const js=sources.join('\n').replace(/^import .*;$/gm,'').replace(/^export function /gm,'function ');
  return html.replace('<script type="module" src="app.js"></script>',()=>'<script type="module">'+js+'</script>');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const content=await buildStrategy();
  await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
  await writeFile(new URL('../dist/MathPop_Strategy.html',import.meta.url),content);
}
