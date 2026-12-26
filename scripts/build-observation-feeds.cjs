'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),D=require('../js/expedition-data.js');
const history=require('../js/instrument-history.js');
function build(root=path.resolve(__dirname,'..')){
  const output=path.join(root,'assets/observations');fs.mkdirSync(output,{recursive:true});
  return Object.entries(D.sources).map(([station,file])=>{
    const source=fs.readFileSync(path.join(root,file)),rows=D.normalize(JSON.parse(source)),summary={...D.summary(rows,station),tableKeys:D.tableKeys(rows,station),groupCoverage:D.groupCoverage(rows,station),dailyCounts:D.dailyCounts(rows,station)};
    if(station==='a01'){
      summary.trials=history.summarize(rows,station);
      Object.assign(summary,D.chargeFeed(rows,station));
    }
    // Source order retains the original tie-break when the client normalizes a subset.
    const records=rows.slice(0,100).sort((a,b)=>a._order-b._order).map(({_order,...row})=>row);
    const contents=JSON.stringify({formatVersion:1,station,source:file,sourceRevision:crypto.createHash('sha256').update(source).digest('hex'),records,summary});
    const destination=path.join(output,station+'.latest.json');fs.writeFileSync(destination,contents);
    return {station,records:records.length,total:rows.length,bytes:Buffer.byteLength(contents)};
  });
}
// Apply the A01 exclusion only to the public copy, even if the uploader replays it.
function buildPublic(directory){
  if(path.resolve(directory)===path.resolve(__dirname,'..'))throw Error('Expected staged site');
  const file=path.join(directory,D.sources.a01);
  const raw=JSON.parse(fs.readFileSync(file,'utf8'));
  const clean=raw.filter(row=>row?.time!=='2026-12-26 22:45:10');
  if(clean.length!==raw.length)fs.writeFileSync(file,JSON.stringify(clean));
  return build(directory);
}
module.exports={build,buildPublic};
if(require.main===module)console.log(JSON.stringify(process.argv[2]==='--public'?buildPublic(process.argv[3]):build()));
