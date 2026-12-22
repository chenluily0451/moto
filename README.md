# Moto Rush · 越野摩托

原创像素风横版竞速游戏。海岸环线共两圈，红色 1P 与三名电脑车手同场比赛。

## 本地运行

使用 Node.js 22.22 或同版本系列更新版本。

```sh
npm ci
npm run dev
```

运行 `npm run build` 生成静态站点。用浏览器直接打开 `dist/moto-rush.html` 可以离线游玩。

## 自动部署

Cloudflare Pages 项目 `moto-rush-game` 跟踪 GitHub 的 `main` 分支。每次推送后执行 `npm test && npm run build`，成功后发布 `dist`。其他分支不生成预览站点。

[在线试玩](https://moto-rush-game.pages.dev/) · [查看线上提交号](https://moto-rush-game.pages.dev/version.txt)

## 操作

按 A 给油，S 涡轮加速，↑ ↓ 换道，Esc 暂停。触屏支持多指同时按键。

- 坡前短按 ← 抬头，飞跃后用 → 压低前轮，贴合落地坡度可以提速。持续后仰或着地角度过大容易翻车。
- 手机左侧上下键换道，抬头和压头键调整车身。按住右侧油门，上滑切换加速，下滑恢复油门。
- 蓝色箭头给引擎降温。泥地会拖慢车速，黄黑矮栏可以抬前轮越过，红白高墙必须换道。空中点换道会在落地时执行。
- 领先约一个车身时切入对手车道，用后轮碰对手前轮可以将其绊倒。追尾也会摔车。
- 电脑对手共用相同的车辆物理，领先较多时会收油，末段重新冲刺。

## 代码与测试

- `src/race.ts` 只处理赛道、对手、碰撞和固定步长模拟。每次调用 `Race.tick` 推进 1/120 秒。输入为油门、涡轮、倾斜和换道。
- `src/main.ts` 处理网页按键、触控、界面、音频与本地纪录。`src/art.ts`、`src/coast.ts` 和 `src/pixels.ts` 负责绘制。移植小游戏时需适配画布创建、界面、事件、计时、声音与存储。
- `npm test` 运行物理和比赛测试。`node --experimental-strip-types tests/sim.mjs` 比较不同操作的完赛表现。
- 安装 Playwright 浏览器后，先构建并启动开发服务器，再运行 `npm run test:browser`。默认连接本地 5173 端口，并验收离线页面。
