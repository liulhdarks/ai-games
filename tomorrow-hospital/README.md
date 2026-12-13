# 明日医疗中心 · Tomorrow Hospital

手机触控优先的 Web 3D 模拟医院。玩家可以画墙、设置入口、逐件布置诊疗设备，经营 12 种科室。游戏使用简体中文，支持浏览器本地存档与手动备份。

## 在院区内建造

1. 点「建造」，选择西翼或大厅旁。西翼可用左右箭头移动施工范围。
2. 在地面的网格交点之间斜拖，或先后点两个对角。也可以分段画出矩形。房间至少为 4 × 4 格。
3. 点「设置入口」，房间会贴齐走廊。点一个绿色加号留门，然后选择科室。
4. 点浅绿色地砖放置当前设备，也可以从工具栏拖入。深绿色圆点标出患者通路。配齐三件必需设备且通道可达后，点「确认开诊」。

建造时院区暂停。关闭工具栏不会扣款，重新进入可继续本次页面内未完成的新建草稿。

## 构建和运行

需要 Node.js 20 或更新版本、npm 和 Git LFS。在仓库根目录执行以下命令。

```sh
git lfs install --local
git lfs pull
cd tomorrow-hospital
npm run build
```

构建脚本只将网页、游戏逻辑、Babylon.js 8.50.0 及其许可和版权声明写入 `dist/`。每次构建会替换该目录。运行游戏时从本地加载引擎，无需访问 CDN。

如已安装 Python 3，可在 `tomorrow-hospital/` 下启动本地预览。

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

打开 [本地游戏](http://127.0.0.1:8080/) 或 [兼容渲染模式](http://127.0.0.1:8080/?render=compat)。浏览器按来源隔离本地存档。切换网址前可在「运营 → 存档管理」导出备份，再在新网址导入。

## 验证

在本目录执行 `npm test`，会先重新构建、检查 JavaScript 语法，再运行九组回归测试。也可以在构建后单独运行以下检查。

```sh
node --check dist/game.js
node tests/simulation.cjs
node tests/software.cjs
node tests/architect.cjs
```

[QUALITY.md](QUALITY.md) 记录了测试场景和真机验收缺口。

## 目录与资源

- `src/` 存放可编辑的网页和游戏源码。人物、医疗设备和场景目前由代码生成。
- `vendor/babylonjs/` 固定收录 [babylonjs 8.50.0](https://www.npmjs.com/package/babylonjs/v/8.50.0) 的浏览器运行库和原始许可文件。构建时校验 SHA-256，无需下载依赖。
- `scripts/` 存放构建与测试入口，`tests/` 存放模拟测试和旧版存档夹具。
- `.gitattributes` 仅在本游戏目录内为模型、纹理、音视频等二进制资源启用 Git LFS。新增资源后可用 `git lfs ls-files` 检查跟踪情况。当前版本没有独立二进制素材。
- 只提交源码、测试、文档、配置与依赖锁文件。不要提交 `dist/`、`node_modules/` 或个人存档。
