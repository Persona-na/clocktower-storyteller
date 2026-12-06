// UI for the pinned 7–9 player script. Only player-facing messages enter copy cards.
const ASYLUM_TASK_NAMES={minioninfo:'爪牙初始信息',demoninfo:'恶魔初始信息',lunatic_setup:'疯子 · 配置信息',lunatic_attack:'疯子 · 模拟恶魔选择',as_lunatic_report:'疯子选择 · 告知恶魔',as_pixie_gain:'小精灵 · 疯狂与继承裁定',as_pixie_anchor:'小精灵 · 绑定模拟死亡目标',as_doll:'恶魔 · 创造新玩偶',pukka_delayed:'普卡 · 旧目标结算（不唤醒）',notice:'私下通知'};
function asylumTaskHeading(t){
 const title=t.r==='lunatic_attack'?(t.p?.lunaticStory?.form==='pukka'?(S.round===1?'模拟普卡 · 首夜投毒选择':'模拟普卡 · 投毒选择'):'模拟小恶魔 · 杀人选择'):t.r==='pukka'&&S.round===1?'普卡 · 首夜投毒':ASYLUM_TASK_NAMES[t.r]||R[t.r]?.[0]||t.r;
 return (t.p?name(t.p.id)+' · ':'')+title;
}
function asylumAttackHint(t){
 if(t.r==='lunatic_attack')return t.p?.lunaticStory?.form==='pukka'
  ?(S.round===1?'其自认普卡：首夜只收取投毒目标，不结算普卡杀人。':'其自认普卡：收取本夜投毒目标，普卡的杀人对应上一目标。')+'此玩家没有真实普卡能力，本次不会实际投毒或造成死亡；疯子能力有效时，将选择另行告知真恶魔。'
  :'其自认小恶魔：从第二夜起收取杀人目标。本次不会造成死亡；疯子能力有效时，将选择另行告知真恶魔。';
 if(t.r==='pukka'&&S.round===1)return '首夜请选择一名玩家投毒。确认后该玩家立即中毒；首夜没有上一目标，不结算普卡杀人。';
 return '';
}
function asylumPlayerMessage(t,ids,choice){
 if(!choice)return '';
 if(['minioninfo','demoninfo','as_lunatic_report'].includes(t.r))return choice.label;
 if(t.r==='pixie')return `你得知的在场镇民角色是：${choice.label}。`;
 if(t.r==='raven')return `${ids.map(name).join('、')}的角色是：${choice.label}。`;
 if(t.r==='balloonist')return `你今晚得知的玩家是：${choice.label}。`;
 if(t.r==='paperboy')return `你今天公开宣读的新闻是否正确：${choice.label}。`;
 if(t.r==='juggler')return jugglerNightMessage(choice.label);
 if(t.r==='bard')return `你得到的数字是：${choice.label}。`;
 if(t.r==='noble')return `你得知：${choice.label}。`;
 return '';
}
function asylumCopy(text){return navigator.clipboard.writeText(text).then(()=>toast('已复制，请发送后确认执行')).catch(()=>showResult('玩家消息',text,text))}
function asylumSeatList(text){const raw=text.trim();return raw?parseSeats(raw,S.players,raw.split(/[\s,，、]+/).length):[]}
function lunaticSetupPanel(t){
 const v5=isV5(),forms=v5?[t.p.shown]:['imp','pukka'];
 const good=scriptRoles().filter(r=>['t','o'].includes(R[r][1]));
 $('panel').innerHTML=`<small>仅说书人 · 疯子模拟开局</small><h2>${esc(v5?v5Heading(t):asylumTaskHeading(t))}</h2><p>按其所见恶魔提供开局信息。虚假爪牙可留空。</p><label>所见恶魔<select id="lunaticForm">${forms.map(r=>`<option value="${r}" ${t.p.shown===r?'selected':''}>${R[r][0]}</option>`).join('')}</select></label><label>虚假爪牙座位<input id="lunaticMinions" placeholder="例如 2；也可留空"></label><label>额外告知的疯子座位（可留空）<input id="lunaticOthers"></label>${[0,1,2].map(i=>`<label>伪装角色 ${i+1}<select id="lunaticBluff${i}">${good.map((r,j)=>`<option value="${r}" ${i===j?'selected':''}>${R[r][0]}</option>`).join('')}</select></label>`).join('')}${v5?'<label>自定义私发全文（可留空）<textarea id="lunaticCustom"></textarea></label>':''}<button id="lunaticPreview">预览玩家消息</button><article class="message-card"><pre id="lunaticMessage"></pre><button id="lunaticCopy">复制给此玩家</button></article><button id="resolve" class="primary">确认已告知，继续夜序</button>`;
 const values=()=>({form:$('lunaticForm').value,minions:asylumSeatList($('lunaticMinions').value),imaginary:asylumSeatList($('lunaticOthers').value),bluffs:[0,1,2].map(i=>$('lunaticBluff'+i).value)});
 const preview=()=>{const custom=v5&&$('lunaticCustom').value.trim();if(custom){$('lunaticMessage').textContent=custom;return custom}const v=values();if((!v5&&v.minions.length>2)||v.minions.includes(t.p.id)||v.imaginary.includes(t.p.id)||new Set(v.bluffs).size!==3)throw Error('请检查座位与三个不同的伪装');const text=asylumLunaticMessage(v);$('lunaticMessage').textContent=text;return text;};
 $('lunaticPreview').onclick=()=>{try{preview()}catch(e){toast(e.message)}};
 $('lunaticCopy').onclick=()=>{try{asylumCopy(preview())}catch(e){toast(e.message)}};
 $('resolve').onclick=()=>act(()=>{if(v5)return v5Resolve(t,[],undefined,false,preview());const v=values();asylumLunaticSetup(t.p,v.form,v.minions,v.bluffs,v.imaginary)});
}
function asylumNightPanel(t){
 if(t.r==='lunatic_setup'){lunaticSetupPanel(t);return;}
 const internal=['innkeeper','as_pixie_gain','as_pixie_anchor','xaan','martyra','pukka_delayed','as_doll','imp'].includes(t.r),need=asylumTargets(t.r);
 const hint=asylumAttackHint(t)||{xaan:'不唤醒限。确认后按初始外来者人数启用本夜及白天的镇民中毒；死亡和醉毒会影响生效。',martyra:'无需收取选择。检查处决触发；实际死亡后使邪恶角色醉酒。',as_pixie_gain:'仅供说书人：裁定目标死亡之前是否充分疯狂。获得能力不主动通知玩家。',as_pixie_anchor:'提供了不在场的角色信息。选择模拟绑定的玩家；其死亡时可模拟小精灵获得能力。仅供说书人，不告知此编号。',as_doll:'向恶魔说明玩偶能力触发，由恶魔选择一名玩家成为玩偶。阵营保持不变。下拉框仅供说书人核对所见身份。',pukka_delayed:'驱魔只阻止普卡醒来选择。本步骤不唤醒玩家，只结算之前的中毒目标。',notice:t.pending?.text}[t.r]||ROLE_INFO[t.r]?.hint||'只向对应玩家发送下方消息，确认后记录。';
 $('panel').innerHTML=`<small>飞越疯人院Ⅱ · ${S.phase==='day'?'即时裁定':'夜间 SOP'} · 待处理 ${asylumTaskList().length} 步</small><h2>${esc(asylumTaskHeading(t))}</h2><p>${esc(hint)}</p>${t.p&&R[t.r]&&asylumUnreliable(t.p,t.r)?'<div class="notice">当前无有效该能力或醉毒：按所见身份进行表面行动，信息选项允许失真。</div>':''}${need?`<label>${t.r==='pukka'||(t.r==='lunatic_attack'&&t.p?.lunaticStory?.form==='pukka')?'投毒目标座位号':'目标座位号'}<input id="seatInput" placeholder="${need===2?'例如 2,5':'例如 3'}" value="${targets.map(id=>S.players.find(p=>p.id===id)?.seat).join(',')}"></label>`:''}<div id="informationChoices"></div><label>仅说书人备注<textarea id="note"></textarea></label><button id="resolve" class="primary">确认执行并记录</button><ol>${asylumTaskList().map(q=>`<li>${esc(asylumTaskHeading(q))}</li>`).join('')}</ol>`;
 const getIds=()=>need?parseSeats($('seatInput').value,S.players,need,t.p):[];
 const update=()=>{try{
  const ids=getIds();asylumValidateTargets(t,ids);targets=ids;const choices=asylumInformationOptions(t,ids);
  $('informationChoices').innerHTML=choices.length?`<label>${t.r==='innkeeper'?'说书人裁定 · 谁醉酒':internal?'裁定选项（仅说书人）':'可提供的信息'}<select id="infoChoice">${t.r==='innkeeper'?'<option value="">请选择</option>':''}${choices.map(c=>`<option value="${esc(c.value)}">${esc(c.label)}</option>`).join('')}</select></label><p id="choiceReason"></p>${internal?'':'<article class="message-card"><h3>发给此玩家</h3><pre id="playerInformationMessage"></pre><button id="copyPlayerInformation">复制消息</button><small>分发后仍需确认执行。</small></article>'}`:t.r==='notice'?`<article class="message-card"><pre>${esc(t.pending.text)}</pre><button id="copyPlayerInformation">复制通知</button></article>`:'<p>确认后按目标更新场面状态。</p>';
  if(choices.length){const choice=()=>choices.find(c=>c.value===$('infoChoice').value);const draw=()=>{$('choiceReason').textContent=choice()?.reason||'';if(!internal)$('playerInformationMessage').textContent=asylumPlayerMessage(t,ids,choice());};$('infoChoice').onchange=draw;draw();if(!internal)$('copyPlayerInformation').onclick=()=>asylumCopy(asylumPlayerMessage(t,ids,choice()));}
  if(t.r==='notice')$('copyPlayerInformation').onclick=()=>asylumCopy(t.pending.text);
  $('resolve').disabled=false;
 }catch(e){$('informationChoices').innerHTML=`<p class="notice">${esc(e.message)}</p>`;$('resolve').disabled=true;}};
 if(need)$('seatInput').oninput=update;update();
 $('resolve').onclick=()=>act(()=>{const ids=getIds(),choice=asylumInformationOptions(t,ids).find(c=>c.value===$('infoChoice')?.value);asylumResolveNight(t,ids,choice,$('note').value.trim());});
}
function asylumDayGuidance(){
 const lines=['游歌者和杂耍艺人的公开宣称可由任何存活玩家提出；系统按真实能力结算。','送报童：私下提供新闻时记录客观真伪，公开宣读后才会加入下一夜。','小精灵：关注其疯狂表现；目标死亡时会提示裁定，不公开其继承。'];
 if(S.players.some(p=>asylumEffective(p,'snowman')))lines.push('雪人能力生效：今天无处决将使其阵营落败；处决死者也算。');
 if(S.asylum?.mastermind)lines.push('主谋延长对局已触发。不要公开这一状态；额外白天处决谁，谁的阵营落败。');
 return lines;
}
function asylumDayPanel(){
 const pending=asylumTaskList().find(t=>t.pending&&t.r!=='as_doll');if(pending){asylumNightPanel(pending);return;}
 const v=S.currentVote,lead=dayLeader(),actors=S.players.filter(p=>p.alive),news=S.players.filter(p=>p.alive).sort((a,b)=>Number(asylumApparent(b,'paperboy'))-Number(asylumApparent(a,'paperboy')));
 const newsDefault=currentGameEvents().findLast(e=>e.round===S.round&&e.type==='news_prepared')?.payload.actor||news[0]?.id;
 $('panel').innerHTML=`<small>飞越疯人院Ⅱ · 日间工作台</small><h2>讨论与提名</h2><div class="notice">${lead?'当前待处决：'+name(lead.target)+' · '+lead.total+'票':'当前无人待处决'}</div>${v?`<p>正在对${name(v.target)}投票，请在圆桌上依次记录。</p>`:S.executed?'<p>今日处决已经完成，请处理即时裁定后进入下一夜。</p><button id="endday" class="primary">完成白天</button>':`<label>提名者<select id="nom">${opts(p=>p.alive)}</select></label><label>被提名者<select id="target">${opts()}</select></label><button id="nominate">开始提名</button><button id="endday" class="primary">结束白天，处理处决</button>
 <details><summary>游歌者 · 公开选择</summary><label>宣称者<select id="bardActor">${opts(p=>p.alive)}</select></label><label>选择的存活座位（留空代表零人）<input id="bardTargets" placeholder="例如 1,3,5"></label><button id="bardSave">记录公开选择</button></details>
 ${jugglerDayMarkup()}
 <details><summary>送报童 · 私下新闻</summary><p>可为任何存活的宣称者准备新闻，帮助伪装。只有具备真实或模拟送报童能力的玩家会进入夜间信息步骤。</p>${news.length?`<label>玩家<select id="newsActor">${news.map(p=>`<option value="${p.id}" ${p.id===newsDefault?'selected':''}>${name(p.id)}</option>`).join('')}</select></label><label>新闻内容<textarea id="newsText"></textarea></label><label>提供新闻时的客观真伪（不复制）<select id="newsTruth"><option value="true">正确</option><option value="false">错误</option></select></label><button id="newsSave">确认提供新闻</button><div id="newsStatus"></div><button id="newsPublish">确认已公开宣读</button>`:'<p>当前没有能够私访的送报童。</p>'}</details>
 <details><summary>雪人 · 恶魔公开猜测</summary><p>任何存活玩家均可宣称；系统仅对真实恶魔与有效雪人结算，不公开是否猜中。</p><label>宣称者<select id="snowActor">${opts(p=>p.alive)}</select></label><label>猜测对象<select id="snowTarget">${opts()}</select></label><button id="snowSave">记录猜测并显示公开回复</button></details>`}<div id="asylumWard"></div><h3>今日提名</h3>${S.nominations.map(n=>`<p>${name(n.actor)} → ${name(n.target)}：${n.total}票</p>`).join('')}`;
 if($('endday'))$('endday').onclick=()=>act(asylumEndDay);
 if(!v&&!S.executed){
  $('nominate').onclick=()=>act(()=>nominate($('nom').value,$('target').value));
  const player=id=>S.players.find(p=>p.id===$(id).value);
  $('bardSave').onclick=()=>act(()=>asylumBard(player('bardActor'),asylumSeatList($('bardTargets').value)));
  bindJugglerDay();
  $('snowSave').onclick=()=>act(()=>asylumSnowGuess(player('snowActor'),player('snowTarget')));
  if(news.length){const update=()=>{const p=player('newsActor'),today=p.news?.round===S.round;$('newsSave').disabled=today;$('newsPublish').disabled=!today||p.news.public;$('newsStatus').textContent=today?(p.news.public?'已公开宣读：':'待公开宣读：')+p.news.text:'今天尚未提供新闻';};$('newsActor').onchange=update;update();$('newsSave').onclick=()=>act(()=>asylumSaveNews(player('newsActor'),$('newsText').value,$('newsTruth').value==='true'));$('newsPublish').onclick=()=>act(()=>asylumPublishNews(player('newsActor')));}
 }
 asylumWardPanel();
}
function asylumWardPanel(){
 const root=$('asylumWard');if(!root)return;const recipients=S.players.filter(p=>R[p.role][1]==='m'||isDemon(p)||asylumLunatic(p));
 root.innerHTML=`<details><summary>病房监控 · 额外私下消息</summary><p>仅限疯子相关信息。下方只复制消息正文；不会附带接收者的真实角色。</p><label>接收者<select id="wardRecipient">${recipients.map(p=>`<option value="${p.id}">${name(p.id)} · ${R[p.role][0]}</option>`).join('')}</select></label><label>消息正文<textarea id="wardText"></textarea></label><button id="wardCopy">复制正文</button><button id="wardSend">确认已告知并记录</button></details>`;
 $('wardCopy').onclick=()=>asylumCopy($('wardText').value.trim());$('wardSend').onclick=()=>act(()=>asylumWard(S.players.find(p=>p.id===$('wardRecipient').value),$('wardText').value));
}
function asylumAppendTools(){
 if(!isAsylum()||S.phase==='ended')return;
 if(S.phase==='night'){$('panel').insertAdjacentHTML('beforeend','<div id="asylumWard"></div>');asylumWardPanel();}
 const label=r=>ASYLUM_TASK_NAMES[r]||R[r]?.[0]||r;
 $('storytellerGuide').insertAdjacentHTML('beforeend',`<details><summary>本剧本角色规则与夜序</summary><p>飞越疯人院Ⅱ v1.1.1 · 7—9人</p><p>首夜：${SCRIPTS.asylum.first.map(label).join(' → ')}</p><p>其他夜晚：${SCRIPTS.asylum.other.map(label).join(' → ')}</p><p>夜序只显示需要执行的在场能力；死亡触发、换角通知优先处理。限、殉教少女、普卡延迟结算不需要收取玩家选择。</p>${scriptRoles().map(r=>`<details><summary>${R[r][0]}</summary><p>${esc(PLAYER_RULES.roles[r].text)}</p><p>${esc(PLAYER_RULES.roles[r].detail||'')}</p></details>`).join('')}<p>雪人＋隐士的本地裁定：恶魔首次公开猜测同时消耗两份尚未使用的雪人猜测机会；醉毒时猜测仍消耗次数。作者完整手册链接失效，此共存边界尚未获得作者明确确认，开局前应向玩家说明。</p><p>病房监控：${esc(SCRIPTS.asylum.fabled[0].text)}</p><p>相克：普卡杀死玩偶仍可触发玩偶转移。</p></details>`);
}
