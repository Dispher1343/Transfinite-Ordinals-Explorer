export const CNF_COMPARE_VIEW = 'cnf-normalized';

/** Shared by both explorers. Render the comparison value without mutating the source. */
export function formatCnfComparison(notation, expr) {
  const normalize = notation._def?.normalize ?? notation.normalize;
  if (!normalize) return '';
  const definition = notation._def ?? notation;
  const formula = () => (definition.display.html ?? definition.display)(expr);
  if (definition.keepFormula?.(expr)) return formula();
  const keepSymbolic = Symbol('CNF 系数保留公式');
  const decimal = (coefficient) => {
    if (coefficient > 2147483648n) throw keepSymbolic;
    return String(coefficient);
  };
  const parts = [];
  let length = 0;
  const append = (text) => {
    length += text.length;
    if (length > 65536) throw new RangeError('CNF 标准化结果过长');
    parts.push(text);
  };
  const atom = (exp) => {
    // ω^α = α for ε/ζ/η atoms, also through nested singleton ω-powers.
    while (Array.isArray(exp) && exp.length === 1 && exp[0][1] === 1n) exp = exp[0][0];
    return Array.isArray(exp) ? null : exp;
  };
  const rank = { E: 0, Z: 1, H: 2 };
  const resolvedAtoms = new WeakMap();
  const resolveAtom = (fixed) => {
    if (resolvedAtoms.has(fixed.a)) {
      const byType = resolvedAtoms.get(fixed.a);
      if (byType[fixed.t]) return byType[fixed.t];
    }
    const index = normalize(fixed.a);
    const inner = atom(index);
    // Resolve nested aliases first, e.g. ε_(ε_ζ₀) = ζ₀.
    const resolved = inner && fixed.t !== 'H' ? resolveAtom(inner) : null;
    const result = resolved && rank[resolved.type] > rank[fixed.t] ? resolved : { type: fixed.t, index };
    if (fixed.a && typeof fixed.a === 'object') {
      const byType = resolvedAtoms.get(fixed.a) ?? {};
      byType[fixed.t] = result;
      resolvedAtoms.set(fixed.a, byType);
    }
    return result;
  };
  const renderAtom = (fixed) => {
    const { type, index } = resolveAtom(fixed);
    append({ E: 'ε', Z: 'ζ', H: 'η' }[type] + '<sub>');
    render(index);
    append('</sub>');
  };
  const render = (terms) => {
    const fixed = atom(terms);
    if (fixed) {
      renderAtom(fixed);
      return;
    }
    if (!terms.length) append('0');
    terms.forEach(([exp, coeff], i) => {
      if (i) append('+');
      if (Array.isArray(exp) && exp.length === 0) {
        append(decimal(coeff));
        return;
      }
      const fixedExp = atom(exp);
      if (fixedExp) {
        renderAtom(fixedExp);
      } else {
        append('ω');
        if (!(exp.length === 1 && exp[0][0].length === 0 && exp[0][1] === 1n)) {
          append('<sup>');
          render(exp);
          append('</sup>');
        }
      }
      if (coeff !== 1n) append('·' + decimal(coeff));
    });
  };
  try {
    render(normalize(expr));
    return parts.join('');
  } catch (error) {
    if (error === keepSymbolic) return formula();
    if (error instanceof RangeError) return '（标准化超出显示范围）';
    throw error;
  }
}
