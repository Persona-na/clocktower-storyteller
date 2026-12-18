const R={washerwoman:['洗衣妇','t'],librarian:['图书管理员','t'],investigator:['调查员','t'],chef:['厨师','t'],empath:['共情者','t'],fortune:['占卜师','t'],undertaker:['送葬者','t'],monk:['僧侣','t'],raven:['守鸦人','t'],virgin:['纯洁者','t'],slayer:['猎手','t'],soldier:['士兵','t'],mayor:['镇长','t'],butler:['管家','o'],drunk:['酒鬼','o'],recluse:['隐士','o'],saint:['圣徒','o'],poisoner:['投毒者','m'],spy:['间谍','m'],scarlet:['猩红女郎','m'],baron:['男爵','m'],imp:['小恶魔','d']};
const TB_ROLES=Object.keys(R);
Object.assign(R,{"clockmaker": ["钟表匠", "t"], "dreamer": ["筑梦师", "t"], "snakecharmer": ["舞蛇人", "t"], "mathematician": ["数学家", "t"], "flowergirl": ["卖花女孩", "t"], "towncrier": ["城镇公告员", "t"], "oracle": ["神谕者", "t"], "savant": ["博学者", "t"], "seamstress": ["女裁缝", "t"], "philosopher": ["哲学家", "t"], "artist": ["艺术家", "t"], "juggler": ["杂耍艺人", "t"], "sage": ["贤者", "t"], "mutant": ["畸形秀演员", "o"], "sweetheart": ["心上人", "o"], "barber": ["理发师", "o"], "klutz": ["呆瓜", "o"], "eviltwin": ["镜像双子", "m"], "witch": ["女巫", "m"], "cerenovus": ["洗脑师", "m"], "pithag": ["麻脸巫婆", "m"], "fanggu": ["方古", "d"], "vigormortis": ["亡骨魔", "d"], "nodashii": ["诺达鲺", "d"], "vortox": ["涡流", "d"]});
const SV_ROLES=["clockmaker", "dreamer", "snakecharmer", "mathematician", "flowergirl", "towncrier", "oracle", "savant", "seamstress", "philosopher", "artist", "juggler", "sage", "mutant", "sweetheart", "barber", "klutz", "eviltwin", "witch", "cerenovus", "pithag", "fanggu", "vigormortis", "nodashii", "vortox"];
const SCRIPTS={tb:{name:"灾祸滋生",roles:TB_ROLES,first:["evilinfo","poisoner","washerwoman","librarian","investigator","chef","empath","fortune","butler","spy"],other:["poisoner","monk","imp","raven","empath","fortune","undertaker","butler","spy"]},sv:{name:"梦殒春宵",roles:SV_ROLES,first:["philosopher", "evilinfo", "snakecharmer", "eviltwin", "witch", "cerenovus", "clockmaker", "dreamer", "seamstress", "mathematician"],other:["philosopher", "snakecharmer", "witch", "cerenovus", "pithag", "fanggu", "nodashii", "vortox", "vigormortis", "barber", "sweetheart", "sage", "dreamer", "flowergirl", "towncrier", "oracle", "seamstress", "juggler", "mathematician"]}};
const ROLE_INFO={
  "clockmaker": {
    "glyph": "◷",
    "source": "https://wiki.bloodontheclocktower.com/Clockmaker"
  },
  "dreamer": {
    "glyph": "☾",
    "source": "https://wiki.bloodontheclocktower.com/Dreamer"
  },
  "snakecharmer": {
    "glyph": "♧",
    "source": "https://wiki.bloodontheclocktower.com/Snake_Charmer"
  },
  "mathematician": {
    "glyph": "∑",
    "source": "https://wiki.bloodontheclocktower.com/Mathematician"
  },
  "flowergirl": {
    "glyph": "❀",
    "source": "https://wiki.bloodontheclocktower.com/Flowergirl"
  },
  "towncrier": {
    "glyph": "♬",
    "source": "https://wiki.bloodontheclocktower.com/Town_Crier"
  },
  "oracle": {
    "glyph": "✧",
    "source": "https://wiki.bloodontheclocktower.com/Oracle"
  },
  "savant": {
    "glyph": "✎",
    "source": "https://wiki.bloodontheclocktower.com/Savant"
  },
  "seamstress": {
    "glyph": "✂",
    "source": "https://wiki.bloodontheclocktower.com/Seamstress"
  },
  "philosopher": {
    "glyph": "Φ",
    "source": "https://wiki.bloodontheclocktower.com/Philosopher"
  },
  "artist": {
    "glyph": "♢",
    "source": "https://wiki.bloodontheclocktower.com/Artist"
  },
  "juggler": {
    "glyph": "✥",
    "source": "https://wiki.bloodontheclocktower.com/Juggler"
  },
  "sage": {
    "glyph": "✶",
    "source": "https://wiki.bloodontheclocktower.com/Sage"
  },
  "mutant": {
    "glyph": "◇",
    "source": "https://wiki.bloodontheclocktower.com/Mutant"
  },
  "sweetheart": {
    "glyph": "♡",
    "source": "https://wiki.bloodontheclocktower.com/Sweetheart"
  },
  "barber": {
    "glyph": "⚒",
    "source": "https://wiki.bloodontheclocktower.com/Barber"
  },
  "klutz": {
    "glyph": "♙",
    "source": "https://wiki.bloodontheclocktower.com/Klutz"
  },
  "eviltwin": {
    "glyph": "♊",
    "source": "https://wiki.bloodontheclocktower.com/Evil_Twin"
  },
  "witch": {
    "glyph": "☽",
    "source": "https://wiki.bloodontheclocktower.com/Witch"
  },
  "cerenovus": {
    "glyph": "◉",
    "source": "https://wiki.bloodontheclocktower.com/Cerenovus"
  },
  "pithag": {
    "glyph": "⚗",
    "source": "https://wiki.bloodontheclocktower.com/Pit-Hag"
  },
  "fanggu": {
    "glyph": "♜",
    "source": "https://wiki.bloodontheclocktower.com/Fang_Gu"
  },
  "vigormortis": {
    "glyph": "☠",
    "source": "https://wiki.bloodontheclocktower.com/Vigormortis"
  },
  "nodashii": {
    "glyph": "≈",
    "source": "https://wiki.bloodontheclocktower.com/No_Dashii"
  },
  "vortox": {
    "glyph": "◎",
    "source": "https://wiki.bloodontheclocktower.com/Vortox"
  }
};
function scriptId(){return S?.script||"tb"}
function scriptRoles(id=scriptId()){return SCRIPTS[id].roles}
function hasAbility(p,r){return !!p&&(p.role===r||p.gained===r||p.v5ExtraAbility===r||(p.role==='hermit'&&['lunatic','snowman'].includes(r)))}
function isDemon(p){return R[p.role]?.[1]==="d"}

function abilityUsed(p,r){return (p.gained===r||p.v5ExtraAbility===r||(p.role==='cannibal'&&r!=='cannibal'))?!!p.gainedUsed:!!p.used}
function spendAbility(p,r){if(p.gained===r||p.v5ExtraAbility===r||(p.role==='cannibal'&&r!=='cannibal'))p.gainedUsed=true;else p.used=true}

function portraitPath(p,script=scriptId()){const art=portraitForRole(role(p),script);return typeof location!=='undefined'&&location.pathname==='/host'?art.replace(/^portraits\/(.*)\.(?:png|webp)$/,'seat-art/$1.webp'):art}

// Shared player-facing rules: UI and exported boards use exactly this text.
const PLAYER_RULES={
  "version": "2026-11-06-r2",
  "checked": "2026-11-06",
  "scope": "7—15人，单一基础剧本，无旅行者、传奇角色及自定义混合角色",
  "roles": {
    "washerwoman": {
      "text": "开始时，得知两名玩家与一个镇民角色：其中一人是该角色。",
      "detail": "",
      "timing": "首夜",
      "source": "https://wiki.bloodontheclocktower.com/Washerwoman"
    },
    "librarian": {
      "text": "开始时，得知两名玩家与一个外来者角色：其中一人是该角色；或得知没有外来者在场。",
      "detail": "",
      "timing": "首夜",
      "source": "https://wiki.bloodontheclocktower.com/Librarian"
    },
    "investigator": {
      "text": "开始时，得知两名玩家与一个爪牙角色：其中一人是该角色。",
      "detail": "",
      "timing": "首夜",
      "source": "https://wiki.bloodontheclocktower.com/Investigator"
    },
    "chef": {
      "text": "开始时，得知相邻而坐的邪恶玩家共有多少对。",
      "detail": "三名邪恶连续相邻算两对，首尾座位也相邻。",
      "timing": "首夜",
      "source": "https://wiki.bloodontheclocktower.com/Chef"
    },
    "empath": {
      "text": "每晚，得知与你相邻的两名存活玩家中，有几人是邪恶的。",
      "detail": "寻找邻座时跳过死者。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Empath"
    },
    "fortune": {
      "text": "每晚选择两名玩家，得知其中是否有恶魔。有一名善良玩家始终被你的能力当作恶魔。",
      "detail": "可选择自己或死者；两名目标须不同。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Fortune_Teller"
    },
    "undertaker": {
      "text": "每晚*，得知今天白天死于处决的玩家是什么角色。",
      "detail": "无人因处决死亡时，不获得角色信息。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Undertaker"
    },
    "monk": {
      "text": "每晚*选择自己以外的一名玩家：今晚他免受恶魔能力的伤害。",
      "detail": "",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Monk"
    },
    "raven": {
      "text": "如果你在夜晚死亡，会被唤醒并选择一名玩家，得知他的角色。",
      "detail": "仅在死亡当夜行动，可选择死者；不限于恶魔直接击杀。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Ravenkeeper"
    },
    "virgin": {
      "text": "你首次被提名时，若提名者是镇民，他立即被处决。",
      "detail": "首次提名即消耗机会；触发后无需投票，结束白天。",
      "timing": "首次提名",
      "source": "https://wiki.bloodontheclocktower.com/Virgin"
    },
    "slayer": {
      "text": "每局限一次，白天公开选择一名玩家：若他是恶魔，他死亡。",
      "detail": "醉毒时使用也消耗机会；未击杀不会返还。",
      "timing": "日间·一次",
      "source": "https://wiki.bloodontheclocktower.com/Slayer"
    },
    "soldier": {
      "text": "你免受恶魔能力的伤害。",
      "detail": "仍可被处决；醉酒或中毒时此防护失效。",
      "timing": "持续",
      "source": "https://wiki.bloodontheclocktower.com/Soldier"
    },
    "mayor": {
      "text": "白天结束时，若仅三人存活且今天无人被处决，你的阵营获胜。你夜晚将死时，可能由另一人代死。",
      "detail": "是否转移及替代目标由说书人决定。",
      "timing": "持续",
      "source": "https://wiki.bloodontheclocktower.com/Mayor"
    },
    "butler": {
      "text": "每晚选择自己以外的一名玩家：明天只有他也投票时，你才能投票。",
      "detail": "由你遵守投票限制；主人举手或其赞成票已计入时才可投票。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Butler"
    },
    "drunk": {
      "text": "你不知道自己是酒鬼，以为自己是一个镇民，但实际上不是。",
      "detail": "你没有所见镇民的能力；仍按该镇民的方式行动和接收信息。",
      "timing": "被动",
      "source": "https://wiki.bloodontheclocktower.com/Drunk"
    },
    "recluse": {
      "text": "你可能被当作邪恶阵营、爪牙角色或恶魔角色，即使你已经死亡。",
      "detail": "这是错误识别，不会因此实际改变角色或阵营。",
      "timing": "被动",
      "source": "https://wiki.bloodontheclocktower.com/Recluse"
    },
    "saint": {
      "text": "如果你因处决而死亡，你的阵营落败。",
      "detail": "被恶魔杀死等其他死因不会触发。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Saint"
    },
    "poisoner": {
      "text": "每晚选择一名玩家：他在今晚和明天白天中毒。",
      "detail": "中毒者能力失效，获得的信息可真可假。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Poisoner"
    },
    "spy": {
      "text": "每晚查看魔典。你可能被当作善良阵营、镇民或外来者，即使已经死亡。",
      "detail": "魔典包含全场角色与状态；死后通常不能继续查看。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Spy"
    },
    "scarlet": {
      "text": "恶魔死亡时，若死亡前至少五名玩家存活，你变成那个恶魔。",
      "detail": "五人包括即将死亡的恶魔；你须存活且能力有效。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Scarlet_Woman"
    },
    "baron": {
      "text": "初始配置增加两名外来者，并相应减少两名镇民。",
      "detail": "只改变初始配置；你死亡不会恢复原配置。",
      "timing": "设置",
      "source": "https://wiki.bloodontheclocktower.com/Baron"
    },
    "imp": {
      "text": "每晚*选择一名玩家：他死亡。若你以此能力杀死自己，一名存活爪牙变成小恶魔。",
      "detail": "新小恶魔当晚不再攻击。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Imp"
    },
    "clockmaker": {
      "text": "开始时，得知恶魔到最近爪牙的座位距离。",
      "detail": "按圆桌较短方向数座位，距离不跳过死者。",
      "timing": "开始时",
      "source": "https://wiki.bloodontheclocktower.com/Clockmaker"
    },
    "dreamer": {
      "text": "每晚选择自己以外的一名玩家：得知一个善良角色和一个邪恶角色，其中一个是他的角色。",
      "detail": "可选择死者。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Dreamer"
    },
    "snakecharmer": {
      "text": "每晚选择一名存活玩家：若他是恶魔，你与他交换角色及阵营，原恶魔随后中毒。",
      "detail": "交换当晚新舞蛇人不再选择；该中毒不随原舞蛇人死亡而结束，但此玩家再次换角时解除。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Snake_Charmer"
    },
    "mathematician": {
      "text": "每晚得知：自上个黎明起，能力因其他角色能力而未正常生效的玩家共有多少名。",
      "detail": "不计自身，每人至多一次；醉毒但结果正确不计。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Mathematician"
    },
    "flowergirl": {
      "text": "每晚*得知：今天白天是否有恶魔投过赞成票。",
      "detail": "按投票发生时的角色判断；不是询问恶魔是否被投票。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Flowergirl"
    },
    "towncrier": {
      "text": "每晚*得知：今天白天是否有爪牙发起过提名。",
      "detail": "按发起提名时的角色判断，不是被提名者的角色。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Town_Crier"
    },
    "oracle": {
      "text": "每晚*得知：当前所有死亡玩家中，有多少人属于邪恶阵营。",
      "detail": "统计的是当前阵营，不是仅统计昨晚死者。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Oracle"
    },
    "savant": {
      "text": "每天可私下拜访说书人，获得两条信息：一真一假。",
      "detail": "两条都要听取；哪条为真不会另行告知。",
      "timing": "每天",
      "source": "https://wiki.bloodontheclocktower.com/Savant"
    },
    "seamstress": {
      "text": "每局限一次，夜晚选择自己以外的两名不同玩家，得知他们是否属于同一阵营。",
      "detail": "可选择死者；可以暂不使用。",
      "timing": "夜间·一次",
      "source": "https://wiki.bloodontheclocktower.com/Seamstress"
    },
    "philosopher": {
      "text": "每局限一次，夜晚选择一个善良角色并获得其能力；若该角色在场，他醉酒。",
      "detail": "你仍是哲学家；若取得舞蛇人能力后与恶魔交换，原恶魔变成中毒的哲学家。",
      "timing": "夜间·一次",
      "source": "https://wiki.bloodontheclocktower.com/Philosopher"
    },
    "artist": {
      "text": "每局限一次，白天私下向说书人提出一个是非问题，并得到回答。",
      "detail": "正常回答为“是”“否”或“不知道”。",
      "timing": "日间·一次",
      "source": "https://wiki.bloodontheclocktower.com/Artist"
    },
    "juggler": {
      "text": "在获得该能力后的首个白天，公开猜测最多五组玩家及角色；当晚得知猜对几组。",
      "detail": "可重复玩家或角色，按猜测时的角色判断。",
      "timing": "首个白天",
      "source": "https://wiki.bloodontheclocktower.com/Juggler"
    },
    "sage": {
      "text": "如果恶魔杀死了你，当晚得知两名玩家，其中一人是杀死你的恶魔。",
      "detail": "其他死因不触发。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Sage"
    },
    "mutant": {
      "text": "若你疯狂地使人相信自己是外来者，你可能被处决。",
      "detail": "疯狂指努力让他人相信某事，具体言行由说书人裁定。",
      "timing": "疯狂",
      "source": "https://wiki.bloodontheclocktower.com/Mutant"
    },
    "sweetheart": {
      "text": "你死亡时，一名玩家从此醉酒。",
      "detail": "醉酒目标由说书人选择；此能力在你死亡后仍有效。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Sweetheart"
    },
    "barber": {
      "text": "若你在今天或今晚死亡，恶魔今晚可选择两名玩家交换角色，不能选择另一名恶魔。",
      "detail": "可选择死者或恶魔自己；交换不改变阵营，也可放弃交换。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Barber"
    },
    "klutz": {
      "text": "当你得知自己死亡时，公开选择一名存活玩家：若他邪恶，你的阵营落败。",
      "detail": "夜间死亡通常在黎明得知后公开选择。",
      "timing": "触发",
      "source": "https://wiki.bloodontheclocktower.com/Klutz"
    },
    "eviltwin": {
      "text": "你与一名对立阵营玩家互知彼此角色；善良双子被处决则邪恶获胜；双方存活时善良无法获胜。",
      "detail": "善良双子保留自己的角色，不会获得镜像双子的角色。",
      "timing": "持续",
      "source": "https://wiki.bloodontheclocktower.com/Evil_Twin"
    },
    "witch": {
      "text": "每晚选择一名玩家：若他明天发起提名，他死亡。仅三人存活时，你失去此能力。",
      "detail": "诅咒致死不算处决，该次提名仍有效。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Witch"
    },
    "cerenovus": {
      "text": "每晚选择一名玩家和一个善良角色：他须在明天白天及随后夜晚疯狂地使人相信自己是该角色，否则可能被处决。",
      "detail": "可选择死者；疯狂不会改变真实角色。",
      "timing": "每夜",
      "source": "https://wiki.bloodontheclocktower.com/Cerenovus"
    },
    "pithag": {
      "text": "每晚*选择一名玩家和一个角色：若该角色不在场，他变成该角色。若创造恶魔，今晚死亡由说书人决定。",
      "detail": "在场含死亡玩家；换角不改阵营。创造恶魔时可阻止恶魔攻击，额外死亡由巫婆造成。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Pit-Hag"
    },
    "fanggu": {
      "text": "每晚*选择一名玩家：他死亡。全局首次因此杀死外来者时，改为他成为邪恶方古，你代死。[外来者+1]",
      "detail": "转化全局仅一次；新方古不补发初始邪恶信息。目标未死亡，不触发其死亡能力。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Fang_Gu"
    },
    "vigormortis": {
      "text": "每晚*选择一名玩家：他死亡。被你杀死的爪牙保留能力，并使其一名最近镇民邻座中毒。[外来者-1]",
      "detail": "中毒侧由说书人选择，含死亡镇民；中毒来自亡骨魔，不因死爪牙自身醉毒而解除。初始外来者最低零。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Vigormortis"
    },
    "nodashii": {
      "text": "每晚*选择一名玩家：他死亡。你顺、逆时针方向最近的两名镇民中毒。",
      "detail": "寻找镇民时跳过其他类型，包含死亡镇民；换角或恶魔换位时立即重算。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/No_Dashii"
    },
    "vortox": {
      "text": "每晚*选择一名玩家：他死亡。镇民能力获得的信息必须为假；白天无人被处决则邪恶获胜。",
      "detail": "醉毒镇民也须获假信息；处决死者也算处决。",
      "timing": "每夜*",
      "source": "https://wiki.bloodontheclocktower.com/Vortox"
    }
  }
};
// Curated scripts keep their published role lists; player counts are enforced at setup.
Object.assign(R, {chambermaid:['侍女','t'], noble:['贵族','t'], cannibal:['食人族','t'], marionette:['提线木偶','m']});
Object.assign(SCRIPTS.tb, {min:6,max:15,description:'经典信息推理；6人使用小局规则。'});
Object.assign(SCRIPTS.sv, {min:7,max:15,description:'疯狂、换角与多种恶魔，适合熟悉基础规则的玩家。'});
Object.assign(SCRIPTS, {
 ngj:{name:'No Greater Joy',subtitle:'6人快局',min:6,max:6,expanded:true,author:'Steven Medway',version:'1.0.0',source:'https://bloodontheclocktower.com/pages/teensyville-no-greater-joy',description:'信息来得快，侍女核对谁在夜里醒来，适合连续玩几局。6人不互认，不发恶魔伪装；男爵最多加入剧本内的两名外来者。',roles:['clockmaker','investigator','empath','chambermaid','artist','sage','drunk','klutz','scarlet','baron','imp'],first:['investigator','empath','clockmaker','chambermaid'],other:['imp','sage','empath','chambermaid']},
 strings:{name:'Strings Pulling',subtitle:'提线疑云 · 7—10人',min:7,max:10,expanded:true,author:'Ben Burns',version:'1.0.0',source:'https://www.botcscripts.com/script/840',description:'灾祸滋生加入提线木偶：你可能自以为善良，却是恶魔邻座的爪牙。适合熟悉基础角色的玩家。',roles:[...TB_ROLES,'marionette'],first:['evilinfo','marionette','poisoner','washerwoman','librarian','investigator','chef','empath','fortune','butler','spy'],other:[...SCRIPTS.tb.other]},
 pies:{name:'Pies Baking',subtitle:'处决与继承 · 7—10人',min:7,max:10,expanded:true,author:'Ryback / emma / Mullibok',version:'0.1.0',source:'https://www.botcscripts.com/script/1774/0.1.0',description:'提线木偶制造身份疑云；贵族得知三人中恰一人邪恶，食人族继承死于处决者的能力。适合喜欢讨论与反转的熟人团。',roles:TB_ROLES.map(r=>r==='investigator'?'noble':r==='undertaker'?'cannibal':r).concat('marionette'),first:['evilinfo','marionette','poisoner','washerwoman','librarian','chef','empath','fortune','butler','noble','spy'],other:SCRIPTS.tb.other.filter(r=>r!=='undertaker')}
});
Object.assign(PLAYER_RULES.roles, {
 chambermaid:{text:'每晚选择自己以外的两名存活玩家，得知其中几人今晚因自己的能力而醒来。',detail:'醉毒仍被唤醒的玩家也计入；邪恶互认、身份通知和因他人能力醒来不计。选中死者须重选。',timing:'每夜',source:'https://wiki.bloodontheclocktower.com/Chambermaid'},
 noble:{text:'开始时，得知三名玩家，其中恰好一人是邪恶阵营。',detail:'允许间谍、隐士的合法错误识别；中途获得能力时也会得到信息。',timing:'开始时',source:'https://wiki.bloodontheclocktower.com/Noble'},
 cannibal:{text:'你拥有最近一名死于处决的玩家的能力；若他邪恶，你中毒，直到一名善良玩家死于处决。',detail:'通常不会被告知获得了什么能力。处决死者或处决未致死不更新能力。食人族获得管家能力时会被告知此事。',timing:'持续',source:'https://wiki.bloodontheclocktower.com/Cannibal'},
 marionette:{text:'你以为自己是一个善良角色，但实际上不是。恶魔知道你是谁。[你与恶魔相邻]',detail:'你是邪恶爪牙，没有所见善良角色的能力；首夜不参与爪牙互认，其他爪牙也不会获知你。',timing:'设置／持续',source:'https://wiki.bloodontheclocktower.com/Marionette'}
});
PLAYER_RULES.version='2026-11-13-r3';
PLAYER_RULES.scope='所列剧本与人数范围；不含旅行者。6人使用小局规则。';
function isAsylum(id=scriptId()){return id==='asylum'}
function isExpandedScript(id=scriptId()){return !!SCRIPTS[id]?.expanded}
function setupRangeError(n,id){const s=SCRIPTS[id];return !s||!Number.isInteger(n)||n<s.min||n>s.max?`请选择${s?.name||'有效剧本'}支持的人数（${s?s.min===s.max?s.min:s.min+'—'+s.max:'6—15'}人，不含说书人）`:''}
function apparentAbility(p,r){return hasAbility(p,r)||(['drunk','marionette'].includes(p.role)&&p.shown===r)||(p.role==='cannibal'&&p.gained==='drunk'&&p.cannibalShown===r)}
const V5_PORTRAITS=new Set(["sailor","alchemist","cannibal","lunatic","politician","devilsadvocate","psychopath","goblin","huntsman","tealady","poppygrower","damsel","fearmonger","lleech"]);
const oasisArtGroups={
 noble:'expanded-v1',cannibal:'hengxing-square',huntsman:'hengxing-square',poppygrower:'hengxing-square',
 damsel:'hengxing-square',psychopath:'hengxing-square',poisoner:'reviewed-v1',snakecharmer:'sv-reviewed-v1',
 savant:'sv-reviewed-v1',barber:'sv-reviewed-v1',pithag:'sv-reviewed-v1',vigormortis:'sv-reviewed-v1'
};
function portraitForRole(r,script=''){
 if(script==='edo'&&SCRIPTS.edo?.roles.includes(r))return 'edo-art/'+r+'.webp';
 if(script==='oasis'&&SCRIPTS.oasis.roles.includes(r)){
   if(r==='drunk')return 'oasis-icons/drunk.webp';
   return oasisArtGroups[r]?'portraits/'+oasisArtGroups[r]+'/'+r+'.png':'portraits/oasis/'+r+'.webp';
 }
 if(script==='asylum'&&r==='balloonist')return 'portraits/oasis/balloonist.webp';
 if(script==='sword'&&SCRIPTS.sword?.roles.includes(r))return `portraits/sword-anime/${r}.png`;if(['general','goon'].includes(r)||script==='hengxing'&&SCRIPTS.hengxing.roles.includes(r))return `portraits/hengxing-square/${r}.png`;if(Object.hasOwn(V5_NEW_ROLES,r))return asylumRoleToken(r,'V5.0.0');if(ASYLUM_NEW_ROLES.includes(r))return asylumRoleToken(r);return ['chambermaid','noble','cannibal','marionette'].includes(r)?`portraits/expanded-v1/${r}.png`:`portraits/${TB_ROLES.includes(r)?'reviewed-v1':'sv-reviewed-v1'}/${r}.png`}

// Pinned author script: 飞越疯人院Ⅱ v1.1.1, published 2025-09-12.
const ASYLUM_NEW_ROLES=["pixie", "paperboy", "bard", "balloonist", "exorcist", "innkeeper", "martyra", "magician", "lunatic", "snowman", "hermit", "doll", "mastermind", "xaan", "pukka"];
Object.assign(R,{"pixie": ["小精灵", "t"], "paperboy": ["送报童", "t"], "bard": ["游歌者", "t"], "balloonist": ["气球驾驶员", "t"], "exorcist": ["驱魔人", "t"], "innkeeper": ["旅店老板", "t"], "martyra": ["殉教少女", "t"], "magician": ["魔术师", "t"], "lunatic": ["疯子", "o"], "snowman": ["雪人", "o"], "hermit": ["隐士（Hermit）", "o"], "doll": ["玩偶", "m"], "mastermind": ["主谋", "m"], "xaan": ["限", "m"], "pukka": ["普卡", "d"]});
SCRIPTS.asylum={"name": "飞越疯人院Ⅱ", "subtitle": "v1.1.1 · 真假恶魔 · 7—9人", "version": "1.1.1", "min": 7, "max": 9, "author": "太一", "source": "https://www.bilibili.com/opus/1079295693500186626", "description": "疯子、玩偶和主谋制造真假恶魔与平安夜谜题。含病房监控，适合熟人局；控场分析暂不启用。", "roles": ["juggler", "pixie", "noble", "paperboy", "bard", "balloonist", "exorcist", "innkeeper", "raven", "martyra", "magician", "lunatic", "snowman", "hermit", "doll", "mastermind", "xaan", "imp", "pukka"], "first": ["minioninfo", "lunatic", "demoninfo", "xaan", "pukka", "pixie", "noble", "balloonist"], "other": ["martyra", "xaan", "innkeeper", "exorcist", "lunatic", "imp", "pukka", "doll", "raven", "bard", "juggler", "paperboy", "balloonist"], "fabled": [{"name": "病房监控", "text": "说书人可向恶魔及爪牙透露关于疯子的信息；疯子也可能得知其他玩家是疯子。"}]};
Object.assign(PLAYER_RULES.roles,{
  "pixie": {
    "text": "在你的首个夜晚，你会得知一个在场的镇民角色。如果你“疯狂”地证明你是该角色，当他死亡时你获得该角色的能力。",
    "detail": "由说书人在对应玩家死亡时裁定此前的疯狂是否充分；获得能力通常不通知身份。小精灵本人的角色不改变。",
    "timing": "开始时",
    "source": "https://wiki.bloodontheclocktower.com/Pixie"
  },
  "paperboy": {
    "text": "每个白天，你可以私下询问说书人以得知一条“新闻”，如果你公开宣读了该“新闻”，当天晚上你会得知它是否正确。",
    "detail": "新闻真伪以白天提供时为准。必须记录已公开宣读，当晚才给“是/否”；醉毒时可给错误答案。",
    "timing": "每夜*",
    "source": "https://wiki.biligame.com/jbzlbwgwjcygf/送报童"
  },
  "bard": {
    "text": "每个白天，你可以公开选择任意名存活玩家：其中的镇民会醉酒直到你再次选择。当晚你会得知正因你醉酒的人数。",
    "detail": "每天至多公开选择一次。醉毒时也记录所选镇民，恢复后这些镇民立即醉酒；目标变为非镇民则解除，目标死亡不解除。选自己会自醉，其他目标不受影响。",
    "timing": "每夜*",
    "source": "https://wiki.biligame.com/jbzlbwgwjcygf/游歌者"
  },
  "balloonist": {
    "text": "每个夜晚，你会得知一名与上个夜晚得知的玩家角色类型不同的玩家。[+0~1外来者]",
    "detail": "只得知编号，不得知类型。与上次实际告知的玩家比较；醉毒可能打断类型限制，恢复后仍以上次玩家为基准。",
    "timing": "每夜",
    "source": "https://wiki.bloodontheclocktower.com/Balloonist"
  },
  "exorcist": {
    "text": "每个夜晚*，你要选择一名玩家（与上个夜晚不同）：如果你选中了恶魔，他会得知你是驱魔人，但他当晚不会因其自身能力而被唤醒。",
    "detail": "不阻止普卡上一目标的延迟死亡。连续两夜不能选同一人；选中恶魔时须私下通知恶魔驱魔人是谁。",
    "timing": "每夜*",
    "source": "https://wiki.bloodontheclocktower.com/Exorcist"
  },
  "innkeeper": {
    "text": "每个夜晚*，你要选择两名玩家：他们当晚不会死亡，但其中一人会醉酒到下个黄昏。",
    "detail": "可选自己或死者。说书人决定其中谁醉酒；若自己醉酒，两人的保护均失效。保护在黎明结束，醉酒在黄昏结束。",
    "timing": "每夜*",
    "source": "https://wiki.bloodontheclocktower.com/Innkeeper"
  },
  "martyra": {
    "text": "如果爪牙死于处决，当晚你会死亡，随后所有邪恶角色醉酒直到明天黄昏。",
    "detail": "按 v1.1.1 作者夜序在其他夜晚最先结算。爪牙死于处决时须清醒健康才记录触发；夜间也须能力有效并实际因自身能力死亡，才使恶魔、爪牙角色醉酒。",
    "timing": "每夜*",
    "source": "https://wiki.biligame.com/jbzlbwgwjcygf/殉教少女"
  },
  "magician": {
    "text": "恶魔会以为你是爪牙。爪牙会以为你是恶魔。",
    "detail": "首夜向恶魔的爪牙名单加入魔术师，向爪牙展示恶魔与魔术师两人；魔术师本人不获知这些信息。",
    "timing": "持续／日间",
    "source": "https://wiki.bloodontheclocktower.com/Magician"
  },
  "lunatic": {
    "text": "你以为你是一个恶魔，但其实你不是。恶魔知道你是疯子以及你在每个夜晚选择了哪些玩家。",
    "detail": "所见恶魔可与真实恶魔不同。模拟攻击不致死、不投毒。真实恶魔得到其身份及夜间选择；隐士也会拥有此能力。",
    "timing": "每夜",
    "source": "https://wiki.bloodontheclocktower.com/Lunatic"
  },
  "snowman": {
    "text": "每局游戏限一次，恶魔可以公开猜测你是雪人，如果猜中，当天他被处决时你会代替他被处决。如果白天没人被处决，你的阵营落败。",
    "detail": "猜测和替代处决仅当雪人能力有效时生效；仅当日有效。白天无处决时，存活且清醒健康的雪人使其阵营落败。",
    "timing": "持续／日间",
    "source": "https://www.bilibili.com/opus/1079295693500186626"
  },
  "hermit": {
    "text": "你拥有所有外来者能力。[-0~1外来者]",
    "detail": "本剧本同时拥有疯子和雪人能力，因此以为自己是恶魔。与灾祸滋生的“隐士/陌客（Recluse）”是不同角色。",
    "timing": "持续／日间",
    "source": "https://wiki.bloodontheclocktower.com/Hermit"
  },
  "doll": {
    "text": "你以为你是一个善良角色，但其实你不是。如果你被恶魔杀死，恶魔要选择一名玩家：他变成玩偶。[玩偶会与恶魔邻座]",
    "detail": "初始为邪恶爪牙；恶魔与其他爪牙知道其爪牙身份，但不被告知具体角色。新玩偶保留阵营且不要求邻座，通常不通知换角。普卡杀死玩偶仍触发创造新玩偶。",
    "timing": "每夜*",
    "source": "https://wiki.biligame.com/jbzlbwgwjcygf/玩偶"
  },
  "mastermind": {
    "text": "如果恶魔因为死于处决而因此导致游戏结束时，再额外进行一个夜晚和一个白天。在那个白天如果有玩家被处决，他的阵营落败。",
    "detail": "额外一天处决不要求致死。处决善良则邪恶胜，处决邪恶则善良胜；无处决通常善良胜，但仍须检查雪人。恶魔已死不再攻击。",
    "timing": "持续／日间",
    "source": "https://wiki.bloodontheclocktower.com/Mastermind"
  },
  "xaan": {
    "text": "在等同于初始外来者数量的夜晚，所有镇民玩家中毒直到下个黄昏。[外来者数量任意]",
    "detail": "X 固定为开局真实外来者人数，不随换角变化。0 名时不触发。限死亡或醉毒时中毒不生效。",
    "timing": "每夜",
    "source": "https://wiki.bloodontheclocktower.com/Xaan"
  },
  "pukka": {
    "text": "每个夜晚，你要选择一名玩家：他中毒。上个因你的能力中毒的玩家会死亡并恢复健康。",
    "detail": "先对新目标投毒，再结算旧目标死亡与解毒。被驱魔仍结算旧目标；醉毒时既不投毒也不杀人，旧标记保留。",
    "timing": "每夜",
    "source": "https://wiki.bloodontheclocktower.com/Pukka"
  }
});
PLAYER_RULES.version='2026-11-13-r4';
for(const [id,entry] of Object.entries(PLAYER_RULES.roles)){ROLE_INFO[id]={...ROLE_INFO[id],hint:entry.text+(entry.detail?" "+entry.detail:""),source:entry.source};}

function asylumRoleToken(r,caption='FLIGHT FROM THE ASYLUM'){const color={t:'#376d8e',o:'#407e88',m:'#983c50',d:'#782c37'}[R[r][1]];return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" fill="#151a25"/><circle cx="160" cy="160" r="142" fill="${color}" stroke="#c6aa75" stroke-width="3"/><circle cx="160" cy="160" r="128" fill="none" stroke="#d0bf92" opacity=".4"/><path d="M160 40L174 70L160 100L146 70Z" fill="#d0bf92"/><text x="160" y="173" text-anchor="middle" font-family="serif" font-size="${R[r][0].length>4?27:38}" fill="#fff4dd">${R[r][0]}</text><text x="160" y="226" text-anchor="middle" font-family="serif" font-size="13" fill="#e2d7bd">${caption}</text></svg>`);}

// Supplied V5.0.0 table sheet; names are catalog labels for the storyteller.
const V5_NEW_ROLES={
 general:['将军','t','每夜，你得知说书人认为目前哪一方占优：善良、邪恶或均势。'],
 goon:['莽夫','o','每夜，首个用自身能力选择你的玩家立即醉酒至黄昏，你变为与其相同的阵营。'],
 sailor:['水手','t','每夜选一位存活者，说书人决定谁醉酒至黄昏。清醒健康的水手不会死亡。'],
 huntsman:['巡山人','t','整局一次，夜间选一位存活者。若选中落难少女，将其换成未在场镇民。开局须配落难少女。'],
 alchemist:['炼金术士','t','首夜分配一项爪牙能力，保持善良镇民身份。说书人可要求其重新选择目标。'],
 tealady:['茶艺师','t','如果顺、逆时针最近的存活邻座都是善良玩家，两人均受死亡保护。'],
 poppygrower:['罂粟种植者','t','开局隐藏邪恶队友；死亡后在对应夜晚恢复互认。'],
 politician:['政客','o','若说书人判定其对本阵营落败负最大责任，可以换阵营获胜，死后仍适用。'],
 damsel:['落难少女','o','爪牙获知其在场，并共享一次公开猜测机会。猜中时她的阵营落败。'],
 heretic:['异端分子','o','结局时颠倒胜负，死后仍可生效。'],
 devilsadvocate:['魔鬼代言人','m','每夜保护一名存活玩家免于次日处决致死，连续两夜不得保护同一人。'],
 fearmonger:['恐惧之灵','m','每夜选择目标。首次或更换目标时公开播报但不报座位。亲自提名目标并使之被处决时，目标阵营落败。'],
 psychopath:['精神病患者','m','每日首次提名前可公开选择一人致死。被处决时与提名者猜拳，只有猜输才可能因处决死亡。'],
 goblin:['哥布林','m','被提名时可公开宣称。当天被处决则其阵营获胜，即使处决未致死。'],
 lleech:['痢蛭','d','首夜选择存活宿主并使其中毒。后续夜晚攻击一名玩家。宿主保护痢蛭免死，宿主死亡时痢蛭一同死亡。']
};
for(const [id,[label,type,hint]] of Object.entries(V5_NEW_ROLES)){
 R[id]=[label,type];ROLE_INFO[id]={hint};
 PLAYER_RULES.roles[id]={text:hint,timing:'见该剧本夜序'};
}
SCRIPTS.hengxing={
 name:'横行霸道',version:'V5.0.0 桌改版',min:7,max:15,
 description:'V5.0.0 桌改版。哨兵允许起始外来者人数在标准值上下浮动一人。结局中的政客由说书人裁定。',
 roles:'sailor general chambermaid snakecharmer fortune savant philosopher huntsman monk juggler alchemist cannibal tealady poppygrower goon lunatic barber politician damsel poisoner devilsadvocate fearmonger psychopath goblin imp lleech'.split(' '),
 first:'philosopher alchemist poppygrower minioninfo lunatic demoninfo sailor lleech poisoner snakecharmer devilsadvocate fearmonger huntsman damsel fortune general chambermaid'.split(' '),
 other:'philosopher poppygrower sailor poisoner snakecharmer monk devilsadvocate fearmonger lunatic imp lleech barber huntsman damsel fortune juggler general chambermaid'.split(' ')
};
function isV5(id=scriptId()){return id==='hengxing'}

const V5_PUBLIC_RULES={
 general:['每夜',V5_NEW_ROLES.general[2],'在将军醒来时判断。难分高下或无法判断时可给均势。','General'],
 goon:['夜间被选择时',V5_NEW_ROLES.goon[2],'选择者已经醉毒也能触发。只有阵营改变时才私下告知莽夫。','Goon'],
 sailor:['每夜','每夜选择一位存活玩家。说书人决定你与此人中谁醉酒，持续至次日黄昏。能力有效时你不会死亡。','可以选自己。自己醉酒时失去死亡保护。','Sailor'],
 chambermaid:['每夜','每夜选择两名其他存活玩家，得知其中几人当晚因各自的能力醒来。','因互认、初始伪装或其他玩家的能力而醒不计入。因自身能力醒来但没有使用、或因自身能力醒来时醉毒，仍计入。','Chambermaid'],
 snakecharmer:['每夜','每夜选择一名存活玩家。选中恶魔时，你们交换角色与阵营，原恶魔成为中毒的舞蛇人。','若由其他角色取得舞蛇人能力，仍交换双方实际角色与阵营。原恶魔的中毒持续到再次更换角色。','Snake_Charmer'],
 fortune:['每夜','每夜选择两名玩家，得知其中是否有恶魔。一名善良玩家会被你的能力识别为恶魔。','可以选择自己及死者。','Fortune_Teller'],
 savant:['白天','每个白天可私下拜访说书人，得到两条信息，一条为真，一条为假。','由说书人编写信息并核对给出时的真伪。','Savant'],
 philosopher:['每局一次','在夜里选择一个善良角色并取得其能力。如果该角色在场，原角色持有者醉酒。','仍保留哲学家身份。能力有效时才会使原角色醉酒。','Philosopher'],
 huntsman:['每局一次','在夜里选择一名存活玩家。若选中落难少女，她换成一名不在场的镇民。配置时须有落难少女。','换角保留阵营。','Huntsman'],
 monk:['除首夜外','每夜选择一名其他玩家，使其当晚免受恶魔能力影响。','','Monk'],
 juggler:['首个白天','在你的首个白天公开猜测玩家与角色的对应关系，最多五组。当晚得知其中猜对的数量。','以公开猜测当时的角色为准。与食人族的桌规相克见第 2 页。','Juggler'],
 alchemist:['开始时','首夜得知你拥有的爪牙能力。你仍是善良镇民。使用该能力作选择时，说书人可要求重选。','能力可与在场爪牙重复。你不因持有爪牙能力而参与邪恶初始互认。','Alchemist'],
 cannibal:['持续','获得最近一名死于处决的玩家的能力。若该玩家邪恶，你改为中毒，直到下一名善良玩家死于处决。','只有处决导致新的死亡才更新。中毒时说书人可以模拟能力。','Cannibal'],
 tealady:['持续','若顺时针和逆时针最近的两名存活邻座都善良，两人都不会死亡。','跳过死者。判断看阵营，和角色类型无关。','Tea_Lady'],
 poppygrower:['开局／死亡','开局省略邪恶队友互认。你死亡对应的夜晚，爪牙与恶魔才互认。','恶魔仍得知三个不在场的善良伪装角色。白天死亡安排当晚互认。死亡时能力失效就不会触发。','Poppy_Grower'],
 lunatic:['开局／模拟','你以为自己是恶魔。真恶魔知道你是谁，以及你每夜选择了谁。','自认小恶魔时第二夜才选择。自认痢蛭时首个模拟选择是宿主。模拟选择不造成投毒或死亡。','Lunatic'],
 barber:['死亡触发','你死亡对应的夜晚，恶魔可挑选两人交换角色。两人各自保留阵营。','恶魔可选自己，不能选其他恶魔。可放弃交换。','Barber'],
 politician:['结局','如果说书人判定你对自己阵营的落败负最大责任，你换阵营并获胜。即使死亡也可以触发。','说书人在胜负结算时根据对局经过裁定。','Politician'],
 damsel:['公开猜测','爪牙知道落难少女在场。他们全局共享一次公开猜测。猜中你时，你的阵营落败。','爪牙获得的是在场提示，不会知道你的座位。猜错也消耗机会。','Damsel'],
 poisoner:['每夜','每夜选择一名玩家，使此人中毒，持续到次日黄昏。','','Poisoner'],
 devilsadvocate:['每夜','每夜选择一名存活玩家，不能与前一夜选同一人。次日若其被处决，处决成立，玩家不会因此死亡。','这项保护不阻止哥布林因被处决而获胜。','Devils_Advocate'],
 fearmonger:['每夜','每夜选择一名玩家。首次选定或改换目标时公开播报，目标保密。若你亲自提名当前目标并导致处决，目标阵营落败。','触发看是否处决，不看是否死亡。','Fearmonger'],
 psychopath:['白天','每日首次提名前可公开选择一名玩家使其死亡。你被处决时，与提名者猜拳，只有猜输才会因处决死亡。','猜拳之外仍要结算适用的死亡保护。','Psychopath'],
 goblin:['被提名时','被提名时可公开宣称自己是哥布林。若当天被处决，你的阵营获胜。','是否因处决死亡不影响触发。','Goblin'],
 imp:['除首夜外','从第二夜起，每夜选择一名玩家使其死亡。若以此能力杀死自己，一名爪牙成为小恶魔。','死亡被阻止时不会转移。','Imp'],
 lleech:['开始时／每夜*','首夜选择一名存活宿主并使其中毒。此后每夜选择一名玩家使其死亡。能力有效时，宿主活着则你不会死亡，宿主死亡则你也死亡。','后续攻击目标不因此中毒。若宿主和痢蛭同一事件死亡，先判断场上是否还有存活恶魔。','Lleech']
};
SCRIPTS.hengxing.playerRules=Object.fromEntries(Object.entries(V5_PUBLIC_RULES).map(([id,[timing,text,detail,source]])=>[id,{timing,text,detail,source:'https://wiki.bloodontheclocktower.com/'+source}]));
SCRIPTS.hengxing.boardGuide=[
 ['哨兵','起始外来者人数可以比标准人数多一人、少一人，或维持标准人数。'],
 ['灯神 · 杂耍艺人与食人族','若杂耍艺人在自己的首个白天公开猜测，并在当天死于处决，存活的食人族当夜得知杂耍艺人猜对的数量。'],
 ['本地系统桌规','善良恶魔不发动夜间攻击。角色变化与临时能力所需的通知，按实际触发时机插入夜序。']
];

function damselGuessForm(state,player){
 if(!['hengxing','oasis'].includes(state.script)||!['day','night'].includes(state.phase)||state.v5DamselSpent||
    state.v5Outcome||R[player.role]?.[1]!=='m')return null;
 return {id:'damsel',label:'公开猜测落难少女',seat:player.seat,scope:[state.startedSeq,player.seat,'damsel'].join('/'),
   kind:'public',min:1,max:1,targets:state.players.map(p=>p.seat),roles:[]};
}

function artistQuestionForm(state,p){
 const known=p.role==='artist'||(['drunk','marionette'].includes(p.role)&&p.shown==='artist')||
   (['philosopher','arcanist'].includes(p.role)&&p.gained==='artist');
 if(state.phase!=='day'||!p.alive||!known||abilityUsed(p,'artist'))return null;
 return {id:'artist_question',kind:'private',label:'艺术家 · 私下提问',question:true,seat:p.seat,
   scope:[state.startedSeq,state.round,'day',p.seat,'artist_question',''].join('/'),
   min:0,max:0,targets:[],roles:[]};
}
function arcanistGuessForm(state,p){
 if(state.script!=='sword'||state.phase!=='day'||state.round!==2||!p.alive||
    !hasAbility(p,'arcanist')||p.arcGuessed||!Array.isArray(p.arcPair)||p.arcPair.length!==2||
    !p.arcPair.every(id=>R[id]))return null;
 return {id:'arcanist',kind:'private',label:'秘术师 · 私下猜测场外角色',seat:p.seat,
   scope:[state.startedSeq,state.round,'day',p.seat,'arcanist',''].join('/'),
   min:0,max:0,targets:[],roles:p.arcPair.map(id=>({id,label:R[id][0]}))};
}
function orderedVoters(playersAtTable,v){if(!v)return [];const start=playersAtTable.findIndex(p=>p.id===v.target)+1;const players=playersAtTable.map((_,i)=>playersAtTable[(start+i)%playersAtTable.length]).filter(p=>!p.frozen).filter(p=>p.alive||p.vote||v.votes.some(x=>x.player===p.id));return v.potionFirst?[...players.filter(p=>p.id===v.potionFirst),...players.filter(p=>p.id!==v.potionFirst)]:players}

function playerBallot(state){
 const vote=state.currentVote;
 if(state.phase!=='day'||!vote||vote.debating)return null;
 const voter=orderedVoters(state.players,vote).find(p=>!vote.votes.some(x=>x.player===p.id));
 if(!voter)return null;
 const target=state.players.find(p=>p.id===vote.target);
 const first=vote.potionFirst&&vote.votes.find(x=>x.player===vote.potionFirst);
 const roles=[{id:'yes',label:'赞成'},{id:'no',label:'反对'}];
 return {id:'vote',kind:'table',seat:voter.seat,scope:[state.startedSeq,state.round,vote.id,voter.seat,'vote'].join('/'),
   ghostVote:!voter.alive,targetSeat:target.seat,
   label:'对'+target.seat+'号投票',min:0,max:0,targets:[],
   roles:first&&voter.alive?roles.filter(r=>(r.id==='yes')===first.yes):roles};
}
