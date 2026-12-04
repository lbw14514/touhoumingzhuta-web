# 东方明珠塔 ～ 网页版（启动器改造 fork）

一句话 把 Ritosa2333/th15 的启动器改造成「东方明珠塔 ～ Revenge on Poor Outlander」 把汉化素材烘进 dat 做成浏览器里能跑的单文件版本

> 免责声明 本仓库仅供学习交流 游戏本体与游戏素材版权归原作者 上海爱丽丝幻乐团 与 MOD 作者 请自备正版 因使用本仓库产生的任何后果自负

# 第一部分 普通使用者

## 这是什么

上游 Ritosa2333/th15 是把 东方绀珠传 编译成 wasm 在浏览器里运行的移植项目 本 fork 换了启动器与标题画面 并把 mod/ 里的 thcrap 汉化素材烘焙进 th15.dat 让网页版直接带中文

## 运行所需与获取

本仓库只含源码与烘焙工具 不含任何游戏数据 运行与构建需自备以下输入

| 输入 | 说明 |
| --- | --- |
| 日文原版 东方绀珠传 1.00b | th15.exe th15.dat thbgm.dat 官方渠道为同人即卖会与委托店铺 无官方数字版 |

baking/th15_full.dat 是本地生成的烘焙产物 已移出仓库 需要自己跑 baking/bake_all.py 生成 详见 baking/README.md

## mod 目录说明

mod/ 是第三方东方明珠塔 thcrap 整合包 原作者 冰川寒焰 与 天津THO组织委员会 原样收录 版权归原作者 本仓库只做整合 不修改其中任何内容

mod/README.txt 为原作者原文 未做改动 只在末尾追加了收录说明

## 许可

Copyright (c) 2026 雾雨卢本伟

This project is licensed under the MIT License. Bundled third-party components retain their own licenses, including the launcher's [GPL-3.0 license](th15_web/launcher/LICENSE).

## 开发者

构建工具链 Node.js 22+ Python 3 与 Emscripten 6.0.9（由 tools/download-emscripten.py 拉取）具体构建与打包命令见 [th15_web/README.md](th15_web/README.md)

开发说明见 [DEVELOPER.md](DEVELOPER.md) 烘焙细节见 [baking/README.md](baking/README.md) 构建与测试见 [handoff/BUILD-AND-TEST.md](handoff/BUILD-AND-TEST.md)
