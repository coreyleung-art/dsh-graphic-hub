import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'

export const GRAPHIC_FORMATS = [
  { id: 'a2-poster', label: 'A2 海报', unit: 'mm', widthMm: 420, heightMm: 594, dpi: 300, bleedMm: 3, safeMm: 10, orientation: 'portrait' },
  { id: 'a3-poster', label: 'A3 海报', unit: 'mm', widthMm: 297, heightMm: 420, dpi: 300, bleedMm: 3, safeMm: 8, orientation: 'portrait' },
  { id: 'a4-flyer', label: 'A4 传单', unit: 'mm', widthMm: 210, heightMm: 297, dpi: 300, bleedMm: 3, safeMm: 8, orientation: 'portrait' },
  { id: 'a4-editorial', label: 'A4 画册内页', unit: 'mm', widthMm: 210, heightMm: 297, dpi: 300, bleedMm: 3, safeMm: 12, orientation: 'portrait' },
  { id: 'business-card', label: '名片', unit: 'mm', widthMm: 85, heightMm: 55, dpi: 300, bleedMm: 3, safeMm: 4, orientation: 'landscape' },
  { id: 'social-square', label: '社媒方图', unit: 'px', widthPx: 1080, heightPx: 1080, dpi: 72, bleedMm: 0, safeMm: 64, orientation: 'square' },
  { id: 'social-story', label: '社媒竖图', unit: 'px', widthPx: 1080, heightPx: 1920, dpi: 72, bleedMm: 0, safeMm: 72, orientation: 'portrait' },
]

export function findGraphicFormat(id) {
  return GRAPHIC_FORMATS.find((entry) => entry.id === id)
}

function dims(format) {
  if (format.unit === 'px') return { widthPx: format.widthPx, heightPx: format.heightPx, widthMm: 0, heightMm: 0 }
  const widthPx = Math.round((format.widthMm / 25.4) * format.dpi)
  const heightPx = Math.round((format.heightMm / 25.4) * format.dpi)
  return { widthPx, heightPx, widthMm: format.widthMm, heightMm: format.heightMm }
}

function safePx(format, widthPx, heightPx) {
  if (format.unit === 'px') return format.safeMm
  return Math.round((format.safeMm / (format.widthMm || 1)) * widthPx)
}

export function planGraphic(options = {}) {
  const format = findGraphicFormat(options.formatId || 'social-square')
  if (format === undefined) return { ok: false, error: '未知平面格式：' + String(options.formatId) }
  const size = dims(format)
  const width = size.widthPx
  const height = size.heightPx
  const safe = safePx(format, width, height)
  const seed = typeof options.brand === 'string' && /^#[0-9a-fA-F]{6}$/.test(options.brand) ? options.brand : '#4F7CFF'
  const tokens = options.tokens !== null && typeof options.tokens === 'object' ? options.tokens : {}
  const palette = {
    background: tokens.background || (options.mode === 'light' ? '#F7F8FA' : '#101218'),
    surface: tokens.surface || (options.mode === 'light' ? '#FFFFFF' : '#181B22'),
    text: tokens.text || (options.mode === 'light' ? '#111318' : '#F5F7FB'),
    muted: tokens.muted || (options.mode === 'light' ? '#5B6270' : '#9CA5B4'),
    accent: tokens.accent || seed,
  }
  const base = Math.max(14, Math.round(Math.min(width, height) * 0.022))
  const scale = {
    kicker: Math.round(base * 0.8),
    title: Math.round(base * (format.unit === 'px' ? 2.8 : 3.4)),
    subtitle: Math.round(base * 1.25),
    body: base,
    caption: Math.round(base * 0.78),
  }
  return {
    ok: true,
    format: { id: format.id, label: format.label, unit: format.unit, orientation: format.orientation, dpi: format.dpi, widthMm: size.widthMm, heightMm: size.heightMm, bleedMm: format.bleedMm, safeMm: format.safeMm },
    widthPx: width,
    heightPx: height,
    safePx: safe,
    bleedPx: Math.round((format.bleedMm / 25.4) * format.dpi),
    palette,
    scale,
    grid: { columns: width > height ? 8 : 6, gutter: Math.round(base * 0.85), margin: safe },
    zones: {
      header: { x: safe, y: safe, w: width - safe * 2, h: Math.round(height * 0.22) },
      visual: { x: safe, y: Math.round(height * 0.3), w: width - safe * 2, h: Math.round(height * 0.42) },
      footer: { x: safe, y: Math.round(height * 0.78), w: width - safe * 2, h: Math.round(height * 0.14) },
    },
  }
}

function escapeXml(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function wrap(text, maxChars) {
  const raw = String(text || '').replace(/\s+/g, ' ').trim()
  if (raw === '') return []
  const lines = []
  let current = ''
  for (const char of raw) {
    current += char
    if (current.length >= maxChars && /[\s，。；、,.!?！？]/.test(char)) {
      lines.push(current.trim())
      current = ''
    }
  }
  if (current.trim() !== '') lines.push(current.trim())
  return lines
}

function dataUri(path, mime) {
  try {
    const buffer = readFileSync(path)
    return 'data:' + mime + ';base64,' + buffer.toString('base64')
  } catch { return '' }
}

export function composeGraphic(options = {}) {
  const plan = planGraphic(options)
  if (plan.ok !== true) return plan
  const width = plan.widthPx
  const height = plan.heightPx
  const safe = plan.safePx
  const p = plan.palette
  const s = plan.scale
  const title = String(options.title || 'Design Hub')
  const subtitle = String(options.subtitle || 'Graphic Studio')
  const body = String(options.body || 'A spec-driven layout from Graphic Studio.')
  const kicker = String(options.kicker || plan.format.label)
  const titleLines = wrap(title, Math.max(8, Math.floor(width / (s.title * 0.55)))).slice(0, 4)
  const bodyLines = wrap(body, Math.max(18, Math.floor(width / (s.body * 0.58)))).slice(0, 6)
  const titleY = safe + s.kicker + s.title
  const visualY = plan.zones.visual.y
  const visualH = plan.zones.visual.h
  const image = typeof options.image === 'string' && options.image !== '' ? options.image : ''
  const imageMime = /\.png$/i.test(image) ? 'image/png' : /\.jpe?g$/i.test(image) ? 'image/jpeg' : 'image/png'
  const href = image === '' ? '' : dataUri(image, imageMime)
  const imageMarkup = href === ''
    ? '<rect x="' + safe + '" y="' + visualY + '" width="' + (width - safe * 2) + '" height="' + visualH + '" rx="' + Math.round(Math.min(width, height) * 0.018) + '" fill="' + p.surface + '" stroke="' + p.accent + '" stroke-width="2" stroke-dasharray="8 8"/><text x="' + (width / 2) + '" y="' + (visualY + visualH / 2) + '" text-anchor="middle" fill="' + p.muted + '" font-family="Inter, Arial, sans-serif" font-size="' + s.body + '">Image slot</text>'
    : '<image x="' + safe + '" y="' + visualY + '" width="' + (width - safe * 2) + '" height="' + visualH + '" preserveAspectRatio="xMidYMid slice" href="' + href + '" />'
  const titleText = titleLines.map((line, index) => '<tspan x="' + safe + '" dy="' + (index === 0 ? 0 : s.title * 1.04) + '">' + escapeXml(line) + '</tspan>').join('')
  const bodyText = bodyLines.map((line, index) => '<tspan x="' + safe + '" dy="' + (index === 0 ? 0 : s.body * 1.5) + '">' + escapeXml(line) + '</tspan>').join('')
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">',
    '<rect width="' + width + '" height="' + height + '" fill="' + p.background + '"/>',
    '<rect x="0" y="0" width="' + width + '" height="' + Math.round(s.kicker * 0.5) + '" fill="' + p.accent + '"/>',
    '<text x="' + safe + '" y="' + (safe + s.kicker) + '" fill="' + p.accent + '" font-family="Inter, Arial, sans-serif" font-size="' + s.kicker + '" font-weight="700" letter-spacing="2">' + escapeXml(kicker.toUpperCase()) + '</text>',
    '<text x="' + safe + '" y="' + titleY + '" fill="' + p.text + '" font-family="Inter, Arial, sans-serif" font-size="' + s.title + '" font-weight="800" letter-spacing="-1">' + titleText + '</text>',
    '<text x="' + safe + '" y="' + (titleY + titleLines.length * s.title * 1.04 + s.subtitle) + '" fill="' + p.muted + '" font-family="Inter, Arial, sans-serif" font-size="' + s.subtitle + '">' + escapeXml(subtitle) + '</text>',
    imageMarkup,
    '<text x="' + safe + '" y="' + (visualY + visualH + s.body * 2) + '" fill="' + p.text + '" font-family="Inter, Arial, sans-serif" font-size="' + s.body + '">' + bodyText + '</text>',
    '<rect x="' + safe + '" y="' + (height - safe - s.caption) + '" width="' + (width - safe * 2) + '" height="1" fill="' + p.muted + '" opacity="0.35"/>',
    '<text x="' + safe + '" y="' + (height - safe) + '" fill="' + p.muted + '" font-family="Inter, Arial, sans-serif" font-size="' + s.caption + '">' + escapeXml(plan.format.label + ' · ' + (plan.format.widthMm > 0 ? plan.format.widthMm + '×' + plan.format.heightMm + 'mm' : width + '×' + height + 'px')) + '</text>',
    '</svg>',
  ].join('\n')
  const html = '<!doctype html><html><head><meta charset="utf-8"><title>' + escapeXml(title) + '</title><style>html,body{margin:0;background:' + p.background + ';display:flex;align-items:center;justify-content:center;min-height:100vh}svg{display:block;max-width:100%;height:auto}</style></head><body>' + svg + '</body></html>'
  return { ok: true, format: plan.format, plan, spec: { widthPx: width, heightPx: height, safePx: safe, palette: p, scale: s, zones: plan.zones }, svg, html, title }
}

export function preflightGraphic(options = {}) {
  const plan = planGraphic(options)
  if (plan.ok !== true) return plan
  const findings = []
  if (plan.format.unit === 'mm' && plan.format.bleedMm <= 0) findings.push({ ruleId: 'graphic.bleed', severity: 'warning', where: 'format.bleedMm', expected: '> 0 for print', actual: '0', fix: '印刷品需要出血；屏幕格式可忽略。' })
  if (plan.format.safeMm <= 0) findings.push({ ruleId: 'graphic.safe-area', severity: 'warning', where: 'format.safeMm', expected: '> 0', actual: '0', fix: '为文字留安全区。' })
  if (options.textLength !== undefined && Number(options.textLength) > 240) findings.push({ ruleId: 'graphic.copy-length', severity: 'warning', where: 'copy', expected: '<= 240 chars', actual: String(options.textLength), fix: '压缩正文或拆分版面。' })
  if (Number(options.imageWidthPx) > 0 && Number(options.imageHeightPx) > 0) {
    const placedW = Number(options.placedWidthMm) || plan.format.widthMm
    const effectiveDpi = placedW > 0 ? Math.round(Number(options.imageWidthPx) / (placedW / 25.4)) : 0
    if (plan.format.unit === 'mm' && effectiveDpi > 0 && effectiveDpi < 200) findings.push({ ruleId: 'graphic.image-dpi', severity: 'warning', where: 'image', expected: '>= 200 DPI', actual: String(effectiveDpi) + ' DPI', fix: '换更大源图或缩小放置尺寸。' })
  }
  const errors = findings.filter((finding) => finding.severity === 'error').length
  const warnings = findings.filter((finding) => finding.severity === 'warning').length
  return {
    ok: true,
    verdict: errors > 0 ? 'fail' : warnings > 0 ? 'warn' : 'pass',
    score: Math.max(0, Math.min(100, 100 - errors * 18 - warnings * 5)),
    format: plan.format,
    findings,
    counts: { errors, warnings, infos: 0 },
    manual: ['检查出血/安全区', '检查字体嵌入与授权', '检查图片版权与印刷色差'],
  }
}

export function renderGraphic(root, composed, options = {}) {
  if (composed.ok !== true) return composed
  const name = String(options.name || composed.title || 'graphic').replace(/[^a-zA-Z0-9_-]+/g, '-').slice(0, 60) || 'graphic'
  const dir = join(root, '.graphic-hub', 'renders', name + '-' + Date.now())
  mkdirSync(dir, { recursive: true })
  const svgPath = join(dir, name + '.svg')
  const htmlPath = join(dir, name + '.html')
  writeFileSync(svgPath, composed.svg + '\n', 'utf8')
  writeFileSync(htmlPath, composed.html + '\n', 'utf8')
  const files = { svg: svgPath, html: htmlPath }
  let pngError = ''
  if (options.png !== false) {
    const pngPath = join(dir, name + '.png')
    const edgeCandidates = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe']
    const browser = edgeCandidates.find((candidate) => existsSync(candidate))
    if (browser === undefined) pngError = '未找到 Edge/Chrome，只输出 SVG/HTML。'
    else {
      const profile = join(tmpdir(), 'graphic-hub-edge-' + Date.now())
      const result = spawnSync(browser, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--user-data-dir=' + profile, '--screenshot=' + pngPath, '--window-size=' + String(composed.spec.widthPx) + ',' + String(composed.spec.heightPx), 'file:///' + htmlPath.replace(/\\/g, '/')], { encoding: 'utf8', windowsHide: true, timeout: 60000 })
      if (result.status !== 0 || existsSync(pngPath) === false) pngError = '浏览器截图失败：' + String(result.stderr || '').slice(0, 300)
      else files.png = pngPath
    }
  }
  return { ok: true, dir, files, pngError }
}

export function renderGraphicPlan(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Graphic plan\n\n' + String(value?.error || 'No result.')
  const f = value.format
  return ['# Graphic plan', '', '- format: ' + f.label + ' · ' + (f.unit === 'mm' ? f.widthMm + '×' + f.heightMm + 'mm' : f.widthPx + '×' + f.heightPx + 'px') + ' · ' + f.dpi + 'dpi', '- bleed: ' + f.bleedMm + 'mm · safe: ' + f.safeMm + 'mm', '- palette: ' + value.palette.background + ' / ' + value.palette.surface + ' / ' + value.palette.accent].join('\n')
}

export function renderGraphicPreflight(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Graphic preflight\n\n' + String(value?.error || 'No result.')
  return ['# Graphic preflight · ' + String(value.verdict).toUpperCase(), '', '- score: ' + String(value.score) + '/100', ...value.findings.map((finding) => '- [' + finding.severity + '] `' + finding.ruleId + '` ' + finding.expected + ' vs ' + finding.actual)].join('\n')
}

export function renderGraphicComposed(value) {
  if (value === null || value === undefined || value.ok !== true) return '# Graphic compose\n\n' + String(value?.error || 'No result.')
  return ['# Graphic composed', '', '- ' + String(value.format.label) + ' · ' + String(value.spec.widthPx) + '×' + String(value.spec.heightPx), '- title: ' + String(value.title), '', '```svg', String(value.svg).slice(0, 2400), '```'].join('\n')
}
