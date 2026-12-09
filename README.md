# Graphic Hub

平面设计工作台（Host-only）。

## 能力

- 格式：A2/A3 海报、A4 传单、A4 画册内页、名片、社媒方图/竖图
- 版式 plan：尺寸、出血、安全区、网格、字号阶梯、色板
- 渲染：SVG + HTML；本机 Edge/Chrome 可用时尝试 PNG
- 预检：出血、安全区、文案长度、图片有效 DPI

## 工具

```js
graphic_studio({ action: 'formats' })
graphic_studio({ action: 'plan', formatId: 'social-square' })
graphic_studio({ action: 'compose', formatId: 'a2-poster', title: '...' })
graphic_studio({ action: 'render', formatId: 'a2-poster', title: '...', register: true })
graphic_studio({ action: 'preflight', formatId: 'a2-poster', textLength: 180 })
```

## 边界

不做自由画布，不做 Photoshop 替代品，不做 CMYK/ICC 转换或 PDF/X。PNG 依赖本机浏览器；缺失时只输出 SVG/HTML。
