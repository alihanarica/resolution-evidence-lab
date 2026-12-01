import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {runSandbox} from './src/sandbox.mjs';
import {evaluate,importObservations,fingerprint,toCSV} from './src/engine.mjs';
const args=process.argv.slice(2);let runner='fault-injected',input=null,out='output';
for(let i=0;i<args.length;i++){if(args[i]==='--runner')runner=args[++i];else if(args[i]==='--input')input=args[++i];else if(args[i]==='--out')out=args[++i];else throw Error('Usage: node cli.mjs [--runner reference|fault-injected] [--input observations.json] [--out output]');}
if(!out||!runner)throw Error('Missing option value');
const pack=input?importObservations(await readFile(input,'utf8')):runSandbox(runner);const report=evaluate(pack);const digest=await fingerprint(pack);
await mkdir(out,{recursive:true});for(const [name,content]of [['observations.json',JSON.stringify(pack,null,2)+'\n'],['report.json',JSON.stringify({...report,observationSHA256:digest},null,2)+'\n'],['cases.csv',toCSV(report)+'\n']])await writeFile(resolve(out,name),content);
console.log(JSON.stringify({decision:report.decision.code,accepted:report.accepted,total:report.total,verifiedResolutions:report.verifiedResolutions,unsupportedResolutionClaims:report.unsupportedResolutionClaims,observationSHA256:digest,out:resolve(out)},null,2));
