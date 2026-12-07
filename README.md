# 菌径 · 地下寻路

```sh
npm ci
npm run dev
```

```sh
docker compose up --build
```

容器启动后打开 http://127.0.0.1:8063 。

## 主动泵送系统

在连通活节上可加装能耗有限的主动泵（`src/features/transport/`）：

- **泵功预算**：全局总泵功 = Σ 功率 × 持续轮数，超出 `PUMP_BUDGET` 的方案无法保存（`model/planning.ts`）。
- **压力环路**：泵产生的局部压力按深度衰减并叠加到整个环路，改变所有支路的流量分配；
  细支局部压力超过阈值会闭合，泵运行期间保持闭合，停泵压力解除后管壁回弹重新开放（`model/pump.ts`）。
- **停泵倒流**：停泵后残余压力按轮衰减，余水沿残余落差向远离接种点方向倒流，两轮后归零。
- **等泵功对比**：`lib/plans.ts` 给每克养分打上食源标签离线推演，
  `comparePlans` 用严格相等的总泵功跑正序与反向两轮，按食源统计**真正送回接种点**的量、
  断供轮次与闭合/倒流，并指出“多拿一处食源是否以另一处减产或先断供为代价”。
- **可回看审计**：每次流量突变都记录峰值压力、水头、边流与首次闭合的细支编号（`flowLog`）。

## 无头验证

测试脚本位于仓库外的独立目录 `/workspace/verify`（避免污染游戏工程）：

```sh
node_modules/.bin/esbuild /workspace/verify/verify.ts --bundle --platform=node --format=esm --outfile=/workspace/verify/verify.mjs
node /workspace/verify/verify.mjs   # 守恒、闭合、倒流、等泵功对比、审计
node /workspace/verify/edge.mjs     # 预算拦截、回弹、修剪清理、挤占检测
```
