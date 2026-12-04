# 烘焙工具链

把 thcrap 汉化补丁的贴图 对话 素材按移植语义直接烘进 th15.dat 供 web 端单文件加载

## 文件

| 文件 | 用途 |
|---|---|
| bake_all.py | 全量烘焙主脚本 THA1 重打包 ANM 贴图替换 MSG 对话 |
| tha1.py | THA1 归档解包器 XOR + LZSS |
| run-lz.mjs | LZSS 压缩 node 包装 调用 lz.wasm |
| front00-merged.png | 原版难度字与 MOD 图合成 覆盖 front/front00.png |
| logo-slot-chars-600.png | 标题 logo 槽位的字区合成素材 白卡区已透明 |
| th15_full.dat | 烘焙产物 不入库 见产物一节 |

## 依赖

python 3 带 numpy pillow 与 node 20+

run-lz.mjs 需要 lz.wasm 这个 LZSS 压缩 wasm 当前不在仓库 需自己用 emsdk 编译 语义对应 th15_web/cpp/game/Lzss.cpp 的 encode
默认找 baking/lzbuild/lz.wasm 也可用 TH15_LZ_WASM 指定
缺文件时第一次压缩就会抛错 不会静默产出空数据

## 用法

路径全部走环境变量 默认值相对仓库根推导 换机器不用改代码

| 变量 | 默认 | 说明 |
|---|---|---|
| TH15_SRC | baking/th15.dat | 原版 th15.dat 必填 |
| TH15_DST | baking/th15_full.dat | 输出 dat |
| TH15_PATCH | mod/thcrap/repos/thpatch/lang_zh-hans/th15 | 补丁素材 png std anm |
| TH15_MSG | baking/patched-msg | thcrap 应用 jdiff 后的 msg 目录 不存在就跳过对话替换 |
| TH15_FONT | 系统探测 | 标题版权行字体 需中文字形 探测不到就跳过版权行并打印提示 |
| TH15_LZ_WASM | baking/lzbuild/lz.wasm | run-lz.mjs 用的 wasm |

```sh
set TH15_SRC=C:\path\to\th15.dat
python baking/bake_all.py
```

## 环境变量

- BAKE_NO_TEX=1 跳过贴图替换
- BAKE_NO_MSG=1 跳过对话替换
- BAKE_LOGO_MODE=chars 默认 logo 字区方案 其余值 transparent/mod/calibrated 为调试用 calibrated 需要仓库根有 logo_slot_calibrated.png 该文件未入库

## 产物

th15_full.dat 是 96MB 级烘焙产物 未命中的条目直接从原版 dat 复制 因此含原版资源 不入库 需本地生成

package-release.mjs 不读 baking/th15_full.dat 它固定读仓库根下的
`[th15] 东方绀珠传 (汉化版+日文版)/th15.dat`
即 th15_web/scripts/package-release.mjs:42 的 `resolve(workspace, ...)` workspace 是 th15_web 的上一级也就是仓库根
该目录已被 .gitignore 的 `[[]th15[]]*/` 忽略 不会入库

所以烘焙结束后要把 baking/th15_full.dat 复制并改名到上面那个路径 再从仓库根跑
`node th15_web/scripts/package-release.mjs` 生成站点 packages/th15/th15.data
复制必须字节一致 用 `sha256sum baking/th15_full.dat` 与 `sha256sum "[th15] 东方绀珠传 (汉化版+日文版)/th15.dat"` 比对后再构建

## 已知问题

LZSS 编码依赖的 lz.wasm 来源不明且不在仓库 烘焙链能否真的跑通无法在仓库内自证
