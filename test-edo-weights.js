const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});
for(const f of ['catalog','rules','edo'])vm.runInContext(fs.readFileSync(__dirname+'/public/'+f+'.js','utf8'),ctx);
const {edoSetupWeight:weight,edoSetup,edoError}=ctx;
function check(names,w,n=10){
 const bag=names.split(' ');
 while(bag.length<n)bag.push('neutral'+bag.length);
 assert(Math.abs(weight(bag)-w)<1e-9,names);
 assert.equal(weight(bag),weight(bag.reverse()));
}
check('geisha kusushi onmyoji',.3);
check('hokumen hanabi puppeteerJP',.4);
check('hokumen hanabi puppeteerJP',1,11);
check('miko daimyo kaji',.35);
for(const id of ['shuten','rokuro','kagutsu','tsuki'])check('miko daimyo kaji '+id,1);
check('orochi hanabi geisha',.5);
check('orochi hanabi geisha rokuro',1);
check('hyaku tengu',.2);
check('hyaku tengu izanagi izanami',.08,9);
check('hyaku tengu izanagi izanami',.4,11);
check('geisha kusushi onmyoji hokumen hanabi puppeteerJP miko daimyo kaji',.05);
let seed=231;
const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
for(let n=9;n<=15;n++){
 const counts={orochi:0,hannya:0,tengu:0};
 for(let i=0;i<6000;i++){
  const {players}=edoSetup(n,rng);
  assert.equal(edoError(players),'');
  counts[players.find(p=>Object.hasOwn(counts,p.role)).role]++;
 }
 console.log(n,counts);
 for(const v of Object.values(counts))assert(Math.abs(v-2000)<150);
}
