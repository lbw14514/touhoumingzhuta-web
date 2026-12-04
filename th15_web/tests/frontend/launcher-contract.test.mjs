// 启动器前端行为契约测试 零外部依赖
// 覆盖两处改过的事 更新日志入口可达 与 校验完整性按钮逻辑
// 校验按钮不是查源码 是在 vm 里跑 index.html 真正下发的内联脚本
import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
import vm from "node:vm";

const root = fileURLToPath(new URL("../../", import.meta.url));
const launcher = resolve(root, "launcher");
const read = path => readFile(resolve(root, path), "utf8");

const VOID_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input",
  "link", "meta", "param", "source", "track", "wbr"]);

function parseAttributes(source) {
  const attrs = {};
  for (const match of source.matchAll(/([^\s=/>]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g)) {
    const value = match[2] === undefined ? "" : match[2].replace(/^["']|["']$/g, "");
    attrs[match[1].toLowerCase()] = value;
  }
  return attrs;
}

// 够用的 HTML 结构解析 只为了拿到 id 到祖先链和属性
function parseHtml(source) {
  const nodes = new Map();
  const stack = [];
  const stripComments = source.replace(/<!--[\s\S]*?-->/g, "");
  for (const match of stripComments.matchAll(/<(\/?)([A-Za-z][\w:-]*)([^>]*)>/g)) {
    const [, closing, rawName, rawAttrs] = match;
    const name = rawName.toLowerCase();
    if (closing) {
      const index = stack.map(node => node.tag).lastIndexOf(name);
      if (index >= 0) stack.length = index;
      continue;
    }
    const attrs = parseAttributes(rawAttrs);
    const node = {tag: name, attrs, ancestors: [...stack]};
    if (attrs.id) nodes.set(attrs.id, node);
    const selfClosing = /\/\s*$/.test(rawAttrs);
    if (!selfClosing && !VOID_TAGS.has(name)) stack.push(node);
  }
  return nodes;
}

const hasAncestor = (node, id) => node.ancestors.some(ancestor => ancestor.attrs.id === id);

function parseCssRules(source) {
  const rules = [];
  for (const match of source.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    rules.push({selector: match[1].trim().replace(/\s+/g, " "), body: match[2]});
  }
  return rules;
}

const hidesContent = body => /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?![.\d])|pointer-events\s*:\s*none/.test(body);

// 列出把入口按钮藏掉的规则 展开态规则不算
function entryHidingRules(css) {
  return css.filter(rule => {
    const touchesEntry = /(^|[\s,>+~])\.masthead-menu-toggle(?![-\w])/.test(rule.selector) ||
      /#changelogOpen(?![-\w])/.test(rule.selector);
    return touchesEntry && !/\[aria-expanded/.test(rule.selector) && hidesContent(rule.body);
  });
}

test("更新日志入口 在更多菜单面板内 且没有 CSS 把它藏掉", async () => {
  const html = await read("launcher/public/index.html");
  const css = parseCssRules(await read("launcher/public/styles.css"));
  const nodes = parseHtml(html);

  const panel = nodes.get("mastheadMenuPanel");
  const toggle = nodes.get("mastheadMenuToggle");
  const open = nodes.get("changelogOpen");
  const dialog = nodes.get("changelogDialog");
  assert.ok(panel && toggle && open && dialog, "菜单面板 切换按钮 更新日志按钮 对话框 必须都在");
  assert.equal(toggle.attrs["aria-controls"], "mastheadMenuPanel", "切换按钮要指向该面板");
  assert.equal(toggle.attrs["aria-expanded"], "false", "初始状态收起的");
  assert.ok("inert" in panel.attrs, "收起时面板不可聚焦");
  assert.equal(panel.attrs["aria-hidden"], "true");
  assert.ok(hasAncestor(open, "mastheadMenuPanel"), "更新日志按钮必须在面板内 否则收起后不可达");
  assert.equal(dialog.tag, "dialog", "更新日志容器必须是 dialog");
  for (const id of ["changelogText", "changelogClose", "changelogConfirm"]) {
    assert.ok(hasAncestor(nodes.get(id), "changelogDialog"), id + " 要在对话框内");
  }

  // 面板靠 aria-expanded 显形 收起态默认隐藏
  const reveal = css.find(rule => /\.masthead-menu-toggle\[aria-expanded="?true"?\]\s*\+\s*\.masthead-menu-panel/.test(rule.selector));
  assert.ok(reveal, "缺少展开态显示面板的规则");
  assert.match(reveal.body, /visibility\s*:\s*visible/);
  assert.match(reveal.body, /opacity\s*:\s*1/);

  for (const rule of css) {
    const touchesEntry = /(^|[\s,>+~])\.masthead-menu-toggle(?![-\w])/.test(rule.selector) ||
      /#changelogOpen(?![-\w])/.test(rule.selector);
    if (!touchesEntry || /\[aria-expanded/.test(rule.selector)) continue;
    assert.ok(!hidesContent(rule.body), "不能隐藏入口 违规选择器 " + rule.selector);
  }
  // 检测逻辑自查 之前那版 bug 就是一条 display:none
  const sample = parseCssRules(".masthead-menu-toggle{display:none}\n.masthead-menu-item{color:red}");
  assert.equal(entryHidingRules(sample).length, 1, "隐藏入口的规则必须被识别出来");
  assert.equal(entryHidingRules(parseCssRules(".masthead-menu-toggle[aria-expanded=\"true\"]+.masthead-menu-panel{opacity:0}")).length, 0);
});

test("更新日志按钮接线到控制器 控制器打开对话框并读 CHANGELOG.txt", async () => {
  const app = await read("launcher/src/launcher/app.mts");
  const changelog = await read("launcher/src/launcher/changelog.mts");
  assert.match(app, /\$\("#changelogOpen"\)\.addEventListener\("click"/, "缺少更新日志按钮的点击接线");
  assert.match(app, /changelog\.showManual\(\)/, "点击后要打开手动查看");
  assert.match(app, /\$\("#changelogClose"\)\.addEventListener\("click", changelog\.close\)/);
  assert.match(app, /\$\("#changelogConfirm"\)\.addEventListener\("click", changelog\.close\)/);
  assert.match(app, /buttonElementSelectors = \[[\s\S]*?"#changelogOpen"[\s\S]*?"#changelogClose"[\s\S]*?"#changelogConfirm"/,
    "按钮要在强制存在的选择器表里 缺元素应直接抛错");
  assert.match(app, /dialogElementSelectors = \[[\s\S]*?"#changelogDialog"/);
  assert.match(changelog, /export const CHANGELOG_FILE = "CHANGELOG\.txt"/);
  assert.match(changelog, /function showManual\(\)[\s\S]*?load\(\)[\s\S]*?dialog\.showModal\(\)/);
});

function fakeElement(id) {
  const listeners = new Map();
  const classes = new Set();
  return {
    id,
    listeners,
    classList: {
      add: name => classes.add(name),
      remove: name => classes.delete(name),
      contains: name => classes.has(name),
      toggle: (name, on) => (on === undefined ? classes.has(name) ? classes.delete(name) : classes.add(name) : on ? classes.add(name) : classes.delete(name)),
    },
    textContent: "",
    disabled: false,
    inert: false,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    setAttribute() {},
    removeAttribute() {},
    appendChild() {},
    click() {},
    closest() { return null; },
  };
}

// 在 vm 里执行首页真正下发的内联脚本 只补浏览器 API 的最小实现
function buildWorld(data, manifestBytes) {
  const nodes = new Map();
  for (const id of ["drawerTools", "playDrawer", "clickHint", "verifyIntegrity", "verifyResult", "playDrawerClose"]) {
    nodes.set(id, fakeElement(id));
  }
  const domListeners = new Map();
  const timers = [];
  const log = {fetched: [], reload: 0};
  const sha256 = createHash("sha256").update(manifestBytes).digest("hex");

  const context = {
    document: {
      getElementById: id => nodes.get(id) || null,
      querySelector: () => null,
      querySelectorAll: () => [],
      addEventListener(type, handler) {
        if (!domListeners.has(type)) domListeners.set(type, []);
        domListeners.get(type).push(handler);
      },
      createElement: () => fakeElement(""),
      createTextNode: () => ({}),
    },
    navigator: {serviceWorker: {getRegistrations: async () => []}},
    caches: {keys: async () => []},
    localStorage: {clear() {}},
    sessionStorage: {clear() {}},
    location: {reload() { log.reload++; }},
    indexedDB: {
      open() {
        const request = {};
        queueMicrotask(() => {
          request.result = {objectStoreNames: [], close() {}};
          if (request.onsuccess) request.onsuccess();
        });
        return request;
      },
      deleteDatabase() { return {}; },
    },
    fetch: async url => {
      log.fetched.push(url);
      if (String(url).endsWith("/package.json")) {
        return {ok: true, async json() {
          return {files: {"game-data": {bytes: manifestBytes.length, revision: "sha256-" + sha256}}};
        }};
      }
      if (String(url).endsWith("/th15.data")) {
        const chunk = 64 * 1024;
        let offset = 0;
        return {ok: true, status: 200, body: {getReader() {
          return {async read() {
            if (offset >= data.length) return {done: true};
            const value = data.subarray(offset, Math.min(offset + chunk, data.length));
            offset += chunk;
            return {done: false, value};
          }};
        }}};
      }
      throw new Error("unexpected url " + url);
    },
    setTimeout: (handler, delay) => { timers.push({handler, delay}); return timers.length; },
    setInterval: (handler, delay) => { timers.push({handler, delay, repeated: true}); return timers.length; },
    clearTimeout() {},
    clearInterval() {},
  };
  const sandbox = vm.createContext(context);
  return {sandbox, nodes, domListeners, timers, log};
}

async function inlineScripts(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) blocks.push(match[1]);
  return blocks;
}

test("校验完整性按钮 服务端字节与清单一致时通过 不一致时清缓存重下", async () => {
  const html = await read("launcher/public/index.html");
  const blocks = await inlineScripts(html);
  const source = blocks.find(block => block.includes("verifyIntegrity"));
  assert.ok(source, "index.html 里找不到校验按钮的内联脚本");

  const payload = Buffer.concat([Buffer.from("game-data-head"), Buffer.alloc(180 * 1024, 7), Buffer.from("tail")]);
  const world = buildWorld(payload, payload);
  new vm.Script(source, {filename: "index.html#verifyIntegrity"}).runInContext(world.sandbox);
  const ready = world.domListeners.get("DOMContentLoaded");
  assert.ok(ready && ready.length, "内联脚本要注册 DOMContentLoaded");
  for (const handler of ready) handler();

  const button = world.nodes.get("verifyIntegrity");
  const result = world.nodes.get("verifyResult");
  const click = button.listeners.get("click");
  assert.ok(click && click.length, "按钮要有点击处理");

  // 正常路径 清单 revision 由 node crypto 对同一批字节算出 汇总量不同实现就会对不上
  await click[0]();
  assert.match(result.textContent, /本地未安装游戏包/, "校验通过后应报告本地状态 实际 " + result.textContent);
  assert.equal(button.disabled, false, "结束后要恢复按钮");
  assert.ok(world.log.fetched.some(url => String(url).endsWith("/packages/th15/package.json")));
  assert.ok(world.log.fetched.some(url => String(url).endsWith("/packages/th15/th15.data")));

  // 清单说字节数一致但内容被换掉 必须走清缓存重下
  const tampered = buildWorld(payload, Buffer.concat([Buffer.from("x"), payload.subarray(1)]));
  new vm.Script(source, {filename: "index.html#verifyIntegrity"}).runInContext(tampered.sandbox);
  for (const handler of tampered.domListeners.get("DOMContentLoaded")) handler();
  await tampered.nodes.get("verifyIntegrity").listeners.get("click")[0]();
  const text = tampered.nodes.get("verifyResult").textContent;
  // 判定不一致后先写提示 随即进入清缓存流程 最终停在清空完成那一条
  assert.match(text, /缓存数据已全部清空/, "内容被换掉必须清缓存重下 实际 " + text);
  assert.ok(tampered.timers.some(timer => timer.delay === 1500), "清完要安排刷新");
  assert.equal(tampered.log.reload, 0, "这条路径只登记刷新 不立刻 reload");
});
