export const GRAPHIC_SKILL_NAME = 'graphic-design'
export const GRAPHIC_SKILL_DESCRIPTION =
  '平面设计工作台：把 brief、品牌与版式规格变成可渲染的 SVG/HTML/PNG 平面稿，覆盖海报、传单、社媒方图/竖图、画册内页与名片，并做印前预检。'
export const GRAPHIC_SKILL_WHEN_TO_USE =
  '需要制作海报、传单、社媒图片、画册内页、名片等平面稿，或把设计令牌/品牌应用到版式并导出时。'
export const GRAPHIC_SKILL_CONTENT = `# Graphic Design

把平面设计从“尺寸说明”推进到“可渲染版式 + 可交付文件”。不做自由画布，不做 Photoshop 替代品。

## 流程

1. \`graphic_studio({ action: 'formats' })\` 选平面格式。
2. \`graphic_studio({ action: 'plan', formatId, brand, tokens })\` 得到尺寸、出血、安全区、网格、字号阶梯与色板。
3. \`graphic_studio({ action: 'compose', formatId, title, subtitle, body, image, brand })\` 得到 SVG/HTML 与版式 spec。
4. \`graphic_studio({ action: 'preflight', formatId, textLength, imageWidthPx, imageHeightPx, placedWidthMm })\` 检查出血、安全区、图片有效 DPI 与文案长度。
5. \`graphic_studio({ action: 'render', ... })\` 写入 SVG/HTML，并用本机 Edge/Chrome 尝试导出 PNG。
6. 在 Design Hub / Workbench 登记与验收。

## 边界

- 生成的是规范驱动的版式，不是自由画布。
- 不承诺 CMYK 转换、ICC 或 PDF/X；印前只做可测量预检。
- PNG 依赖本机 Edge/Chrome headless；缺失时明确只输出 SVG/HTML。
- 图片版权、字体授权与最终印刷色差仍需人工确认。
`;
