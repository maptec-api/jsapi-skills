# 3D 场景物流园演示（仓库开发用）

**不属于 Skill 本体**：不会进入 `npx @maptec/jsapi-skills install` 或 `@maptec/jsapi-skills` npm 包。仅维护者在 clone 本仓库后，用于对照 `references/3d-scene.md` 做本地验收。

演示 Three.js 程序化建模 → GLB → `Maptec.ModelOverlay` / `ModelInstanceOverlay`。

## 运行

```bash
npm ci
npm test
npm run dev
```

默认从 unpkg 加载 `@maptec/maptec-js@1.8.0`。本地开发可显式设置 `MAPTEC_LIB_DIR`，目录需包含 `Maptec.js` 和 `maptec.css`。测试 Key 需配合对应环境的 SDK。

开发时可在当前目录的 `.env.local` 或 shell 中设置 `MAPTEC_JSAPI_KEY`（兼容 `VITE_MAPTEC_API_KEY`）。开发服务器会将其提供给浏览器。生产构建始终使用 CDN，不注入环境变量中的 Key。未注入时先读取 localStorage 中的 `MAPTEC_JSAPI_KEY`，没有则弹窗输入。

浏览器打开终端提示的地址（默认 `http://127.0.0.1:5199`）。

## 依赖版本（固定）

- `@maptec/maptec-js@1.8.0`（CDN）
- `three@0.170.0`
- `vite@5.4.11`

## 验收要点

- 三座仓库 + 办公楼相对间距与侧栏按钮（红顶、办公楼东移 20m）
- 点击拾取（`map.pick`）
- 同款货车模型单次导出、多实例落图
- 快速连续东移两次再重建，办公楼累计东移 40 米，红顶保留，拾取仍然有效。
- 单个模型等待 ready 最长 30 秒。超时后清理本轮新模型并保留原场景，可再次点击原操作重试。
