# Little Storefronts

**南瓜小镇与蓝莓海湾，两套已经构建好的交互式 3D 网页。**

[English](README.md) · **简体中文** · [来源与致谢](CREDITS.md)

| 南瓜小镇 · Pumpkin Hollow | 蓝莓海湾 · Blueberry Cove |
| --- | --- |
| ![南瓜小镇](docs/pumpkin-hollow.jpg) | ![蓝莓海湾](docs/blueberry-cove.jpg) |
| 秋日烘焙店 | 海边小厨房 |

这是我在小红书分享的两个主题，整理成可下载的 HTML 成品包。
仓库包含完整的 **HTML、CSS、JavaScript、模型和图片**。
不需要安装 Node.js、依赖或执行构建命令，也不需要 API 密钥。

## 下载与打开

完整仓库可以直接打开[双店入口](index.html)，切换店铺时各自保留演示袋，刷新清空。单独下载的 ZIP 仍能独立打开。点建筑切换四款商品，点 **Rotate shop** 旋转场景。**Explore** 保留原来的漫游、收藏和外观设置。演示不收款，也不收集联系方式。

1. 在 GitHub 点击 **Code → Download ZIP**，完整解压。
2. 进入 `pumpkin-hollow/`（南瓜）或 `blueberry-cove/`（蓝莓）。
3. `README.html` 是配图使用说明，`index.html` 是网页入口。

每个主题文件夹都是一套独立网站，文件要放在一起，不要只复制 HTML。
可以直接打开 `index.html`。在 macOS 断网环境下，用 Chromium 156、Firefox 157
和 WebKit 27.2 通过 `file://` 打开两个解压包，均能打开菜单、添加饮品、查看
购物袋和使用指南。不同浏览器的本地文件和存储设置会有差异。如果浏览器
拦截了本地文件，可以改用静态 HTTP 服务。
如果电脑装有 Python，可在解压后的仓库目录运行以下命令。单独下载某个主题时，
在含 `index.html` 的目录运行同一命令，然后访问[本地首页](http://127.0.0.1:8765/)。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

从仓库目录启动时，打开 [南瓜小镇](http://127.0.0.1:8765/pumpkin-hollow/)
或 [蓝莓海湾](http://127.0.0.1:8765/blueberry-cove/)。

两套独立 ZIP 也可通过 [GitHub Releases](https://github.com/dom-liu/little-storefronts-app/releases)
分发；Release 附件与 GitHub 的完整仓库 ZIP 不同。本仓库不会自动发布 Release。

## 修改内容

用纯文本编辑器打开对应主题的 **`shop-config.js`**，修改后保存并刷新：

| 字段 | 用途 |
| --- | --- |
| `shopName`、`subtitle`、`tagline` | 网页店名、副标题、页脚文案 |
| `hours` | 营业时间提示 |
| `hero`、`story` | 三行首页标题和故事段落 |
| `menu` | 四件商品的名称、美元价格、描述与图片路径 |
| `orderUrl` | 可选的外部 HTTPS 点单链接，留空隐藏 |

保留原商品 ID 和有效的 JavaScript 语法。商品图片在 `assets/photos/`，
可以同名替换，或修改配置中的图片路径。价格使用数字，不加美元符号。
修改网页店名不会改变模型贴图上的招牌，换商品图片也不会改变 3D 模型。
打开菜单时无需载入 3D 文件。查看模型时才从 `assets/models/` 读取对应的本地脚本。
同一页再次查看会复用已载入的模型。请保留目录内的七个文件和 `assets/model-data.js`。
缺少某个模型时，仍能查看插画、浏览菜单。
更换模型需要从开发项目重新导出。

## 内容与边界

每个文件夹包含网页入口、配置、构建好的 JS/CSS、图片、嵌入模型数据、
配图指南、来源说明、第三方许可和文件哈希清单。
可以旋转建筑和商品、浏览菜单、切换昼夜以及使用静态插画模式。
交互式 3D 需要支持 WebGL2 的近期桌面浏览器；项目以桌面为主，
尚未覆盖所有浏览器的兼容性。网页默认英文，本文件提供中文使用说明。

店铺、商品与美元价格都是演示。收藏、购物袋和预览小票只保存在本地，
不会产生真实订单或扣款。外部点单链接不会自动接收演示购物袋的商品。
配置文件可被访客读取，请勿填写密码或密钥。清空后可用 **Undo clear** 或 **Restore bag** 撤销。在演示小票中选 **Edit bag** 可带着原规格和数量返回修改。选择 **Save receipt PNG** 或 **Save text** 可离线保存带店名、商品明细及总额的纪念小票。刷新会清空演示购物袋与小票。浏览器允许本地存储时才可保留收藏。

## 部署与单独打包

把任意一个**完整主题文件夹**上传到静态网页托管服务，保持相对路径即可。
不需要服务器函数或构建命令；下载和打开本项目不会自动部署。

维护者可使用 Python 3.9 或更高版本检查文件并生成两套独立 ZIP：

```sh
python3 scripts/check.py
python3 scripts/package.py
```

ZIP 和 `SHA256SUMS.txt` 会放在忽略提交的 `out/` 中，已有包不会被覆盖。
这两个命令不会部署网站或发布 Release。

两套 3D 场景都使用包内的 `THREE.Timer`。如果恢复了旧版 r186 成品和对应的清单，
打包前运行 `python3 scripts/storefront_timer.py`。脚本会核对两套成品的帧循环，
并在每次调整尺寸后，将 3D 视口对齐 WebGL 实际绘图缓冲区，避免非整数布局和缩放比例
导致的一个像素偏差。重复运行不会再次修改文件。导出代码结构变化时，请先检查集成逻辑。

## 授权与致谢

根目录 [MIT](LICENSE) 适用于本项目自有的文档与配置；构建后的运行代码保留
各主题 `licenses/` 中的第三方声明。**模型、图片与贴图不在根目录 MIT 授权范围内**，
详见 [素材说明](ASSET_LICENSE.md)。本仓库分享的是静态成品包，不是 React 开发工程。

视觉起点来自 [Dilum Sanjaya](https://x.com/DilumSanjaya) 的 **Strawberry Corner**。
两个主题使用 AI 辅助概念图、腾讯混元 3D V3.1 和后续 Blender 整理。
署名与 AI 生成不等于原创性或第三方授权证明。详见 [Credits](CREDITS.md)。
公开内容只有南瓜小镇与蓝莓海湾。
