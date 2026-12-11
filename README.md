# 钟楼说书人 · 本地版

Node.js 24 或更新版本，无需 npm install。

```sh
cd clocktower-storyteller
node server.js
```

访问 http://127.0.0.1:8787/ 。SQLite 位于 data/game.sqlite；刷新恢复已确认步骤。使用 Ctrl+C 停止服务。PORT 可改端口，GAME_DB_FILE 可指定独立数据库用于测试。

## 使用

新建对局 → 选择剧本和人数 → 随机配置 → 开始首夜。只用座位编号。灾祸滋生支持 6—15 人，梦殒春宵支持 7—15 人。《横行霸道》也可在新建对局中选择。另有《飞越疯人院Ⅱ》v1.1.1（7—9人），含完整夜间和日间操作，暂不启用控场分析，详见 [飞越疯人院实现说明](ASYLUM.md)。《剑与魔法》支持 7—15 人，含 25 个角色、首夜及其他夜 SOP、元素使公开处决和秘术师私猜。[角色与本桌裁定](SWORD_AND_MAGIC_AUDIT.md)。人数不含说书人。新建对局会替换当前场面，请先导出需要保留的对局。

- 顶部“使用教程”直接进入8步快速上手：夜间填目标与执行、头像记录、提名记票、信息冲突。每步一句提示，投票只练一票，不再逐章重复操作。使用独立练习数据，退出保留原对局和未提交输入；支持上一步、重来与 Esc 退出。
- 随机选取剧本角色并落座，处理男爵、方古和亡骨魔的人数调整、酒鬼所示身份；提线木偶必与恶魔相邻，看到未分配的善良身份。6 人不进行邪恶互认、不发恶魔伪装；7 人起发三个不在场善良伪装。
- 圆桌场面显示角色、阵营、生死、死亡票、醉毒来源、诅咒、疯狂、所得能力与死爪牙保留能力。灾祸滋生、梦殒春宵保留已审阅头像；侍女、贵族、食人族、提线木偶新增同风格头像。酒鬼和提线木偶在圆桌使用所见身份头像，并标明真实状态。
- 点击玩家头像直接填写该玩家的宣称角色，以及随角色变化的结构化信息；可只保存角色，或保存一条信息。实际消息快捷填入、完整信息与操作历史默认收起。点击编号或角色区域仍用于选择夜间目标，打开侧栏不会清空未提交输入。
- 夜间信息步骤可“检查信息冲突”：逐一预演规则允许的选项，标出涉及的邪恶方声明，并区分新增冲突和复核旧矛盾；带回 SOP 后仍需确认执行。内置六个独立模拟对局及完整记录。当前采用角色、阵营未变化的条件约束，未展开完整动态角色历史，不预测胜率。详见 [控场辅助设计与边界](STORYTELLER_ANALYSIS_DESIGN.md) 和 [模拟测试报告](reports/analysis-simulation-report.md)。
- 夜间 SOP 按角色、触发与当前夜序生成，输入编号后直接结算，提供合法信息选项。身份变更及洗脑通知需要逐人确认已告知。
- 支持日间提名唱票、处决、猎手、博学者、艺术家、杂耍艺人、疯狂裁定与呆瓜公开选择。
- 统一事件日志、SQLite 事务保存、乐观版本冲突检查、JSON 导出。

梦殒春宵的 25 个基础角色、来源、夜序及实现边界见 [SECTS_AND_VIOLETS.md](SECTS_AND_VIOLETS.md)，来源快照见 rule-sources.json。

三个已移除剧本的历史版本记录见 [EXTRA_SCRIPTS.md](EXTRA_SCRIPTS.md)。食人族继承通过执行步骤结算；公开信息分析暂不推断继承后的动态能力链，会明确提示分析范围。

## 验证

```sh
node --check server.js
node --check public/app.js
node --check public/catalog.js
node --check public/rules.js
node --check public/sv-rules.js
node --check public/sv-ui.js
node --check public/extra-rules.js
node --check public/extra-ui.js
node --check public/player-history.js
node --check public/analysis-engine.js
node --check public/analysis-ui.js
node test.js
node test-sv.js
node test-extra.js
node test-asylum.js
node test-replay.js
node test-player-history.js
node test-analysis.js
node test-conflicts.js
node test-tutorial.js
node tools/check-conflict-simulations.js
```

灾祸滋生与梦殒春宵分别检查 5,400 次随机配置；新增剧本检查 2,700 次配置、300 次六人灾祸滋生配置及 180 局合成对局，并回归关键能力、触发、换角、醉毒、信息与胜负交互。界面测试使用独立数据库，不改动现有对局。

教程练习节点由 `node tools/generate-tutorial-fixtures.js` 使用实际规则引擎生成。浏览器集成脚本 `tools/check-tutorial-browser.js` 需要8788端口的合成测试服务及9223端口的独立 Chrome 调试实例；检查8步实际点击、返回步骤、移动布局、退出和网络写入隔离。

## 边界

这是需要说书人参与裁定的本地工具。疯狂、数学家异常复核、艺术家自由问题、博学者自由叙述、巫婆任意死亡与食人族错误识别由说书人判断并记录。未加入旅行者、任意混合剧本、公共投屏、导入、多对局切换和输入草稿恢复；复杂醉毒循环未实现一般求解器。此视图包含秘密，不可向玩家投屏。

间谍每晚查看魔典，与仅首夜的邪恶互认不同；守鸦人仅在当晚死亡时触发。规则来源见官方百科各角色页。

## 玩家角色板

公开网页：/player-board-tb.html、/player-board-sv.html。离线 HTML 与两页 PDF 位于工作区 output/pdf。仅含公开规则，不读取当前对局。角色能力文字来自 public/catalog.js 的 PLAYER_RULES，并与系统角色详情共享。

生成与核对：

```sh
node tools/export-player-data.js
python3 tools/build-player-boards.py
python3 tools/check-player-boards.py
```

Python需要reportlab与pypdf。字体采用macOS系统STHeiti。逐角色来源、实现入口及修正记录见 PLAYER_BOARDS_AUDIT.md。

灾祸滋生的随机生成现采用轻度新手配板剪枝；阈值是系统偏好，不是官方禁配规则。依据、保留组合及抽样方式见 [TB_SETUP_POLICY.md](TB_SETUP_POLICY.md)。只影响新生成的配置。

顶部“撤销上一步”可恢复最近一次确认操作前的完整场面及夜间流程，包括该操作触发的连锁变化。刷新后仍可撤销；一次只保留一步，新开局会清空撤销记录。历史事件保留，但被撤销的事件不再参与规则结算。此功能从更新后的下一次操作开始记录，已发送给玩家的信息不会撤回。

自定义规则（默认启用）：善良恶魔不能进行夜间攻击，SOP跳过其攻击，结算层也阻止攻击及方古跳转等攻击附带效果；其他被动能力、恶魔身份及胜负判定不变。该规则偏离官方基础规则，玩家应在游戏前知晓。此变更不追溯改写历史事件。

日志区“已完成对局 · 回放”按开局事件划分历史，仅列出有效结束记录的对局。支持逐步查看、进度拖动与自动播放；撤销发生后会排除对应事件对场面的影响。回放使用独立内存模型，只读取保存记录，不替换当前对局、不写入接口。旧日志能重建角色、阵营、生死，临时醉毒未作完整快照恢复，界面已注明。

玩家侧栏下方的历史列表只读，直接整理本局已保存事件；上方的宣称角色与信息表单需点击保存才新增事件。已撤销事件不计入历史列表；待通知事项不会当成已送达信息。艺术家问答、博学者两条信息保留原文，真实答案与裁定备注单独标示；双子互认会同时列在双方记录中。提名、投票关联当时目标，已结算能力不重复列出选择和结算两个操作。间谍旧日志没有魔典快照，侧栏只显示已确认展示并注明缺失，不使用当前场面补造历史；状态记录也不等同于当前仍有效的状态。

### 云端账号与房间

玩家打开邀请链接，以昵称和密码注册或登录。昵称支持中文，最多六个字符。密码支持中文，至少八个字符。系统提供永久账号编号，修改昵称后仍可用编号登录。首批开放 50 个玩家名额。手机「我的」展示本人的座位和对局结果。历史从账号绑定座位起记录。

首次升级后，原说书人打开保存的专属链接，设置昵称和密码，接管已有房间。之后从 `/host` 登录。新增说书人由服务器管理员手动分配。每位说书人有一张独立的桌。使用以下命令在 ECS 中创建额外说书人账号（Bash），密码经标准输入传递。

```bash
read -rsp '新说书人密码：' host_password
printf '%s' "$host_password" | sudo -u clocktower env GAME_DB_FILE=/var/lib/clocktower/game.sqlite /opt/clocktower/bin/node /opt/clocktower/current/tools/create-host.js '说书人昵称'
unset host_password
```

第一个说书人的对局与账号库位于原 SQLite 文件，其他说书人的对局库使用同目录的 `game.sqlite.host-编号` 文件。备份时对每个数据库执行 SQLite 在线备份。
