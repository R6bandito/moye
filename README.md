# 墨页 Moye

一个面向技术写作的 Windows Markdown 编辑器。专注原文件编辑，让代码、公式、表格和笔记自然地排在同一页。

## 界面预览

**日间模式 · 盛夏微风**

![墨页日间模式](docs/screenshots/day.png)

**夜间模式 · 萤火**

![墨页夜间模式](docs/screenshots/night.png)

## 功能

- 所见即所得与源文编辑，支持 Markdown 文件、文件夹工作区、多标签、大纲与搜索替换。
- 支持代码高亮、LaTeX 公式、Mermaid 图表、表格、图片及本地视频。
- 原文件直接保存和自动保存，外部修改自动刷新；冲突时保护本地恢复稿，不覆盖磁盘新内容。
- 日间 / 夜间模式、可调字体和编辑布局、可关闭的季节效果与拼写检查默认关闭。
- 支持历史版本、HTML 导出及保存前检查。

## 安装与使用

下载 [最新版本](https://github.com/R6bandito/moye/releases/latest) 的 Windows x64 安装包。默认路径为 `D:\Moye`，安装时可自选路径。当前安装包未进行代码签名，Windows 可能显示发布者提示；请先核对 Release 所附 SHA256 校验值：

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath ".\Moye-Setup-0.3.0-x64.exe"
```

- `Ctrl+O` 打开文件，`Ctrl+N` 新建，`Ctrl+S` 保存到原文件。
- `Ctrl+Shift+S` 另存为，`Ctrl+Shift+F` 搜索。
- 右上角切换源文、主题或阅读模式；右键叶子 / 雪花按钮选择季节。
- 开始菜单「卸载墨页」或安装目录 `Uninstall.exe` 可卸载程序，保留用户文档。

## 本地开发

```powershell
npm ci
npm run build:preview
npm run test:save
npm run test:focus
```

创建便携预览或安装包时，需从 Electron 官方发布下载与锁定版本一致的 `electron-v<版本>-win32-x64.zip` 至项目根目录，命名为 `runtime.zip`；脚本自动校验。Windows 打包还需 NSIS（可通过 `MAKENSIS` 指定编译器路径）。

```powershell
npm run test:electron
npm run package:win
```

安装包及校验文件位于 `发布/`。构建输出、依赖和用户文档不纳入 Git。

## 许可

本项目当前尚未设置单独的开源许可证。第三方依赖适用其各自许可证，详见 [第三方声明](THIRD_PARTY_NOTICES.txt)；安装包另含 Electron 与 Chromium 官方许可证。
