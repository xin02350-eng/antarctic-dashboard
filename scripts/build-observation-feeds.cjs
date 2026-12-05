'use strict';
const fs=require('node:fs'),path=require('node:path'),D=require('../js/expedition-data.js');
function build(root=path.resolve(__dirname,'..')){
  const output=path.join(root,'assets/observations');fs.mkdirSync(output,{recursive:true});
  return Object.entries(D.sources).map(([station,file])=>{
    const rows=D.normalize(JSON.parse(fs.readFileSync(path.join(root,file),'utf8'))),summary=D.summary(rows,station);
    // Source order retains the original tie-break when the client normalizes a subset.
    const records=rows.slice(0,100).sort((a,b)=>a._order-b._order).map(({_order,...row})=>row);
    const contents=JSON.stringify({formatVersion:1,station,source:file,records,summary});
    const destination=path.join(output,station+'.latest.json');fs.writeFileSync(destination,contents);
    return {station,records:records.length,total:rows.length,bytes:Buffer.byteLength(contents)};
  });
}
module.exports={build};if(require.main===module)console.log(JSON.stringify(build()));
