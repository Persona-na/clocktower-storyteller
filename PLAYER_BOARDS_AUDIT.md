# 玩家角色板与规则、实现对照

核对日期：2026-11-06。版本：2026-11-06-r2。范围：7—15人，单一基础剧本，无旅行者、传奇角色及自定义混合角色。

## 一致性机制

- 唯一角色文本源：public/catalog.js 中 PLAYER_RULES。系统 ROLE_INFO.hint 直接从同一份能力文本与易错点生成。
- PDF、离线 HTML 与公开网页由 tools/export-player-data.js 及 tools/build-player-boards.py 生成。没有读取对局数据库，也不包含玩家角色分配。
- 导出程序把当前程序的两套夜序与已归档的官方剧本工具逐项比较；邪恶互认合并为一步，猩红女郎改为在恶魔死亡时即时结算。
- tools/check-player-boards.py 从最终 PDF 提取文本，逐一核对全部47个角色的名称、能力正文及易错点，并核对离线HTML与公开网页。

## 本次修正

1. 镇长转移恶魔攻击后，士兵及僧侣防护仍生效；士兵中毒时防护失效。转移至小恶魔本人且成功杀死时，执行自杀传位。
2. 灾祸滋生首夜邪恶初始信息排在投毒者之前；后续夜晚送葬者排在共情者、占卜师之后，匹配现行官方剧本工具。
3. 灾祸滋生补齐22名角色的系统详情及官方来源；两剧本共47名角色统一使用玩家板同源说明。

## 逐项对照

| 剧本 | 角色及官方来源 | 玩家板能力文字 | 当前实现入口 |
| --- | --- | --- | --- |
| 灾祸滋生 | [洗衣妇](https://wiki.bloodontheclocktower.com/Washerwoman) | 开始时，得知两名玩家与一个镇民角色：其中一人是该角色。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [图书管理员](https://wiki.bloodontheclocktower.com/Librarian) | 开始时，得知两名玩家与一个外来者角色：其中一人是该角色；或得知没有外来者在场。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [调查员](https://wiki.bloodontheclocktower.com/Investigator) | 开始时，得知两名玩家与一个爪牙角色：其中一人是该角色。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [厨师](https://wiki.bloodontheclocktower.com/Chef) | 开始时，得知相邻而坐的邪恶玩家共有多少对。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [共情者](https://wiki.bloodontheclocktower.com/Empath) | 每晚，得知与你相邻的两名存活玩家中，有几人是邪恶的。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [占卜师](https://wiki.bloodontheclocktower.com/Fortune_Teller) | 每晚选择两名玩家，得知其中是否有恶魔。有一名善良玩家始终被你的能力当作恶魔。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [送葬者](https://wiki.bloodontheclocktower.com/Undertaker) | 每晚*，得知今天白天死于处决的玩家是什么角色。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [僧侣](https://wiki.bloodontheclocktower.com/Monk) | 每晚*选择自己以外的一名玩家：今晚他免受恶魔能力的伤害。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [守鸦人](https://wiki.bloodontheclocktower.com/Ravenkeeper) | 如果你在夜晚死亡，会被唤醒并选择一名玩家，得知他的角色。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [纯洁者](https://wiki.bloodontheclocktower.com/Virgin) | 你首次被提名时，若提名者是镇民，他立即被处决。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [猎手](https://wiki.bloodontheclocktower.com/Slayer) | 每局限一次，白天公开选择一名玩家：若他是恶魔，他死亡。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [士兵](https://wiki.bloodontheclocktower.com/Soldier) | 你免受恶魔能力的伤害。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [镇长](https://wiki.bloodontheclocktower.com/Mayor) | 白天结束时，若仅三人存活且今天无人被处决，你的阵营获胜。你夜晚将死时，可能由另一人代死。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [管家](https://wiki.bloodontheclocktower.com/Butler) | 每晚选择自己以外的一名玩家：明天只有他也投票时，你才能投票。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [酒鬼](https://wiki.bloodontheclocktower.com/Drunk) | 你不知道自己是酒鬼，以为自己是一个镇民，但实际上不是。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [隐士](https://wiki.bloodontheclocktower.com/Recluse) | 你可能被当作邪恶阵营、爪牙角色或恶魔角色，即使你已经死亡。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [圣徒](https://wiki.bloodontheclocktower.com/Saint) | 如果你因处决而死亡，你的阵营落败。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [投毒者](https://wiki.bloodontheclocktower.com/Poisoner) | 每晚选择一名玩家：他在今晚和明天白天中毒。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [间谍](https://wiki.bloodontheclocktower.com/Spy) | 每晚查看魔典。你可能被当作善良阵营、镇民或外来者，即使已经死亡。 | public/rules.js · informationOptions / registeredRoles |
| 灾祸滋生 | [猩红女郎](https://wiki.bloodontheclocktower.com/Scarlet_Woman) | 恶魔死亡时，若死亡前至少五名玩家存活，你变成那个恶魔。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [男爵](https://wiki.bloodontheclocktower.com/Baron) | 初始配置增加两名外来者，并相应减少两名镇民。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 灾祸滋生 | [小恶魔](https://wiki.bloodontheclocktower.com/Imp) | 每晚*选择一名玩家：他死亡。若你以此能力杀死自己，一名存活爪牙变成小恶魔。 | public/app.js · resolveNight / nominate / die / execute / dayPanel；public/rules.js · setupCounts；public/sv-rules.js · baseActive |
| 梦殒春宵 | [钟表匠](https://wiki.bloodontheclocktower.com/Clockmaker) | 开始时，得知恶魔到最近爪牙的座位距离。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [筑梦师](https://wiki.bloodontheclocktower.com/Dreamer) | 每晚选择自己以外的一名玩家：得知一个善良角色和一个邪恶角色，其中一个是他的角色。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [舞蛇人](https://wiki.bloodontheclocktower.com/Snake_Charmer) | 每晚选择一名存活玩家：若他是恶魔，你与他交换角色及阵营，原恶魔随后中毒。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [数学家](https://wiki.bloodontheclocktower.com/Mathematician) | 每晚得知：自上个黎明起，能力因其他角色能力而未正常生效的玩家共有多少名。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [卖花女孩](https://wiki.bloodontheclocktower.com/Flowergirl) | 每晚*得知：今天白天是否有恶魔投过赞成票。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [城镇公告员](https://wiki.bloodontheclocktower.com/Town_Crier) | 每晚*得知：今天白天是否有爪牙发起过提名。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [神谕者](https://wiki.bloodontheclocktower.com/Oracle) | 每晚*得知：当前所有死亡玩家中，有多少人属于邪恶阵营。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [博学者](https://wiki.bloodontheclocktower.com/Savant) | 每天可私下拜访说书人，获得两条信息：一真一假。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [女裁缝](https://wiki.bloodontheclocktower.com/Seamstress) | 每局限一次，夜晚选择自己以外的两名不同玩家，得知他们是否属于同一阵营。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [哲学家](https://wiki.bloodontheclocktower.com/Philosopher) | 每局限一次，夜晚选择一个善良角色并获得其能力；若该角色在场，他醉酒。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [艺术家](https://wiki.bloodontheclocktower.com/Artist) | 每局限一次，白天私下向说书人提出一个是非问题，并得到回答。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [杂耍艺人](https://wiki.bloodontheclocktower.com/Juggler) | 在获得该能力后的首个白天，公开猜测最多五组玩家及角色；当晚得知猜对几组。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [贤者](https://wiki.bloodontheclocktower.com/Sage) | 如果恶魔杀死了你，当晚得知两名玩家，其中一人是杀死你的恶魔。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [畸形秀演员](https://wiki.bloodontheclocktower.com/Mutant) | 若你疯狂地使人相信自己是外来者，你可能被处决。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [心上人](https://wiki.bloodontheclocktower.com/Sweetheart) | 你死亡时，一名玩家从此醉酒。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [理发师](https://wiki.bloodontheclocktower.com/Barber) | 若你在今天或今晚死亡，恶魔今晚可选择两名玩家交换角色，不能选择另一名恶魔。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [呆瓜](https://wiki.bloodontheclocktower.com/Klutz) | 当你得知自己死亡时，公开选择一名存活玩家：若他邪恶，你的阵营落败。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [镜像双子](https://wiki.bloodontheclocktower.com/Evil_Twin) | 你与一名对立阵营玩家互知彼此角色；善良双子被处决则邪恶获胜；双方存活时善良无法获胜。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [女巫](https://wiki.bloodontheclocktower.com/Witch) | 每晚选择一名玩家：若他明天发起提名，他死亡。仅三人存活时，你失去此能力。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [洗脑师](https://wiki.bloodontheclocktower.com/Cerenovus) | 每晚选择一名玩家和一个善良角色：他须在明天白天及随后夜晚疯狂地使人相信自己是该角色，否则可能被处决。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments；public/sv-ui.js · 日间及疯狂裁定 |
| 梦殒春宵 | [麻脸巫婆](https://wiki.bloodontheclocktower.com/Pit-Hag) | 每晚*选择一名玩家和一个角色：若该角色不在场，他变成该角色。若创造恶魔，今晚死亡由说书人决定。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [方古](https://wiki.bloodontheclocktower.com/Fang_Gu) | 每晚*选择一名玩家：他死亡。全局首次因此杀死外来者时，改为他成为邪恶方古，你代死。[外来者+1] | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [亡骨魔](https://wiki.bloodontheclocktower.com/Vigormortis) | 每晚*选择一名玩家：他死亡。被你杀死的爪牙保留能力，并使其一名最近镇民邻座中毒。[外来者-1] | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [诺达鲺](https://wiki.bloodontheclocktower.com/No_Dashii) | 每晚*选择一名玩家：他死亡。你顺、逆时针方向最近的两名镇民中毒。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |
| 梦殒春宵 | [涡流](https://wiki.bloodontheclocktower.com/Vortox) | 每晚*选择一名玩家：他死亡。镇民能力获得的信息必须为假；白天无人被处决则邪恶获胜。 | public/sv-rules.js · svInformationOptions / svResolveNight / svOnDeath / impairments |

## 验证结果与适用边界

通过 node test.js、node test-sv.js、导出夜序检查及最终PDF文本检查。包括两剧本各5400次随机配置、180局三夜队列、关键醉毒/换角/死亡/胜负回归，以及新增镇长转移防护回归。四页PDF均已渲染并目视检查。

规则中的“可能”、疯狂的言行判断、艺术家与博学者自由信息真值、数学家复杂异常、巫婆任意死亡仍由说书人裁定；这与玩家板注明的说书人权限一致。自动化测试不能证明全部罕见组合；复杂醉毒循环尚无一般求解器，需按官方角色规则人工复核，不能把角色板同源校验称为完整自动裁判认证。

规则文本指纹：`2f35e3da6b35e0de04be5c2ce20c82058c740446e48df4a2fa8c8e9cb5b54039`。

## r2：恶魔、舞蛇人与麻脸巫婆专项复核

本轮确实发现了 r1 未覆盖的实现错误，已修复后重新导出文件，不沿用“文字一致即行为一致”的判断。

| 场景 | 应有行为及当前修正 | 验证 |
| --- | --- | --- |
| 舞蛇人选中恶魔 | 交换实际角色与实际阵营；原恶魔中毒；交换当晚不再让新舞蛇人选择 | 四种恶魔 × 首夜/后续夜，共8个时机场景 |
| 舞蛇人中毒的生命周期 | 不依赖原舞蛇人存活；被中毒的玩家再次换角时解除，之后重新变成舞蛇人不继承旧毒 | 已回归 |
| 哲学家取得舞蛇人能力 | 交换后原恶魔为中毒的哲学家；不能误记为普通舞蛇人 | 已回归 |
| 非常规阵营的舞蛇人与恶魔 | 交换双方当时的阵营，不强制套用“新恶魔邪恶、原恶魔善良” | 已回归 |
| 方古转化 | 全局一次；死外来者不转化；转化目标未死亡，不触发其死亡能力；新方古不当晚再攻击 | 已回归 |
| 亡骨魔保留能力 | 必须实际杀死活爪牙；攻击已死爪牙不恢复能力；善恶阵营不影响爪牙类型判断 | 已回归 |
| 亡骨魔造成中毒 | 中毒来自亡骨魔，不依赖死爪牙自身是否醉毒；亡骨魔醉毒时暂时停止；死爪牙变非爪牙时停止 | 已回归 |
| 没有可中毒镇民 | 亡骨魔杀爪牙后允许确认“当前没有镇民”；不阻塞SOP；之后有合法镇民时重新生效 | 已回归 |
| 麻脸巫婆选择角色 | 死者持有的角色也算在场；不制造重复角色；可改变自己；角色变化不改阵营；设置方括号不重分配 | 已回归 |
| 巫婆创造恶魔后的夜晚 | 额外死亡按巫婆死因记录；对每次恶魔攻击分别允许或阻止，不再把整夜死亡统一归给巫婆 | 单元场景及独立数据库实际UI验证 |
| 获准恶魔攻击 | 仍触发贤者、方古转化、亡骨魔杀爪牙效果；被阻止的攻击不触发这些效果 | 已回归 |
| 诺达鲺 | 最近镇民包含死者，换角即时重算；恶魔死亡或能力失效后中毒停止 | 已回归 |
| 涡流 | 醉毒镇民也只获假信息；邪恶阵营镇民同样受影响；涡流自身失效时停止强制假信息；处决死者算处决 | 已回归 |

主要依据：[舞蛇人](https://wiki.bloodontheclocktower.com/Snake_Charmer)、[麻脸巫婆](https://wiki.bloodontheclocktower.com/Pit-Hag)、[方古](https://wiki.bloodontheclocktower.com/Fang_Gu)、[亡骨魔](https://wiki.bloodontheclocktower.com/Vigormortis)、[诺达鲺](https://wiki.bloodontheclocktower.com/No_Dashii)、[涡流](https://wiki.bloodontheclocktower.com/Vortox)、[通用能力规则](https://wiki.bloodontheclocktower.com/Abilities)。其中换角解除原角色持续效果遵循通用能力规则，舞蛇人毒不会被错误绑定到已成为恶魔的原舞蛇人。

再次在线下载官方剧本工具后，资产仍为 index-CkOerZ-F.js，SHA256 为 32a0f257cd87a64e65efb5ccc3126fd3327b3a4f35f89b6d94d4c2bbf36f4eaa，完整字节内容与首次存档相同。两个剧本的夜序过滤比较通过。

浏览器测试使用 /tmp/clocktower-sv-deep-audit-20261106.sqlite、端口8788。公开页面正确呈现逐次攻击裁定；阻止诺达鲺攻击后，获准涡流攻击触发贤者，事件死因为 demon，控制台无错误。没有向正式对局数据库写入测试事件。

## 日夜交界补充复核

本轮修正了洗脑师旧目标在换选时提前失效，以及送葬者在隔天无人因处决死亡时沿用更早信息的问题。新增场景测试通过；玩家板原有能力文字未改动。完整固定夜序、即时触发和日间行动条件见 NIGHT_DAY_ORDER.md。
