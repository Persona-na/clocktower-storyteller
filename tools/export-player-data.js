const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'public/catalog.js'),'utf8'),ctx);
const data=vm.runInContext('({rules:PLAYER_RULES,roles:R,scripts:SCRIPTS,info:ROLE_INFO})',ctx);
const source=fs.readFileSync(path.resolve(root,'../../work/rules-audit-2026-11-06/official-script-tool.js'),'utf8');
const aliases={fortune:'fortuneteller',raven:'ravenkeeper',scarlet:'scarletwoman'};
for(const [id,s] of Object.entries(data.scripts)){
 if(id==='hengxing'){
  for(const [field,key] of [['first','firstNight'],['other','otherNight']]){
   const official=source.match(new RegExp(key+':`([^`]+)`'))[1].split('.').map(r=>r==='fortuneteller'?'fortune':r).filter(r=>s.roles.includes(r)||field==='first'&&['minioninfo','demoninfo'].includes(r));
   if(JSON.stringify(official)!==JSON.stringify(s[field]))throw Error(id+' '+key+' differs from the official snapshot');
  }
  continue;
 }
 if(id==='asylum'){if(s.version!=='1.1.1')throw Error('Unsupported author version');continue;}
 for(const [field,key] of [['first','firstNight'],['other','otherNight']]){
  const full=source.match(new RegExp(key+':`([^`]+)`'))[1].split('.');
  const selected=new Set(s.roles.map(r=>aliases[r]||r));if(field==='first'&&s.max>=7){selected.add('minioninfo');selected.add('demoninfo')}
  const official=full.filter(r=>selected.has(r));
  // Scarlet Woman is resolved immediately as a passive trigger instead of a repeated wake.
  const mapped=official.filter(r=>r!=='scarletwoman'||field==='first').map(r=>r==='minioninfo'||r==='demoninfo'?'evilinfo':Object.keys(aliases).find(k=>aliases[k]===r)||r).filter((r,i,a)=>r!=='evilinfo'||a.indexOf(r)===i);
  if(JSON.stringify(mapped)!==JSON.stringify(s[field]))throw Error(id+' '+key+' differs from current official night order: '+mapped);
 }
}
for(const [id,[name,type]] of Object.entries(data.roles)){
 const entry=data.rules.roles[id];if(!entry||data.info[id].hint!==entry.text+(entry.detail?' '+entry.detail:''))throw Error('Role text drift: '+id);
 entry.name=name;entry.type=type;
 const asset=vm.runInContext('portraitForRole('+JSON.stringify(id)+')',ctx);if(asset.startsWith('data:')){entry.portraitData=asset;continue;}
 const portrait=path.join(root,'public',asset);
 if(id!=='drunk')entry.portrait=portrait;
}
for(const script of Object.values(data.scripts))if(script.playerRules)for(const [id,entry] of Object.entries(script.playerRules)){
 Object.assign(entry,{name:data.rules.roles[id].name,type:data.rules.roles[id].type});
 const base=data.rules.roles[id];if(base.portrait)entry.portrait=base.portrait;
}
data.digest=crypto.createHash('sha256').update(JSON.stringify(data.rules)).digest('hex');
const out=path.resolve(root,'../../output/pdf/player-roles-data.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(data,null,2));console.log('PASS: shared role texts and official-script night orders; custom script pinned separately; generated '+out);
