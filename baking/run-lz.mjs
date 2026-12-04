import { readFileSync } from 'node:fs';
import { WASI } from 'node:wasi';
// lz.wasm 不在仓库 用 TH15_LZ_WASM 指向本地编译产物 见 baking/README.md
const wasmPath = process.env.TH15_LZ_WASM ?? new URL('./lzbuild/lz.wasm', import.meta.url);
const wasm = readFileSync(wasmPath);
const wasi = new WASI({ version: 'preview1', args: ['lz'], env: {}, preopens: {} });
const { instance } = await WebAssembly.instantiate(wasm, { wasi_snapshot_preview1: wasi.wasiImport });
const code = wasi.start(instance);
if (code !== 0) {
  console.error('lz 退出码', code);
  process.exitCode = code;
}
