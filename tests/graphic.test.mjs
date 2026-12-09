import { mkdtempSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { composeGraphic, planGraphic, preflightGraphic, renderGraphic } from '../lib/graphic.js'

let checks = 0
function check(name, value) {
  checks += 1
  if (!value) throw new Error('failed: ' + name)
}

const dir = mkdtempSync(join(tmpdir(), 'graphic-hub-'))
try {
  const plan = planGraphic({ formatId: 'a2-poster', brand: '#FF6B35' })
  check('plan', plan.ok === true && plan.format.id === 'a2-poster' && plan.widthPx > 4000 && plan.safePx > 0)
  check('palette', plan.palette.accent === '#FF6B35')
  const social = composeGraphic({ formatId: 'social-square', title: 'Launch Week', subtitle: 'Design Hub', body: 'A deterministic layout.', brand: '#4F7CFF' })
  check('compose', social.ok === true && social.svg.includes('Launch Week') && social.svg.includes('viewBox'))
  check('html', social.html.includes('<!doctype html>') && social.html.includes('Launch Week'))
  const preflight = preflightGraphic({ formatId: 'a2-poster', textLength: 400, imageWidthPx: 800, imageHeightPx: 600, placedWidthMm: 300 })
  check('preflight warning', preflight.ok === true && preflight.findings.some((finding) => finding.ruleId === 'graphic.copy-length') && preflight.findings.some((finding) => finding.ruleId === 'graphic.image-dpi'))
  const rendered = renderGraphic(dir, social, { name: 'launch', png: false })
  check('render', rendered.ok === true && existsSync(rendered.files.svg) && existsSync(rendered.files.html))
  console.log('graphic-hub graphic: ' + String(checks) + ' checks passed')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
