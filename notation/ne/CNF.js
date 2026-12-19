// ============================================================================
//  notation/ne/CNF.js — Cantor normal form（CNF，含 ε/ζ/η 折叠函数）
// ============================================================================
//  「硬切改写」第二个（前一个：notation/ne/PrSS.js）。CNF 是**自有记号**，
//  ne-rewritten 里没有对应物，所以不是搬运，而是把远古接口实现改写成
//  ne 风格 NotationDefinition：
//
//    远古接口                                 ne 风格
//    ----                                     --
//    register.push({...})                     export const + register_notation
//    display(expr) → HTML 字符串              display: { plain, html, from_display }
//    able: isLimit                            is_limit: isLimit
//    semiable: 后继半展开判定                  ——（ne 无此概念，见下）
//    parse 作为记号外挂字段                    from_display: parse
//    init() → [{expr, low, subitems}]         init() → [表达式, ...]
//    无分类                                    category_id: 'category-bss'
//
//  迁移时沿用了旧实现；两版的词法、标准化与基本列边界修复需同步。
//
//  接口差异：
//
//   1. **display**。远古 display 返回的就是 HTML（`ω`、`<sup>`、`·`、
//      `ε<sub>n</sub>`）；ne 的 display 规格拆成 { plain, html, latex,
//      from_display }。这里 plain 与 html 指向**同一个函数**，与
//      core/ne/legacyAdapter.js 的处理完全一致（适配层即 `{ plain: display,
//      html: display }`，且明确注释「与旧行为完全一致，不引入额外的标签剥离」）。
//      没有加 stripHtml：那会改变现有显示。latex 未给，由 resolve_display
//      从 html 转出（html_to_latex 已认 ω 与 <sup>/<sub>）。
//
//   2. **semiable 不移植**。CNF 的 semiable(e) = 「非 limit 且 dec(e) 不抛」。
//      ne 的 expand_single 对非 limit 节点一律算 `FS(expr, 0)` 并要求结果**严格
//      小于**自身，而 CNF 的 FS 在非 limit 分支上恰好就是 `dec(e)`：
//      凡 semiable(e) 为真者，ne 侧的可展开判定与旧引擎逐条同值
//      （实证见 .tmp-ne/verify-cnf-hardcut.mjs 第 6 节：真实树上的可展开性对照，
//      以及第 6b 节 400 个随机表达式上除 0 族外 FS 零差异）。
//      因此该字段被引擎既有分支完整吸收，**无需移植**，也不存在被丢弃的语义。
//      （唯一边界是 e === 0：旧引擎靠 able||semiable 短路从不把 0 交给 dec，
//      ne 却必然探测它 → 由第 4 条的那一行保护行兜住。）
//
//   3. **low 边界退役**。旧 init 给的是 `{ expr: ['e',0], low: [0], subitems: [] }`；
//      那个 `low: [0]` 是记号的私存下界，**不是**树节点（旧树上根本不出现 0）。
//      ne 里上界 = 「先根遍历下一个节点」（core/ne/tree.js get_bound），于是同一个
//      0 变成 1 的显式子节点。旧版把展开出的新项作为**兄弟**插进根列表，ne 把它
//      作为**子节点**挂下去——树形不同，但能展开出的序数相同。
//
//   4. **FS 对 0 返回自身**，属接口契约层。原因：ne 的 expand_single 对**非 limit 节点
//      一律**先算 `FS(expr, 0)` 试探，而远古引擎只对 `able || semiable` 的节点调
//      FS（core/engine.js expandTier 的 `if (!(ableHit || semiableHit)) return;`，
//      且 canExpandNode 对 0 也直接 false），所以 0 从未被递到 dec 上，dec(0)
//      的「0 无法减一」在远古行为里不可观测。ne 侧 0 是真节点（见第 3 条），
//      必然被探测 → tier 展开抛错。
//      返回自身 = 「不可展开」（引擎随后 `compare(res, expr) >= 0` → 视作不可展开），
//      与远古行为一致；legacyAdapter 的 make_legacy_FS 对不可展开输入同样返回自身。
//      实证（探针打印的调用序列）：init=['e',0] 做 tier=1 展开时，
//      FS(['e',0], 0) → 1 生成子节点 1；引擎随即对 1 再做一次 expand_single，
//      is_limit(1)=false → FS(1,0) 内部先 dec(0) 抛错。更进一步，只要 0 作为
//      节点留在树上（它正是 1 的基本列后继），后续任何一次展开都会递到 FS(0,0)。
//      详见 .tmp-ne/verify-cnf-hardcut.mjs 第 4/6 节（含去掉该行即失败的反证）。
// ============================================================================
import { register_notation } from '../../core/ne/registry.js';

// atom 开头字符
function isAtomStart(ch) {
  return (/[0-9]/.test(ch) || ch === 'w' || ch === 'e' || ch === 'z' || ch === 'h' || ch === '(');
}
function nextIsAtomStart(s, i) {
  let j = i;
  while (j < s.length && /\s/.test(s[j])) j++;
  return j < s.length && isAtomStart(s[j]);
}

// --------------------------------------------------------------------------
//  词法
// --------------------------------------------------------------------------
function tokenize(input) {
  const tokens = [];
  let i = 0;
  const s = input
    .replace(/ω/g, 'w')
    .replace(/[εϵ]/g, 'e')
    .replace(/ζ/g, 'z')
    .replace(/η/g, 'h')
    .replace(/epsilon/gi, 'e')
    .replace(/omega/gi, 'w')
    .replace(/zeta/gi, 'z')
    .replace(/eta/gi, 'h')
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/＋/g, '+')
    .replace(/\{/g, '(')
    .replace(/\}/g, ')');
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/[0-9]/.test(ch)) {
      let num = '';
      while (i < s.length && /[0-9]/.test(s[i])) { num += s[i]; i++; }
      const value = Number(num);
      if (!Number.isSafeInteger(value)) throw new Error('CNF 数字字面量超出安全整数范围');
      tokens.push({ type: 'num', value });
      if (nextIsAtomStart(s, i)) tokens.push({ type: 'imul' });
      continue;
    }
    if (ch === 'w') {
      tokens.push({ type: 'w' });
      i++;
      if (nextIsAtomStart(s, i)) tokens.push({ type: 'imul' });
      continue;
    }
    if (ch === 'e' || ch === 'z' || ch === 'h') {
      tokens.push({ type: ch });
      i++;
      continue;
    }
    if (ch === '_') {
      tokens.push({ type: '_' });
      i++;
      continue;
    }
    if (ch === '^' || ch === '*' || ch === '+' || ch === '(' || ch === ')') {
      tokens.push({ type: ch });
      i++;
      continue;
    }
    throw new Error(`无法识别的字符: ${ch}`);
  }
  tokens.push({ type: 'eof' });
  return tokens;
}

// --------------------------------------------------------------------------
//  语法分析
// --------------------------------------------------------------------------
function parse(input) {
  const str = String(input).trim();
  if (!str) throw new Error('CNF 表达式为空');
  const tokens = tokenize(str);
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseExpr() {
    let e = parseTerm();
    while (peek().type === '+') {
      next();
      e = ['+', e, parseTerm()];
    }
    return e;
  }
  function parseTerm() {
    let t = parsePow();
    while (peek().type === '*') {
      next();
      t = ['*', t, parsePow()];
    }
    return t;
  }
  function parsePow() {
    const b = parseImul();
    if (peek().type === '^') {
      next();
      return ['^', b, parsePow()];
    }
    return b;
  }
  function parseImul() {
    let a = parseAtom();
    while (peek().type === 'imul') {
      next();
      a = ['*', a, parseAtom()];
    }
    return a;
  }
  function parseAtom() {
    const t = peek();
    if (t.type === 'num') { next(); return t.value; }
    if (t.type === 'w') { next(); return 'w'; }
    if (t.type === 'e' || t.type === 'z' || t.type === 'h') {
      const isEps = t.type === 'e', isZeta = t.type === 'z';
      next();
      let sub = null;
      const p = peek();
      if (p.type === '_') {
        next();
        if (peek().type === '(') {
          next();
          sub = parseExpr();
          if (peek().type !== ')') throw new Error('缺少右括号 )');
          next();
        } else {
          sub = parseAtom();
        }
      } else if (p.type === 'num' || p.type === 'w' || p.type === 'e' || p.type === 'z' || p.type === 'h') {
        sub = parseAtom();
      } else if (p.type === '(') {
        next();
        sub = parseExpr();
        if (peek().type !== ')') throw new Error('缺少右括号 )');
        next();
      }
      if (sub === null) throw new Error(isEps ? 'ε 必须带下标（如 e0、ee0、e_w）' : isZeta ? 'ζ 必须带下标（如 z0、zz0、z_w）' : 'η 必须带下标（如 h0、hh0、h_w）');
      return isEps ? ['e', sub] : isZeta ? ['z', sub] : ['h', sub];
    }
    if (t.type === '(') {
      next();
      const e = parseExpr();
      if (peek().type !== ')') throw new Error('缺少右括号 )');
      next();
      return e;
    }
    if (t.type === 'eof') throw new Error('表达式意外结束');
    throw new Error(`此处不允许出现 ${t.type}`);
  }
  const expr = parseExpr();
  if (peek().type !== 'eof') throw new Error(`表达式末尾有多余内容: ${peek().type}`);
  return cleanup(expr);
}

// --------------------------------------------------------------------------
//  display
// --------------------------------------------------------------------------
function fmt(e, parentPrec, inExp) {
  if (typeof e === 'number') return String(e);
  if (e === 'w') return 'ω';
  const op = e[0];
  if (op === 'e') return 'ε<sub>' + fmt(e[1], 0, true) + '</sub>';
  if (op === 'z') return 'ζ<sub>' + fmt(e[1], 0, true) + '</sub>';
  if (op === 'h') return 'η<sub>' + fmt(e[1], 0, true) + '</sub>';
  const prec = op === '+' ? 0 : op === '*' ? 1 : 2;
  if (inExp) {
    if (op === '+') return fmt(e[1], 0, true) + '+' + fmt(e[2], 0, true);
    if (op === '*') return fmt(e[1], 1, true) + '·' + fmt(e[2], 2, true);
    return fmt(e[1], 3, true) + '<sup>' + fmt(e[2], 2, true) + '</sup>';
  }
  let s;
  if (op === '+') s = fmt(e[1], 0, false) + '+' + fmt(e[2], 0, false);
  else if (op === '*') s = fmt(e[1], 1, false) + '·' + fmt(e[2], 2, false);
  else s = fmt(e[1], 3, false) + '<sup>' + fmt(e[2], 2, true) + '</sup>';
  return parentPrec > prec ? `(${s})` : s;
}
function display(expr) {
  return fmt(expr, 0, false);
}

// --------------------------------------------------------------------------
//  标准化（仅用于比较）
// --------------------------------------------------------------------------
// 系数用 BigInt：即使每个字面量安全，中间结果也可能超出 Number 的精度。
// 限制系数大小，避免例如 2^9007199254740991 耗尽内存。
const COEFF_LIMIT = 1n << 65536n;
const MAX_TERMS = 1024;
function checkedCoeff(n) {
  if (n >= COEFF_LIMIT) throw new RangeError('CNF 标准化的系数过大');
  return n;
}
function cnfNat(n) { return n > 0 ? [[[], BigInt(n)]] : []; }
function cnfIsOne(c) { return c.length === 1 && c[0][0].length === 0 && c[0][1] === 1n; }
function isFp(x) { return x !== null && typeof x === 'object' && (x.t === 'E' || x.t === 'Z' || x.t === 'H'); }
function asList(x) { return isFp(x) ? [[x, 1n]] : x; }

function extractFp(x) {
  while (!isFp(x)) {
    if (Array.isArray(x) && x.length > 0) { x = x[0][0]; continue; }
    return null;
  }
  return { t: x.t, a: x.a };
}
function cmpExpOne(L, Fp) {
  if (!Array.isArray(L) || L.length === 0) return -1;
  const Y1 = L[0][0], k1 = L[0][1];
  const c = cmpExp(Y1, Fp);
  if (c !== 0) return c;
  if (k1 > 1n) return 1;
  if (L.length > 1) return 1;
  return 0;
}
function fpTail(x, y) {
  const fx = isFp(x), fy = isFp(y);
  if (fx && fy) return 0;
  if (fx) return -cmpExpOne(y, x);
  if (fy) return cmpExpOne(x, y);
  return cmpCnf(x, y);
}
function cmpExp(x, y) {
  const fx = extractFp(x), fy = extractFp(y);
  if (fx === null && fy === null) return cmpCnf(x, y);
  if (fx === null) return -1;
  if (fy === null) return 1;
  if (fx.t === 'Z' && fy.t === 'Z') {
    const c = compare(fx.a, fy.a);
    return c !== 0 ? c : fpTail(x, y);
  }
  if (fx.t === 'E' && fy.t === 'E') {
    const c = compare(fx.a, fy.a);
    return c !== 0 ? c : fpTail(x, y);
  }
  if (fx.t === 'H' && fy.t === 'H') {
    const c = compare(fx.a, fy.a);
    return c !== 0 ? c : fpTail(x, y);
  }
  if (fx.t === 'E' && fy.t === 'Z') {
    const c = compare(fx.a, ['z', fy.a]);
    if (c !== 0) return c;
    return fpTail(x, y);
  }
  if ((fx.t === 'E' || fx.t === 'Z') && fy.t === 'H') {
    const c = compare(fx.a, ['h', fy.a]);
    if (c !== 0) return c;
    return fpTail(x, y);
  }
  return -cmpExp(y, x);
}
function cmpCnf(a, b) {
  const m = Math.min(a.length, b.length);
  for (let i = 0; i < m; i++) {
    const ce = cmpExp(a[i][0], b[i][0]);
    if (ce !== 0) return ce;
    if (a[i][1] !== b[i][1]) return a[i][1] > b[i][1] ? 1 : -1;
  }
  if (a.length !== b.length) return a.length > b.length ? 1 : -1;
  return 0;
}
function normAdd(a, b) {
  if (a.length === 0) return b.slice();
  if (b.length === 0) return a.slice();
  const F1 = b[0][0];
  let cut = a.length;
  while (cut > 0 && cmpExp(a[cut - 1][0], F1) < 0) cut--;
  if (cut === 0) return b.slice();
  const merge = cmpExp(a[cut - 1][0], F1) === 0;
  if (cut + b.length - Number(merge) > MAX_TERMS) {
    throw new RangeError('CNF 标准化的项数过多');
  }
  const res = a.slice(0, cut);
  if (merge) res[cut - 1] = [F1, checkedCoeff(a[cut - 1][1] + b[0][1])];
  return res.concat(merge ? b.slice(1) : b);
}
function isZeroExp(e) { return Array.isArray(e) && e.length === 0; }
function normMul(a, b) {
  if (a.length === 0 || b.length === 0) return [];
  const [leadExp, leadCoeff] = a[0];
  const prefix = [];
  for (const [exp, coeff] of b) {
    // α·k：只放大首项系数，最后一份 α 的尾部保留。
    if (isZeroExp(exp)) {
      return normAdd(prefix, [[leadExp, checkedCoeff(leadCoeff * coeff)], ...a.slice(1)]);
    }
    // α·ω^β = ω^(leadExp(α)+β)（β>0）。右加在第二个参数上严格递增，
    // 因此结果仍按降序排列，无须逐项合并。
    prefix.push([normAdd(asList(leadExp), asList(exp)), coeff]);
  }
  return prefix;
}
function normPowFinite(a, n) {
  let r = cnfNat(1);
  while (n > 0n) {
    if (n & 1n) r = normMul(r, a);
    n >>= 1n;
    if (n > 0n) a = normMul(a, a);
  }
  return r;
}
function normPow(a, b) {
  if (b.length === 0 || cnfIsOne(a)) return cnfNat(1);
  if (a.length === 0) return [];
  // β = λ+n（λ 为 0 或非零极限）；不能把有限尾项 n 并入主指数。
  const [lastExp, lastCoeff] = b[b.length - 1];
  const tail = isZeroExp(lastExp) ? lastCoeff : 0n;
  const limit = tail > 0n ? b.slice(0, -1) : b;
  if (limit.length === 0) return normPowFinite(a, tail);
  const leadExp = a[0][0];
  // 无限 α：α^λ = ω^(leadExp(α)·λ)。有限 α>1：若 λ=ω·q，则 α^λ=ω^q；
  // 求 q 时将每个正有限指数减一，无限指数保持不变（1+δ=δ）。
  const power = isZeroExp(leadExp)
    ? limit.map(([exp, coeff]) => [
      !isFp(exp) && exp.length === 1 && isZeroExp(exp[0][0]) ? cnfNat(exp[0][1] - 1n) : exp,
      coeff,
    ])
    : normMul(asList(leadExp), limit);
  const limitPower = [[power, 1n]];
  return tail === 0n ? limitPower : normMul(limitPower, normPowFinite(a, tail));
}
function norm(e) {
  if (typeof e === 'number') return cnfNat(e);
  if (e === 'w') return [[cnfNat(1), 1n]];
  const op = e[0];
  if (op === 'e') return [[{ t: 'E', a: e[1] }, 1n]];
  if (op === 'z') return [[{ t: 'Z', a: e[1] }, 1n]];
  if (op === 'h') return [[{ t: 'H', a: e[1] }, 1n]];
  if (op === '+') return normAdd(norm(e[1]), norm(e[2]));
  if (op === '*') return normMul(norm(e[1]), norm(e[2]));
  return normPow(norm(e[1]), norm(e[2]));
}
function compare(a, b) {
  if (a === b) return 0;
  const x = boundedFinite(a), y = boundedFinite(b);
  if (x !== null && y !== null) {
    if (x !== y) return x < y ? -1 : 1;
    if (x <= DECIMAL_LIMIT) return 0;
    // For powers of the same natural base (>1), compare the exponents exactly.
    // In particular adjacent finite terms of an iterated power need no huge BigInt.
    if (a[0] === '^' && b[0] === '^' && typeof a[1] === 'number' && a[1] > 1 && a[1] === b[1]) {
      return compare(a[2], b[2]);
    }
  } else if (x !== null || y !== null) {
    return x !== null ? -1 : 1;
  }
  return cmpCnf(norm(a), norm(b));
}

// --------------------------------------------------------------------------
//  化简（只做恒等式，不合并纯数值）
// --------------------------------------------------------------------------
function cleanup(e) {
  if (typeof e === 'number') return e;
  if (e === 'w') return e;
  const op = e[0];
  if (op === 'e') return ['e', cleanup(e[1])];
  if (op === 'z') return ['z', cleanup(e[1])];
  if (op === 'h') return ['h', cleanup(e[1])];
  const a = cleanup(e[1]);
  const b = cleanup(e[2]);
  if (op === '+') {
    if (a === 0) return b;
    if (b === 0) return a;
    if (b && b[0] === '+') {
      return cleanup(['+', ['+', a, b[1]], b[2]]);
    }
    return ['+', a, b];
  }
  if (op === '*') {
    if (a === 0 || b === 0) return 0;
    if (b === 1) return a;
    return ['*', a, b];
  }
  // '^'
  if (b === 0) return 1;
  if (a === 0) return 0;
  if (a === 1) return 1;
  if (b === 1) return a;
  return ['^', a, b];
}

// --------------------------------------------------------------------------
//  有限性判断（表达式是否仅由自然数构成，不含ω/ε/ζ/η）
// --------------------------------------------------------------------------
const DECIMAL_LIMIT = 2147483648n;
const ABOVE_LIMIT = DECIMAL_LIMIT + 1n;
const finiteCache = new WeakMap();
const cap = n => n > DECIMAL_LIMIT ? ABOVE_LIMIT : n;

// null = transfinite, ABOVE_LIMIT = a finite value > DECIMAL_LIMIT (not its value).
// Saturate after each operation. Exponentiation thus never allocates a huge integer.
function boundedFinite(e) {
  if (typeof e === 'number') return cap(BigInt(e));
  if (e === 'w') return null;
  if (finiteCache.has(e)) return finiteCache.get(e);
  const [op, left, right] = e;
  let result = null;
  if (op === '+' || op === '*' || op === '^') {
    const a = boundedFinite(left), b = boundedFinite(right);
    if (op === '+') {
      if (a !== null && b !== null) result = cap(a + b);
    } else if (op === '*') {
      if (a === 0n || b === 0n) result = 0n;
      else if (a !== null && b !== null) result = cap(a * b);
    } else if (b === 0n || a === 1n) {
      result = 1n;
    } else if (a === 0n) {
      result = 0n;
    } else if (a !== null && b !== null) {
      if (b > 31n) result = ABOVE_LIMIT;
      else result = cap(a ** b);
    }
  }
  finiteCache.set(e, result);
  return result;
}

function keepFormula(e) {
  const n = boundedFinite(e);
  if (n !== null) return n > DECIMAL_LIMIT;
  return Array.isArray(e) && (keepFormula(e[1]) || (e.length === 3 && keepFormula(e[2])));
}

function isFinite(e) {
  if (typeof e === 'number') return true;
  if (e === 'w') return false;
  const op = e[0];
  if (op === 'e' || op === 'z' || op === 'h') return false;
  return isFinite(e[1]) && isFinite(e[2]);
}

// --------------------------------------------------------------------------
//  极限/后继判断（新规）
// --------------------------------------------------------------------------
function isLimit(e) {
  e = cleanup(e);
  if (typeof e === 'number') return false;
  if (e === 'w') return true;
  const op = e[0];
  if (op === 'e' || op === 'z' || op === 'h') return true;
  if (op === '+') return isLimit(e[2]);
  if (op === '*') return isLimit(e[1]) || isLimit(e[2]);
  if (op === '^') {
    const b = e[2];
    return !( isFinite(b) && !isLimit(e[1]) );
  }
  return false;
}

// 远古 semiable(e)：非 limit 且 dec(e) 可算（即「后继半展开」判定）。
// ne 不移植此字段：expand_single 对非 limit 节点直接算 FS(e, 0)（=== dec(e)）
// 并要求严格小于自身，语义已由引擎既有分支吸收。保留原实现仅作对照注释：
//
//   function semiable(e) {
//     if (isLimit(e)) return false;
//     try { dec(e); return true; } catch (_) { return false; }
//   }
//
// （不等价的角落见文件头第 2 条。）

// --------------------------------------------------------------------------
//  前驱函数 dec(α) = α-1  (α 为后继序数)
// --------------------------------------------------------------------------
function dec(e) {
  e = cleanup(e);
  const n = boundedFinite(e);
  if (n !== null) {
    if (n === 0n) throw new Error('0 无法减一');
    if (n > DECIMAL_LIMIT) throw new RangeError('CNF 大数保留公式，不展开前驱');
    return Number(n - 1n);
  }
  const op = e[0];
  if (op === '+') {
    return cleanup(['+', e[1], dec(e[2])]);
  }
  if (op === '*') {
    const a = e[1], b = e[2];
    const bdec = dec(b);
    const adec = dec(a);
    if (bdec === 0) {
      return adec;
    } else {
      return cleanup(['+', cleanup(['*', a, bdec]), adec]);
    }
  }
  if (op === '^') {
    const a = e[1], b = e[2];
    // 后继幂的指数有限；过大时，逐次取前驱会构造过长的表达式。
    if (norm(b)[0][1] > 256n) throw new RangeError('CNF 幂的指数过大，无法展开前驱');
    const bdec = dec(b);
    const powPart = cleanup(['^', a, bdec]);
    const mulPart = cleanup(['*', powPart, a]);
    return dec(mulPart);
  }
  throw new Error('非后继表达式');
}

// --------------------------------------------------------------------------
//  塔构造
// --------------------------------------------------------------------------
// 花费和索引成正比的塔才需要这个上限；例如 ω[n]=n 不受它限制。
const MAX_TOWER_HEIGHT = 256;
function checkTowerHeight(n) {
  if (n > MAX_TOWER_HEIGHT) throw new RangeError(`CNF 基本列的塔高超过 ${MAX_TOWER_HEIGHT}`);
}
function towerW(h) {
  checkTowerHeight(h);
  if (h <= 0) return 1;
  let t = 'w';
  for (let i = 1; i < h; i++) t = ['^', 'w', t];
  return t;
}
function towerEfromPred(pred, n) {
  checkTowerHeight(n);
  if (n === 0) return cleanup(['+', ['e', pred], 1]);
  let t = cleanup(['+', ['e', pred], 1]);
  for (let i = 0; i < n; i++) t = ['^', 'w', t];
  return t;
}
function towerZfromPred(pred, n) {
  checkTowerHeight(n);
  if (n === 0) return cleanup(['+', ['z', pred], 1]);
  let t = cleanup(['+', ['z', pred], 1]);
  for (let i = 0; i < n; i++) t = ['e', t];
  return t;
}
function towerHfromPred(pred, n) {
  checkTowerHeight(n);
  if (n === 0) return cleanup(['+', ['h', pred], 1]);
  let t = cleanup(['+', ['h', pred], 1]);
  for (let i = 0; i < n; i++) t = ['z', t];
  return t;
}
function towerZ0(n) {
  checkTowerHeight(n);
  if (n <= 0) return 0;
  let t = 0;
  for (let i = 0; i < n; i++) t = ['e', t];
  return t;
}
function towerH0(n) {
  checkTowerHeight(n);
  if (n <= 0) return 0;
  let t = 0;
  for (let i = 0; i < n; i++) t = ['z', t];
  return t;
}

// --------------------------------------------------------------------------
//  基本序列 FS（新规）
// --------------------------------------------------------------------------
function FS(e, n) {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError('CNF 基本列索引必须是非负安全整数');
  if (keepFormula(e)) return e;
  e = cleanup(e);
  // ne 引擎也会试探 0；返回自身表示没有更小的项。
  if (e === 0) return e;
  if (!isLimit(e)) {
    return dec(e);
  }
  if (e === 'w') return n;
  const op = e[0];
  if (op === '+') {
    return cleanup(['+', e[1], FS(e[2], n)]);
  }
  if (op === '*') {
    const a = e[1], b = e[2];
    if (isLimit(b)) {
      return cleanup(['*', a, FS(b, n)]);
    } else {
      return cleanup(['+', cleanup(['*', a, dec(b)]), FS(a, n)]);
    }
  }
  if (op === '^') {
    const a = e[1], b = e[2];
    if (isLimit(b)) {
      return cleanup(['^', a, FS(b, n)]);
    } else {
      const inner = cleanup(['^', a, dec(b)]);
      return FS(cleanup(['*', inner, a]), n);
    }
  }
  if (op === 'e') {
    const a = e[1];
    if (isLimit(a)) {
      return ['e', FS(a, n)];
    } else {
      if (a === 0) {
        return towerW(n);
      } else {
        const pred = dec(a);
        return towerEfromPred(pred, n);
      }
    }
  }
  if (op === 'z') {
    const a = e[1];
    if (isLimit(a)) {
      return ['z', FS(a, n)];
    } else {
      if (a === 0) {
        return towerZ0(n);
      } else {
        const pred = dec(a);
        return towerZfromPred(pred, n);
      }
    }
  }
  if (op === 'h') {
    const a = e[1];
    if (isLimit(a)) {
      return ['h', FS(a, n)];
    } else {
      if (a === 0) {
        return towerH0(n);
      } else {
        const pred = dec(a);
        return towerHfromPred(pred, n);
      }
    }
  }
  throw new Error(`暂不支持展开: ${JSON.stringify(e)}`);
}

// --------------------------------------------------------------------------
//  注册
// --------------------------------------------------------------------------
export const CNF = {
  id: 'cnf',
  name: 'Cantor normal form',
  category_id: 'category-bss',
  // 远古 display 返回的就是 HTML；适配层用同一函数填 plain/html，
  // 这里保持一致（不引入 stripHtml，不改变现有显示）。
  display: { plain: display, html: display, from_display: parse },
  is_limit: isLimit,
  compare,
  normalize: norm,
  keepFormula,
  can_expand: (e) => !keepFormula(e),
  FS,
  init: () => [['e', 0]],
  // 旧版把 parse/display 旁挂在记号上供调试；ne 原版无 debug 字段，
  // 这里保留以免旧侧调试入口消失（引擎不读 debug）。
  debug: { parse, display },
};

register_notation(CNF);
