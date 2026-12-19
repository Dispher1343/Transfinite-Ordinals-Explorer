# 序数探索器 · Transfinite-Ordinals-Explorer

[在线使用 V3](https://dispher1343.github.io/Transfinite-Ordinals-Explorer/) · 3.0.0-alpha.1

输入 `list` 浏览记号，输入 `help` 查看操作。可试用 `PrSS 0,1,2`、`draw 1,3,4,3` 和 `互译 0 11 21 3 21 11`。

主页可下载后离线使用。笔记在浏览器本地保存，换设备前请导出工作区 JSON。自定义记号会执行 JavaScript，请只注册可信代码。

## 本地开发

使用 Node.js 22 或更高版本，在仓库根目录执行：

```sh
npm ci
npm --prefix explorer test
npm --prefix explorer run build
```

生成的 `explorer/index.html` 是独立网页。用它更新根目录的 `index.html` 后提交，即可通过 Pages 发布。浏览器测试需安装 Chrome，执行 `npm --prefix explorer run browser`。

算法来源与致谢见各模块源码。展开引擎和记号适配参考 [ne-rewritten](https://github.com/SmileLee-lyx/ne-rewritten)。
