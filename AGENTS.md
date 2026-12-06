# 代码与发布

- GitHub 仓库为 Persona-na/clocktower-storyteller，main 是发布分支。
- 每次修改先在本机同步远端 main，再从该提交创建任务分支。已有任务在原分支继续。
- 在本机提交、运行相关测试并推送分支，通过 GitHub 拉取请求合入 main。
- ECS 只读拉取已合入的提交，部署时记录并核对提交 SHA。对局数据库、管理口令与部署凭证独立于仓库和发布目录。
