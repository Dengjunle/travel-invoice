// ===== 卡片画布渲染器（按模板配置绘制）=====
import type { TicketItem, Settings } from '../types'
import { getTicketSize, getCanvasSize } from '../types'
import { adjustLightness, contrastTextColor, tintWithWhite } from './colorExtract'
import type { TicketTemplate, ColorSlot, FieldPlacement, Decoration } from '../templates'

const FIXED = { fixedWhite: '#ffffff', fixedBlack: '#0d0d0d' } as const
const FONT_STACK = '-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif'

function slotToColor(slot: ColorSlot, palette: { primary: string; secondary: string }, derived: { primaryDark: string; primaryLight: string; primaryTint: string }): string {
  switch (slot) {
    case 'primary': return palette.primary
    case 'secondary': return palette.secondary
    case 'primaryDark': return derived.primaryDark
    case 'primaryLight': return derived.primaryLight
    case 'primaryTint': return derived.primaryTint
    case 'fixedWhite': return FIXED.fixedWhite
    case 'fixedBlack': return FIXED.fixedBlack
    default: return palette.primary
  }
}

export function resolveColors(palette: { primary: string; secondary: string }, template: TicketTemplate): Record<ColorSlot, string> {
  const primary = palette.primary
  const secondary = palette.secondary
  const primaryDark = adjustLightness(primary, 0.72)
  const primaryLight = adjustLightness(primary, 1.32)
  const primaryTint = tintWithWhite(primary, 0.85)
  const effectiveBg = template.frostedBg ? primaryTint : slotToColor(template.background, palette, { primaryDark, primaryLight, primaryTint })
  const textOnBg = contrastTextColor(effectiveBg)
  let textOnInfo = textOnBg
  if (template.infoBg) {
    const infoBg = slotToColor(template.infoBg.color, palette, { primaryDark, primaryLight, primaryTint })
    textOnInfo = contrastTextColor(infoBg)
  }
  return { primary, secondary, primaryDark, primaryLight, primaryTint, textOnBg, textOnInfo, fixedWhite: FIXED.fixedWhite, fixedBlack: FIXED.fixedBlack }
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

function drawPhoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, template: TicketTemplate, W: number, H: number, padding: number, offsetX = 0, offsetY = 0, fitOverride?: 'cover' | 'contain') {
  const pr = template.photo
  const minD = Math.min(W, H)
  const pad = padding * (minD / 540)
  const dx = pr.x * W + pad
  const dy = pr.y * H + pad
  const dw = Math.max(20, pr.w * W - 2 * pad)
  const dh = Math.max(20, pr.h * H - 2 * pad)
  const radius = template.photoRadius * (W / 540)
  const iw = img.naturalWidth, ih = img.naturalHeight

  ctx.save()
  if (radius > 0) {
    const r = Math.min(radius, dw / 2, dh / 2)
    ctx.beginPath()
    ctx.moveTo(dx + r, dy)
    ctx.arcTo(dx + dw, dy, dx + dw, dy + dh, r)
    ctx.arcTo(dx + dw, dy + dh, dx, dy + dh, r)
    ctx.arcTo(dx, dy + dh, dx, dy, r)
    ctx.arcTo(dx, dy, dx + dw, dy, r)
    ctx.closePath()
    ctx.clip()
  }
  const fit = fitOverride || template.photoFit
  const ox = Math.max(-1, Math.min(1, offsetX))
  const oy = Math.max(-1, Math.min(1, offsetY))
  if (fit === 'contain') {
    const scale = Math.min(dw / iw, dh / ih)
    const w = iw * scale, h = ih * scale
    const slackX = dw - w, slackY = dh - h
    ctx.drawImage(img, dx + slackX / 2 + ox * (slackX / 2), dy + slackY / 2 + oy * (slackY / 2), w, h)
  } else {
    const scale = Math.max(dw / iw, dh / ih)
    const sw = dw / scale, sh = dh / scale
    const slackX = iw - sw, slackY = ih - sh
    const sx = slackX / 2 - ox * (slackX / 2)
    const sy = slackY / 2 - oy * (slackY / 2)
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
  }
  ctx.restore()
}

function drawCoverFull(ctx: CanvasRenderingContext2D, img: HTMLImageElement, dx: number, dy: number, dw: number, dh: number) {
  const iw = img.naturalWidth, ih = img.naturalHeight
  const scale = Math.max(dw / iw, dh / ih)
  const sw = dw / scale, sh = dh / scale
  const sx = (iw - sw) / 2, sy = (ih - sh) / 2
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
}

function drawDecoration(ctx: CanvasRenderingContext2D, d: Decoration, W: number, H: number, colors: Record<ColorSlot, string>, code: string, barcodeScale: number) {
  const minD = Math.min(W, H)
  const k = minD / 540
  switch (d.type) {
    case 'perforation': {
      ctx.save()
      ctx.strokeStyle = colors[d.color]
      ctx.globalAlpha = 0.5
      ctx.lineWidth = (d.width || 1) * k
      ctx.setLineDash([d.dash * k, d.gap * k])
      ctx.beginPath()
      if (d.orient === 'h') {
        const y = d.x * H
        ctx.moveTo(W * 0.04, y)
        ctx.lineTo(W * 0.96, y)
      } else {
        const x = d.x * W
        ctx.moveTo(x, H * 0.06)
        ctx.lineTo(x, H * 0.94)
      }
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'notch': {
      const r = d.r * H
      const cx = d.side === 'left' ? 0 : W
      const cy = d.y * H
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      break
    }
    case 'filmHoles': {
      const stripH = H * 0.06
      const y = d.side === 'top' ? stripH / 2 : H - stripH / 2
      const r = stripH * 0.32
      const count = Math.max(6, Math.round(W / (r * 3)))
      const gap = W / count
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < count; i++) {
        ctx.beginPath()
        ctx.arc(gap * (i + 0.5), y, r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
      break
    }
    case 'border': {
      const w = d.width * minD
      ctx.save()
      ctx.strokeStyle = colors[d.color]
      ctx.lineWidth = w
      const inset = w / 2
      roundRectPath(ctx, inset, inset, W - w, H - w, d.radius * minD)
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'postmark': {
      const cx = d.x * W, cy = d.y * H, r = d.r * minD
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-0.18)
      ctx.strokeStyle = colors[d.color]
      ctx.globalAlpha = 0.85
      ctx.lineWidth = minD * 0.006
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke()
      ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke()
      ctx.fillStyle = colors[d.color]
      ctx.globalAlpha = 0.9
      ctx.font = `${Math.round(r * 0.42)}px monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(code || '', 0, 0)
      ctx.restore()
      break
    }
    case 'divider': {
      ctx.save()
      ctx.strokeStyle = colors[d.color]
      ctx.globalAlpha = 0.45
      ctx.lineWidth = (d.width || 1) * k
      ctx.beginPath()
      ctx.moveTo(d.x * W, d.y * H)
      ctx.lineTo((d.x + d.w) * W, d.y * H)
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'cornerTag': {
      ctx.save()
      ctx.fillStyle = colors[d.color]
      ctx.fillRect(d.x * W, d.y * H, d.w * W, d.h * H)
      ctx.restore()
      break
    }
    case 'barcode': {
      const bx = d.x * W, by = d.y * H, bw = d.w * W, bh = d.h * H * barcodeScale
      const codeStr = code || '0000000'
      // 用编码作种子生成更密更多的条码
      let seed = 0
      for (let i = 0; i < codeStr.length; i++) seed = (seed * 131 + codeStr.charCodeAt(i)) >>> 0
      const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 16) / 65536 }
      const units: number[] = []
      const bars = 32
      for (let i = 0; i < bars; i++) {
        units.push(1 + Math.floor(rnd() * 3))
        units.push(1 + Math.floor(rnd() * 2))
      }
      const total = units.reduce((a, b) => a + b, 0)
      const unitW = bw / total
      let cx = bx
      ctx.save()
      ctx.fillStyle = colors[d.color]
      for (let i = 0; i < units.length; i++) {
        const segW = units[i] * unitW
        if (i % 2 === 0) ctx.fillRect(cx, by, segW, bh)
        cx += segW
      }
      ctx.restore()
      break
    }
    case 'wavePerforation': {
      const wk = minD / 540
      const y0 = d.side === 'top' ? d.offset * H : (1 - d.offset) * H
      const amp = d.amp * H
      const buildPath = () => {
        ctx.beginPath()
        const steps = 120
        for (let i = 0; i <= steps; i++) {
          const t = i / steps
          const x = t * W
          const y = y0 + Math.sin(t * Math.PI * 2 * d.freq) * amp
          if (i === 0) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
      }
      ctx.save()
      ctx.setLineDash([d.dash * wk, d.gap * wk])
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.lineWidth = (d.width + 1.5) * wk
      buildPath()
      ctx.stroke()
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'
      ctx.lineWidth = d.width * wk
      buildPath()
      ctx.stroke()
      ctx.restore()
      break
    }
    case 'punchRow': {
      const pr = d.r * minD
      const sp = 2 * pr + d.gap * minD
      let sides: Array<'top' | 'bottom' | 'left' | 'right'>
      if (d.side === 'short-edges') sides = W <= H ? ['top', 'bottom'] : ['left', 'right']
      else if (d.side === 'long-edges') sides = W <= H ? ['left', 'right'] : ['top', 'bottom']
      else sides = [d.side]
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      for (const side of sides) {
        if (side === 'top' || side === 'bottom') {
          const count = Math.max(2, Math.floor(W / sp))
          const total = count * sp
          const start = (W - total) / 2 + sp / 2
          const y = side === 'top' ? 0 : H
          for (let i = 0; i < count; i++) {
            ctx.beginPath()
            ctx.arc(start + i * sp, y, pr, 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          const count = Math.max(2, Math.floor(H / sp))
          const total = count * sp
          const start = (H - total) / 2 + sp / 2
          const x = side === 'left' ? 0 : W
          for (let i = 0; i < count; i++) {
            ctx.beginPath()
            ctx.arc(x, start + i * sp, pr, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      ctx.restore()
      break
    }
  }
}

function fitFontSize(ctx: CanvasRenderingContext2D, text: string, weight: number, fontSize: number, maxW: number | undefined, W: number): number {
  if (!maxW) return fontSize
  const limit = maxW * W
  let fs = fontSize
  ctx.font = `${weight} ${Math.round(fs)}px ${FONT_STACK}`
  while (ctx.measureText(text).width > limit && fs > 10) {
    fs -= 1
    ctx.font = `${weight} ${Math.round(fs)}px ${FONT_STACK}`
  }
  return fs
}

function drawField(ctx: CanvasRenderingContext2D, fp: FieldPlacement, value: string, W: number, H: number, colors: Record<ColorSlot, string>, sizeOverride?: number, fontScale = 1, textColor?: string | null) {
  if (!value) return
  const ref = Math.max(W, H)
  let fontSize = sizeOverride ?? fp.size * ref * fontScale
  const x = fp.x * W
  const y = fp.y * H
  const full = (fp.prefix ? fp.prefix : '') + value
  const valueText = fp.uppercase ? full.toUpperCase() : full
  ctx.save()
  ctx.fillStyle = textColor || colors[fp.color]
  ctx.textAlign = fp.align === 'left' ? 'left' : fp.align === 'right' ? 'right' : 'center'
  ctx.textBaseline = 'top'
  if (fp.label) {
    const labelSize = fontSize * 0.5
    ctx.font = `600 ${Math.round(labelSize)}px ${FONT_STACK}`
    if (fp.letterSpacing) ctx.letterSpacing = `${fp.letterSpacing}px`
    ctx.globalAlpha = 0.55
    ctx.fillStyle = textColor || colors[fp.labelColor ?? fp.color]
    ctx.fillText(fp.label.toUpperCase(), x, y)
    ctx.globalAlpha = 1
    if (!sizeOverride) fontSize = fitFontSize(ctx, valueText, fp.weight, fontSize, fp.maxWidth, W)
    ctx.font = `${fp.weight} ${Math.round(fontSize)}px ${FONT_STACK}`
    ctx.fillStyle = textColor || colors[fp.color]
    ctx.fillText(valueText, x, y + labelSize * 1.7)
  } else {
    if (!sizeOverride) fontSize = fitFontSize(ctx, valueText, fp.weight, fontSize, fp.maxWidth, W)
    ctx.font = `${fp.weight} ${Math.round(fontSize)}px ${FONT_STACK}`
    if (fp.letterSpacing) ctx.letterSpacing = `${fp.letterSpacing}px`
    ctx.fillText(valueText, x, y)
  }
  ctx.restore()
}

export interface RenderInput {
  template: TicketTemplate
  item: TicketItem
  settings: Settings
  img: HTMLImageElement
}

/** 实际绘制（不处理旋转） */
function renderCardPlain(ctx: CanvasRenderingContext2D, W: number, H: number, input: RenderInput) {
  const { template, item, settings, img } = input
  const palette = item.colors ?? { primary: '#888888', secondary: '#555555' }
  const colors = resolveColors(palette, template)
  const fill = settings.photoFill

  ctx.clearRect(0, 0, W, H)

  if (fill) {
    // 填满：图片占满整张票根（边到边），信息区透明，文本作为装饰直接叠加在图片上
    drawPhoto(ctx, img, { ...template, photo: { x: 0, y: 0, w: 1, h: 1 } }, W, H, 0, settings.photoOffsetX, settings.photoOffsetY, 'cover')
  } else {
    if (template.frostedBg) {
      const ov = 0.12
      ctx.save()
      ctx.filter = `blur(${Math.round(W * 0.035)}px)`
      drawCoverFull(ctx, img, -W * ov, -H * ov, W * (1 + 2 * ov), H * (1 + 2 * ov))
      ctx.restore()
      ctx.save()
      ctx.fillStyle = tintWithWhite(palette.primary, 0.85)
      ctx.globalAlpha = 0.82
      ctx.fillRect(0, 0, W, H)
      ctx.restore()
    } else {
      ctx.fillStyle = colors[template.background]
      ctx.fillRect(0, 0, W, H)
    }
    drawPhoto(ctx, img, template, W, H, settings.photoPadding, settings.photoOffsetX, settings.photoOffsetY, settings.photoFit)
  }

  if (template.infoBg) {
    const ib = template.infoBg.rect
    ctx.save()
    ctx.fillStyle = colors[template.infoBg.color]
    roundRectPath(ctx, ib.x * W, ib.y * H, ib.w * W, ib.h * H, template.infoBg.radius * (W / 540))
    ctx.fill()
    ctx.restore()
  }

  for (const d of template.decorations) {
    drawDecoration(ctx, d, W, H, colors, item.fields.code, settings.barcodeScale ?? 1)
  }

  const f = template.fields
  const vis = item.visible
  const ref = Math.max(W, H)
  const fontScale = (settings.fontSize ?? 36) / 36.72
  const textColor = settings.fontColorMode === 'custom' ? (settings.fontColor || palette.primary) : palette.primary
  // 同组字段（如 日期/设备/编码）统一为组内最小适配字号（含文字缩放）
  const groupSizes: Record<string, number> = {}
  const members: Array<[FieldPlacement, string]> = []
  if (vis.date && f.date) members.push([f.date, item.fields.date])
  if (vis.device && f.device) members.push([f.device, item.fields.device])
  if (vis.code && f.code) members.push([f.code, item.fields.code])
  for (const [fp, value] of members) {
    if (!fp.group) continue
    const full = (fp.prefix ? fp.prefix : '') + value
    const valueText = fp.uppercase ? full.toUpperCase() : full
    const indiv = fitFontSize(ctx, valueText, fp.weight, fp.size * ref * fontScale, fp.maxWidth, W)
    if (!(fp.group in groupSizes) || indiv < groupSizes[fp.group]) {
      groupSizes[fp.group] = indiv
    }
  }
  const gs = (fp?: FieldPlacement): number | undefined => (fp && fp.group ? groupSizes[fp.group] : undefined)
  if (vis.location && f.location) drawField(ctx, f.location, item.fields.location, W, H, colors, gs(f.location), fontScale, textColor)
  if (vis.date && f.date) drawField(ctx, f.date, item.fields.date, W, H, colors, gs(f.date), fontScale, textColor)
  if (vis.device && f.device) drawField(ctx, f.device, item.fields.device, W, H, colors, gs(f.device), fontScale, textColor)
  if (vis.code && f.code) drawField(ctx, f.code, item.fields.code, W, H, colors, gs(f.code), fontScale, textColor)
}

/** 渲染票根本体：竖版模板在横版画布上自动旋转 90° */
function renderTicket(ctx: CanvasRenderingContext2D, W: number, H: number, input: RenderInput) {
  const { template } = input
  if (template.rotateForLandscape && W > H) {
    // 在竖版离屏画布渲染，再旋转到横版画布
    const off = document.createElement('canvas')
    off.width = H
    off.height = W
    const offCtx = off.getContext('2d')!
    renderCardPlain(offCtx, H, W, input)
    ctx.save()
    ctx.translate(0, H)
    ctx.rotate(-Math.PI / 2)
    ctx.drawImage(off, 0, 0)
    ctx.restore()
    return
  }
  renderCardPlain(ctx, W, H, input)
}

/** 渲染卡片：可选背景板衬底（票根居中置于彩色衬板之上，突出整体） */
export function renderCard(ctx: CanvasRenderingContext2D, W: number, H: number, input: RenderInput) {
  const s = input.settings
  if (s.bgBoardEnabled) {
    const board = getCanvasSize(s)
    const ticket = getTicketSize(s)
    const sc = W / board.width
    const tw = ticket.width * sc
    const th = ticket.height * sc
    const mx = (W - tw) / 2
    const my = (H - th) / 2
    // 衬板底色（主题色之一或白）
    const palette = input.item.colors ?? { primary: '#888888', secondary: '#555555' }
    const colors = resolveColors(palette, input.template)
    const slot = (s.bgBoardColor as ColorSlot) ?? 'fixedWhite'
    ctx.fillStyle = colors[slot] ?? colors.fixedWhite
    ctx.fillRect(0, 0, W, H)
    // 票根本体渲染到离屏，再叠加（带柔影突出整体）
    const off = document.createElement('canvas')
    off.width = Math.max(1, Math.round(tw))
    off.height = Math.max(1, Math.round(th))
    const offCtx = off.getContext('2d')!
    renderTicket(offCtx, tw, th, input)
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.22)'
    ctx.shadowBlur = Math.round(Math.min(W, H) * 0.028)
    ctx.shadowOffsetY = Math.round(Math.min(W, H) * 0.012)
    ctx.drawImage(off, mx, my, tw, th)
    ctx.restore()
    return
  }
  renderTicket(ctx, W, H, input)
}