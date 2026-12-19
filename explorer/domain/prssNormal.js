// PrSS is a preorder list of depths. A forest denotes the ordinal sum of its
// trees, and a tree with child forest F denotes ω^|F| (a leaf denotes 1).
// Within either depth convention, normalized forests compare in numeric
// lexicographic order: the first different exponent decides recursively;
// ending a subtree is smaller than continuing it at a deeper level.

// Both trees are stored backwards in out, with their roots at the high end.
function smaller(out, left, right) {
  let i = left.end - 1, j = right.end - 1;
  while (i >= left.start && j >= right.start) {
    if (out[i] !== out[j]) return out[i] < out[j];
    i--;
    j--;
  }
  return j >= right.start;
}

/** Return a fresh Cantor-normal PrSS sequence, retaining the 0/1 base. */
export function normalizePrSS(expr) {
  if (!Array.isArray(expr)) throw new TypeError('PrSS 需要数列');
  if (!expr.length) return [];
  const base = expr[0];
  if (base === Infinity && expr.length === 1) return [Infinity]; // ε₀
  if (base !== 0 && base !== 1) throw new RangeError('PrSS 首项必须是 0 或 1');
  // Equivalent to the nearest-smaller-parent check in notation/ne/PrSS.js.
  for (let i = 1; i < expr.length; i++) {
    const d = expr[i];
    if (!Number.isSafeInteger(d) || d < base || d > expr[i - 1] + 1) {
      throw new RangeError(`PrSS 第 ${i + 1} 项深度无效：不得低于首项或向上跳级`);
    }
  }

  // Reverse preorder visits children before parents. The stack partitions
  // the reversed output into completed trees; merge children without copying.
  const out = [], trees = [];
  for (let i = expr.length - 1; i >= 0; i--) {
    const depth = expr[i];
    while (trees.length && trees.at(-1).depth > depth) trees.pop();
    const right = trees.at(-1);
    const start = right?.end ?? 0;
    out.push(depth);
    const tree = {depth, start, end: out.length};
    // The normalized suffix starts with its largest summand. For α < β,
    // ω^α + ω^β = ω^β; equal terms must both survive as a coefficient.
    if (right?.depth === depth && smaller(out, tree, right)) out.length = start;
    else trees.push(tree);
  }
  return out.reverse();
}
