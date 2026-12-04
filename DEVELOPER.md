# 第二部分 开发者

面向要改代码或自己构建的人 普通使用者看 [README.md](README.md)

## 目录结构

| 路径 | 内容 |
| --- | --- |
| th15_web | 上游主体 游戏 C++ 源码 wasm 构建 启动器 与前端 |
| th08_web th09_web th10_web th11_web | 其他几作的移植与联机辅助 |
| baking | th15.dat 烘焙工具 见 [baking/README.md](baking/README.md) |
| mod | 第三方 thcrap 汉化整合包 原样收录 不改动 |
| portable deploy handoff tools | 打包 部署 交接与工具链脚本 多为上游内容 |

## 工具链

Node.js 22+ Python 3 与 Emscripten 6.0.9（由 tools/download-emscripten.py 拉取）具体构建与打包命令见 [th15_web/README.md](th15_web/README.md) 交接说明见 [handoff/BUILD-AND-TEST.md](handoff/BUILD-AND-TEST.md)

本机构建命令按需执行 不做全仓统一入口

## 烘焙 th15.dat

bake_all.py 需要原版 th15.dat numpy pillow 与 node 20+

```sh
set TH15_SRC=path/to/th15.dat
python baking/bake_all.py
```

路径全部走环境变量 默认值相对仓库根推导

| 变量 | 默认 | 用途 |
| --- | --- | --- |
| TH15_SRC | baking/th15.dat | 原版 th15.dat 必填 |
| TH15_DST | baking/th15_full.dat | 输出 dat 已在 .gitignore |
| TH15_PATCH | mod/thcrap/repos/thpatch/lang_zh-hans/th15 | 补丁素材目录 |
| TH15_MSG | baking/patched-msg | thcrap 应用 jdiff 后的 msg 目录 可选 |
| TH15_FONT | 系统探测 | 标题版权行字体 支持 ttf ttc 需有中文字形 |
| TH15_LZ_WASM | baking/lzbuild/lz.wasm | LZSS 压缩 wasm 不在仓库 需本地编译 |

BAKE_NO_TEX=1 跳过贴图 BAKE_NO_MSG=1 跳过对话 BAKE_LOGO_MODE 控制标题 logo 方案

## CI

.github/workflows/ci.yml 只做 python 语法检查 node 语法检查 与 json 解析 不跑需要游戏数据的任何东西

## 许可与署名

新增代码署名 雾雨卢本伟 借用或移植的代码保留原出处注释 第三方 MOD 与上游代码不改署名
