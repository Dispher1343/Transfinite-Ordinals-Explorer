// Adapted from T-1Y标准化v3.1.html — user-supplied offline calculator.
function cmp(x,y){
    if(x===y)return 0;
    for(let i=0;i<Math.min(x.length,y.length);i++){
        const c=cmp(x[i],y[i]);if(c)return c;
    }
    return Math.sign(x.length-y.length);
}
const pyEqual=(x,y)=>cmp(x,y)===0,pyLess=(x,y)=>cmp(x,y)<0,
    pyLessEqual=(x,y)=>cmp(x,y)<=0,pyGreaterEqual=(x,y)=>cmp(x,y)>=0;
function process(Lm){
    let Lm2=[],current_seg=[Lm[0]];
    let current_key = Lm[0][0];

    for (let idx = 1; idx < Lm.length; idx++) {
        let sublist = Lm[idx];
        if (pyEqual(sublist[0], current_key)) {
            current_seg.push(sublist);
        } else {
            Lm2.push(current_seg);
            current_seg = [sublist];
            current_key = sublist[0];
        }
    }
    Lm2.push(current_seg);

    // 步骤2：对每一段进行过滤
    let Lm3 = [];
    for (let seg of Lm2) {
        if (seg.length <= 1) {
            Lm3.push(seg);
        } else {
            let kept_reversed = [seg[seg.length - 1]];
            let last = seg[seg.length - 1];
            for (let i = seg.length - 2; i >= 0; i--) {
                let item = seg[i];
                if (pyGreaterEqual(item, last)) { // item >= last
                    kept_reversed.push(item);
                    last = item;
                }
            }
            Lm3.push(kept_reversed.reverse());
        }
    }

    // 步骤3：扁平化
    let Lm4 = [];
    for (let seg of Lm3) {
        for (let sub of seg) {
            Lm4.push(sub);
        }
    }

    // 步骤4：合并处理得到 Lm5（最新版）
    let Lm5 = [];
    for (let i of Lm4) {
        if (Lm5.length === 0) {
            Lm5 = i;
        } else {
            let a1;
            if (pyEqual(Lm5[0], i[0])) {
                a1 = Lm5;
            } else if (Lm5.length === 1 || pyGreaterEqual(Lm5[0], Lm5[1])) {
                a1 = [i[0]].concat(Lm5);
            } else {
                a1 = [i[0]].concat(Lm5.slice(1));
            }
            if (pyLess(a1, i)) {
                Lm5 = i;
            } else {
                Lm5 = Lm5.concat(i);
            }
        }
    }
    return Lm5;
}

// ---------- std 函数（最新版严格对译） ----------
export function std(L) {
    if (L.length === 0) return L;
    const n = L.length;
    let j = 0;
    let Lm = [];
    for (let i = 0; i < n; i++) {
        L[i] = std(L[i]);
        if (Lm.length > 0 &&
            Lm[Lm.length - 1].length > 1 &&
            pyLess(Lm[Lm.length - 1][Lm[Lm.length - 1].length - 2], Lm[Lm.length - 1][Lm[Lm.length - 1].length - 1]) &&
            pyLess(Lm[Lm.length - 1][Lm[Lm.length - 1].length - 1], L[i])) {
            Lm[Lm.length - 1][Lm[Lm.length - 1].length - 1] = L[i];
        } else if (pyLessEqual(L[i], L[j])) {
            j = i;
            if (Lm.length) {
                Lm[Lm.length - 1] = [Lm[Lm.length - 1][0]].concat(
                    std(Lm[Lm.length - 1].slice(1))
                );
                // 检查并删除中间元素
                if (Lm[Lm.length - 1].length > 2 &&
                    pyLess(Lm[Lm.length - 1][0], Lm[Lm.length - 1][1]) &&
                    pyLess(Lm[Lm.length - 1][1], Lm[Lm.length - 1][2])) {
                    Lm[Lm.length - 1].splice(1, 1);
                }
            }
            Lm.push([L[i]]);
        } else {
            Lm[Lm.length - 1].push(L[i]);
        }
    }

    Lm[Lm.length - 1] = [Lm[Lm.length - 1][0]].concat(
        std(Lm[Lm.length - 1].slice(1))
    );
    // 检查并删除中间元素
    if (Lm[Lm.length - 1].length > 2 &&
        pyLess(Lm[Lm.length - 1][0], Lm[Lm.length - 1][1]) &&
        pyLess(Lm[Lm.length - 1][1], Lm[Lm.length - 1][2])) {
        Lm[Lm.length - 1].splice(1, 1);
    }

    let Lo = process(Lm);

    let stack = [];
    for (let x of Lo) {
        stack.push(x);
        while (stack.length >= 3 &&
               pyLess(stack[stack.length - 3], stack[stack.length - 2]) &&
               pyLess(stack[stack.length - 2], stack[stack.length - 1])) {
            stack.splice(stack.length - 2, 1);
        }
    }
    Lo = stack;
    return Lo;
}
