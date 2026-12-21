# 视频项目仓库

本仓库用来管理视频项目的**代码与文档**。版本历史只保留在 GitHub；本地为浅克隆，不保留完整历史。

## 目录结构

```
videos/
├── ai-camera-review/          # 当前项目：一个失败的 AI 摄像头
│   ├── src/                   # 渲染代码（common / bg / parts / scenes / render / music）
│   ├── docs/                  # 脚本、创作说明
│   ├── assets/                # 素材（当前为空，画面均由代码生成）
│   ├── output/                # 成品视频（mp4 入库）
│   ├── package.json           # 依赖（@napi-rs/canvas）
│   └── package-lock.json
├── _archive/                  # 早期版本归档（只留源码，成品视频不入库）
│   ├── particle-version/
│   ├── minimal-version/
│   └── vibe-version/
└── <新项目>/                  # 以后每个视频建一个文件夹
    ├── src/
    ├── docs/
    ├── assets/
    ├── output/                # 成品视频放这里
    └── package.json
```

## 新建视频项目

```sh
mkdir -p videos/<项目名>/{src,docs,assets}
# 复制上一个项目的 src 作为起点，或从头写
cp videos/ai-camera-review/src/common.js videos/<项目名>/src/
```

每个项目的 `docs/` 至少放两份文件：
- `script.md`：脚本文案、时间轴、旁白/字幕
- `创作说明.md`：参考来源、视觉系统、技术参数

## 约定

- **只入库代码与文档**：视频、音频、图片、预览图、node_modules、缓存、日志都不入库（见 `.gitignore`）。
- **渲染产物**放在项目目录外（如 `/sdcard/Download/DSH-Go/`），仓库里只留可复现的代码。
- **提交信息**写明项目和改动，例如：`ai-camera-review: adjust caption timing`。

## 常用命令

```sh
git status
git add -A
git commit -m "项目名: 改动说明"
git push
```

> 推送需要 GitHub 凭据。本地是浅克隆，完整历史在云端，不要用 `git rebase -i` 改写历史。
