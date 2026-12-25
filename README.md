# 墨页 · Markdown 编辑器

面向技术写作的 Windows 桌面 Markdown 编辑器，使用 Electron、Tiptap、KaTeX、Mermaid 和 Highlight.js。当前版本 **0.2.6**。技术编辑器默认关闭浏览器拼写检查，避免术语和标识符显示红色波浪线。

## 使用说明

- 打开已有 Markdown 文件后绑定原始文件路径；自动保存开启时写回原文件，Ctrl+S 手动写回。新建文档首次 Ctrl+S 选择位置，Ctrl+Shift+S 另存为。
- 外部修改冲突不覆盖原文件，编辑恢复稿仍可另存。Ctrl+S 直接写回，不弹出格式确认。排版编辑尽量保留原格式，原文可从历史版本恢复；源码模式可精确编辑特殊标记。
- 外部修改：干净文档自动刷新，不覆盖外部内容；冲突时保留恢复稿并在状态栏提示另存，或关闭标签时选择放弃修改。
- Windows 安装器默认 `D:\Moye`，可选择其他位置。开始菜单「卸载墨页」或安装目录中的 `Uninstall.exe` 可卸载，仅删除安装时的已知程序文件和所属注册项/快捷方式，保留用户文档、图片、历史版本、恢复稿和设置。若将 C 盘旧版改装到 D 盘，新安装不会自动删除旧版。
- 离线 HTML 是浏览器预览/导出版本；浏览器导入文件时不承诺写回任意本地文件路径。

## 本地开发

从仓库根目录运行：

```powershell
npm ci
npm run build:preview
npm run test:save
npm run test:focus
```

- `build:preview`：生成 `build/desktop/resources/app/index.html` 和单文件 `build/offline.html`。
- `test:save`：原文件回写、恢复、冲突与替换回归；只用自建测试文件。
- `test:focus`：无头 Microsoft Edge 渲染回归，验证原路径保存、弹窗/提示后光标、源码模式和特殊格式直接保存。需安装 Edge；测试页和配置独立。
- 其他 `*-check.cjs` 是历次专项检查，生成的截图、导出和测试夹位于 `build/`。先运行 `build:preview`；需要真实 Electron 的 `trial.cjs`、`mode-check.cjs` 可先运行 `build:portable`。

### 实际 Electron 测试和安装器

```powershell
npm run build:portable
npm run test:electron
npm run package:win
```

Electron 运行时为 package-lock.json 锁定版本的官方 Windows x64 档案。项目根目录需要本地 `runtime.zip`（不进 Git）；若缺失，从 Electron 官方 GitHub release 获取对应的 `electron-v<版本>-win32-x64.zip` 并命名为 `runtime.zip`。两个打包脚本均用 `node_modules/electron/checksums.json` 验证 SHA256，不接受不匹配的文件。

`package:win` 还需要 NSIS 编译器。若默认路径不可用，设置 `MAKENSIS` 为实际 makensis.exe 路径；最终安装包和校验文件输出到 `发布/`，临时打包阶段位于 `build/pack-*/`。设置 `MOYE_RELEASE_DIR` 可指定其他输出目录。实际 Electron 回归使用独立测试目录、独立用户数据和样本文件，不修改正在运行的正式程序。

## 源码与生成文件

- `main.cjs` / `preload.cjs`：文件读写、原路径保存、历史恢复、Electron 主进程和 IPC。
- `app.js` / `shell.html` / 其他 `*.js`：编辑器、搜索、排版、图表、公式和焦点恢复。
- `desktop.cjs` / `offline.cjs` / `portable.cjs`：预览与本地运行时构建。
- `packaging/`：安装器脚本、程序图标和示例图等必需打包资源。
- `package.json` / `package-lock.json`：依赖和锁定版本。
- `*-check.cjs`：回归与专项检查。

Git 只保存源码、构建脚本、测试及必要小型资源。依赖目录、运行时压缩包、安装包、生成的预览/缓存/测试数据、用户文档不入库。第三方许可证由打包程序从锁定依赖生成并随程序一同分发；不要把用户文档或密钥提交到仓库。
