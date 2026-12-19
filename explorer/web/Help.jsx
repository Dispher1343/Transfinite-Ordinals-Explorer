import React,{useState} from 'react';
import {Panel} from './settings.jsx';
import {catalogEntries,typesetPhi} from '../domain/catalog.js';

const sections=[
 ['快速开始',[
  ['输入与建树','新建一行，输入记号名按 Enter，使用它的初始数据。记号名后加空格和表达式可指定起点。也可以输入 tree 加记号名。','BMS','PrSS 0,1,2','ω^ω'],
  ['输入候选','点击空白输入栏浏览记号。输入名称或别名前缀筛选，按 ↑↓ 选择、Tab 补全，或点候选。Esc 收起。完整名称按 Enter 直接建树。Veblen、phi 都指向 BHO𝜑。','Veblen','phi v(1,0)'],
  ['记号列表','输入 list 或 /list，按名称、别名、极限或分类搜索。点「建树」创建展开树；只有一个搜索结果时也可按 Enter。康托式直接输入，不列在 list 中。','list'],
  ['工作区行','左侧箭头收起整行，右上角复制或移除。恢复删除可找回上一次删除的行。修改已有树的输入后按 Enter 会另建一行；Esc 恢复，确认替换才覆盖当前树。'],
  ['打开帮助','点右上角问号，或输入 help、/help 后按 Enter。点任意示例在工作区末尾试用，保留已有内容。']
 ]],
 ['输入语法',[
  ['BMS 两种写法','括号内用逗号分隔各行；简写用空格分列，a 到 f 代表 10 到 15，括号表示多位整数。0 a1 与 0 (10)1 的第二列相同。','BMS (0,0)(1,1,1)(2,1)','0 111 21'],
  ['康托式与 Veblen','w、e、z 表示 ω、ε、ζ；^ 表示乘方，* 或 · 表示乘法。f、v 都代表 𝜑。只有相应记号支持的运算才能使用。','2^w^2','e0','BHO𝜑 v(1,0)'],
  ['OCF 的大小写','p 代表 ψ，p1(0) 的 1 是下标。W 代表 Ω，W2 是 Ω·2，W_2 是 Ω₂。显示菜单可在简式与原始 ψ 式之间切换。','BOCF p(W^W)','MOCF p(W2)','NOCF p(W_2)'],
  ['序列与 Hydra','序列项之间用逗号分隔，T-1Y 支持嵌套括号。PSS-Hydra 使用从 1 开始的 p 标号；p1 表示 p1(0)。','T-1Y 0,(0,1)','PSS-Hydra p1(p2+p2)','HPrSS 1,3']
 ]],
 ['展开与键盘',[
  ['单步与折叠','点表达式或 [+] 展开一次；[−] 收起已有子项，[▸] 再次显示。树形线表示层级。∅ 是空表达式，Limit 表示记号的极限起点。'],
  ['预览基本列','鼠标悬停或手机长按，查看极限项的前五项基本列，或后继项的前驱。下次展开会考虑树中已有项，所以可能不是基本列第一项。预览不改变进度。'],
  ['注释与键盘','在已生效输入栏按 ↓ 进入注释，或点 [✎]。↑ / ↓ 在可见节点间移动，Enter 展开并保留光标，Ctrl+H 切换子项，Esc 返回输入栏。左右键用于编辑文字。'],
  ['跳转','在树上方输入目标后按 Enter。已有项会直接定位；未出现时尝试展开并核对结果。超过本次搜索范围会保留原树。试试在 PrSS 的初始树上跳转到 0,1,2。','PrSS']
 ]],
 ['对比与互译',[
  ['显示与对比','显示切换原式的写法；对比在右侧附上标准式或另一记号的译式，不覆盖注释。可选目标因来源记号而异。','PrSS 0,0,1','BHO𝜑 𝜑(𝜑(1,0))'],
  ['一行互译','输入 互译、translate 或 convert，再加来源和表达式。BMS 简写可省略来源。结果随输入更新，只列能转换的目标；右侧按钮复制文本。','互译 0 11 21 3 21 11','互译 BOCF p(W^W)'],
  ['LPrSS 与 HPrSS','默认从 1 开始，可切换到零基序列。LPrSS 按数列展开，旧版矩阵树以 LPrSS-Hydra 保留。PrSS 可在对比菜单选康托式。','LPrSS 1,4,3,5,7,8','PrSS 0,1,2,0'],
  ['无法转换','先核对来源记号与标准式。目标记号的范围有限；超出范围或非标准表达式可能没有译式。']
 ]],
 ['山脉图',[
  ['绘图 draw','输入以 1 开始、逗号分隔的正整数序列。修改数字时原地重绘。用 − / + 缩放，点击百分比恢复原始大小。','draw 1,2,5,16,69','draw 1,3,4,3'],
  ['高度与规模','纵向行标最高为 ω⁶⁴。数字 69 可以直接输入；若节点太多或画面过大，请分段绘制。']
 ]],
 ['保存与设置',[
  ['工作区 JSON','顶部导出保存全部行、草稿、节点、折叠状态、注释和展开进度。导入追加到末尾。浏览器只在本机保存，换设备前先导出。'],
  ['单树 CSV','树设置中导出原式、注释两列。导入后按大小排列到新树，含逗号的表达式用双引号包住。CSV 不保存展开层级，继续上次探索请用 JSON。'],
  ['主题与长行','右上角设置可换主题、调字号。默认整棵树横向滚动，也可改为换行。手机上左右滑动查看长式。'],
  ['自定义记号','主设置里粘贴自包含的 NE 定义或读取 .js，检查 id、display、compare、is_limit、FS 和 init，再点运行并注册。代码会在本机执行并在下次打开时重载，只使用可信代码。跨设备恢复前先注册相同定义。']
 ]]
];
export function Help({close,run}){
  const [query,setQuery]=useState('');
  const topics=[...sections,['记号速查',catalogEntries().map(e=>[typesetPhi(e.input),[e.title,...e.aliases,e.limit&&'极限 '+e.limit].filter(Boolean).join(' · '),typesetPhi(e.input)])]];
  const key=query.trim().toLowerCase();
  const shown=topics.map(([title,items])=>[title,items.filter(item=>[title,...item].join(' ').toLowerCase().includes(key))]).filter(([,items])=>items.length);
  return <Panel title="序数探索器 · 帮助" close={close}><div className="manual">
    <input type="search" aria-label="搜索帮助" value={query} placeholder="搜索命令、快捷键、记号…" onChange={e=>setQuery(e.target.value)}/>
    <div className="manualBody">
      {!shown.length&&<p>没有匹配的内容。试试「跳转」「输入」或「CSV」。</p>}
      {shown.map(([title,items])=><details key={title+key} open={!!key||title==='快速开始'}>
        <summary>{title}</summary>
        {items.map(([name,body,...examples])=><div key={name} className="manualItem"><strong>{name}</strong><p>{body}</p>
        <div className="choices">{examples.map(s=><button key={s} title="在新行试用" onClick={()=>run(s)}>{s}</button>)}</div></div>)}
      </details>)}
    </div>
  </div></Panel>;
}
