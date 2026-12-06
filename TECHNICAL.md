# 本地说书人技术方案

## 运行与分层

Node.js 原生 HTTP + node:sqlite，无外部依赖，仅监听 127.0.0.1。原生 HTML/CSS/JavaScript，按以下模块加载：

- catalog.js：角色注册表、剧本角色池、官方工具夜序快照、角色摘要与来源。
- rules.js：标准人数、剧本随机配置与合法性检查、编号校验、灾祸滋生信息选项。
- sv-rules.js：梦殒春宵任务、动态醉毒、信息、换角、死亡触发及胜负条件。
- sv-ui.js：梦殒春宵夜间 SOP 与日间工作台，人工裁定输入。
- app.js：共享场面、流程、提名与唱票、原剧本结算、事务式动作与恢复。
- server.js：静态资源、API、SQLite 持久化与关系投影。

## 数据与事务

保留 characters、games、players、effects、events 五表，所有剧本共用 events。games.state 是完整快照；players/effects 是同事务写入的关系投影。角色配置在 catalog.js，characters 仍为预留表。当前不是完整事件溯源系统。

POST /api/game 接收 expectedRevision、state、events，在 BEGIN IMMEDIATE 中检查版本、追加事件、写快照与关系投影，冲突返回 409。限制请求大小与跨来源写入。成功保存后才更新界面并弹出结果；失败回退动作前快照。原有无 script 字段对局默认为 tb。

S.script 选择规则；startedSeq 隔离新旧局的历史查询。角色与阵营独立，version 防止换角后沿用旧任务完成标记。gained 与 gainedUsed 独立于真实角色及其 used，支持哲学家获得一次性能力。pending 保存死亡触发及必须送达的通知；nightCursor 避免普通夜序回退。即时死亡触发和新获得的起始信息可优先插入。仲裁死亡使用批量结算后再检查胜负，避免逐人死亡造成中间状态误判。

显式 effects 保存定向、持久状态。诺达鲺、哲学家和亡骨魔的邻座/同角色影响从当前快照动态推导，来源失效即停用。递归依赖含循环终止保护，尚非一般同时效果求解器。

## 人工裁定

格式化信息按真值、醉毒或涡流过滤；自由问答的真值由说书人输入。数学家包含自动异常线索与手工去重名单复核；疯狂需输入言行依据；巫婆创造恶魔后由说书人录入最终死亡。人工决定、送达信息和触发均写统一日志。不会宣称覆盖全部罕见交互或已获得官方规则认证。

## 验证

node test.js 与 node test-sv.js：合计 10,800 次随机配置、原剧本回归及新剧本的换角、来源失效、死爪牙、信息约束、投票历史与胜负测试。浏览器测试使用 PORT=8788 和独立 GAME_DB_FILE，正式对局仍在默认数据库。完整规则说明和官方链接见 SECTS_AND_VIOLETS.md。
