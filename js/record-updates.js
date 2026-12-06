/* Detect bounded prefix changes without rebuilding unchanged archive rows. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RecordUpdates=api;})(typeof window==='undefined'?globalThis:window,function(){
  function sameRow(a,b){
    if(a===b)return true;if(!a||!b||a.time!==b.time)return false;
    const keys=Object.keys(a).filter(key=>key!=='_order');if(keys.length!==Object.keys(b).filter(key=>key!=='_order').length)return false;
    return keys.every(key=>Object.prototype.hasOwnProperty.call(b,key)&&(a[key]===b[key]||(a[key]&&b[key]&&typeof a[key]==='object'&&typeof b[key]==='object'&&JSON.stringify(a[key])===JSON.stringify(b[key]))));
  }
  function prefixChange(previous,next,limit=64){
    if(!previous.length||!next.length||Math.abs(previous.length-next.length)>limit)return null;
    for(let added=0;added<=limit&&added<next.length;added++){
      const shared=next.length-added,removed=previous.length-shared;
      if(removed<0||removed>limit||!sameRow(previous[0],next[added]))continue;
      let matches=true;for(let i=0;i<shared;i++)if(!sameRow(previous[i],next[i+added])){matches=false;break;}
      if(matches)return {added,removed};
    }
    return null;
  }
  return {prefixChange};
});
