# 上架到 DSH 插件市场（dshmarket / awesome-dsh-plugin）

插件市场只会收录 **awesome-dsh-plugin** 目录里的条目；目录的入口是仓库
[awesome-dsh-plugin/awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin)，
在仓库根目录新增一个 `<github用户>__<包名>.yml` 即可（示例：`leotier196__dsh-lifeboard.yml`）。
市场每页从 `awesome-dsh-plugin.com/plugins.json` 实时读取，PR 合并后一般一天内出现。

## 当前状态

- 包已改成可发布形态：`dsh-h3-prompt-generator@1.0.0`、MIT、`publishConfig` 指向 npmjs、`files` 齐全（含 `template/` 与 `LICENSE`）。
- `npm publish --dry-run` 已通过：10 个文件、35.4 kB。
- 本机已经用新包名重装过一次，控制台、侧栏入口、补全接口都正常。
- **还差两件需要你账号的事**：
  1. npm 没有登录（`npm login`）；
  2. 没有公开的 GitHub 仓库，也没有 GitHub 账号授权（`gh` 未安装）。

## 路线 A：只上 GitHub（不用 npm）

1. 在 GitHub 新建公开仓库 `dsh-h3-prompt-generator`。
2. 把本目录内容推到仓库根（`index.js`、`client.js`、`cordis.patch.yml`、`locale/`、`template/`、`icon.svg`、`README.md`、`LICENSE`、`package.json`）。
3. Fork `awesome-dsh-plugin`，在根目录加 `publish/catalog-entry.yml`，把 `<your-github-user>` 换成你的用户名，文件重命名为 `<你的用户名>__dsh-h3-prompt-generator.yml`。
4. 提 PR，等合并。

市场从仓库源码安装；本插件是纯 JS、没有构建脚本，安装不需要编译。

## 路线 B：发到 npm（推荐，安装更快）

```powershell
$npm = 'D:\Ddeepseek插件\node\npm.cmd'
cd 'D:\Ddeepseek插件\plugins\dsh-hello-example'
& $npm login                      # 浏览器/OTP 登录，需要你本人操作
& $npm publish --access public    # 发布 dsh-h3-prompt-generator@1.0.0
```

发布成功后再按路线 A 第 3–4 步提 PR；条目里 `url` 仍填 GitHub 仓库，市场会优先用 npm 上的同版本包安装。

## 版本升级

以后改完代码：`npm version patch`（或手动改 `package.json` 的 version）→ `npm publish` → 市场那边会因为 npm 版本变化提示更新。

## 本机手动安装（不经市场）

```powershell
# 用目录安装（当前已在用）
# 或用打的包
npm install -g ./publish/dsh-h3-prompt-generator-1.0.0.tgz   # 仅供检查包内容
```

DSH 里安装仍是 **Plugins → Add plugin** 选目录，或让 agent 调 `plugin_manager install_bundle`。

## 目录条目字段说明

```yaml
url: https://github.com/<user>/<repo>   # 安装来源（公开仓库）
name: <user>/<repo>                     # 目录内的唯一标识
category: ui                            # 分类，本插件属于 ui
description:
  en: ...                               # 英文一句话
  zh: ...                               # 中文一句话
```
