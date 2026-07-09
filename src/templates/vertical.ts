import type { TicketTemplate } from './types'

// 竖版票根：照片顶部填满(边到边)，撕口虚线分隔，下方信息(名称/日期/设备/编码/条码)
// 短边一排连续半圆透穿孔(竖版上下/横版左右自适应)，模拟可撕票据质感
export const vertical: TicketTemplate = {
  id: 'vertical',
  name: '竖版票根',
  background: 'primary',
  frostedBg: true,
  rotateForLandscape: true,
  photo: { x: 0, y: 0, w: 1, h: 0.54 },
  photoRadius: 0,
  photoFit: 'cover',
  decorations: [
    { type: 'perforation', x: 0.555, dash: 14, gap: 10, color: 'textOnBg', width: 1.5, orient: 'h' },
    { type: 'punchRow', side: 'short-edges', r: 0.026, gap: 0.02 },
    { type: 'barcode', x: 0.3, y: 0.865, w: 0.4, h: 0.075, color: 'textOnBg' },
  ],
  fields: {
    location: { x: 0.5, y: 0.62, align: 'center', size: 0.05, weight: 800, color: 'textOnBg', maxWidth: 0.9 },
    date: { x: 0.5, y: 0.7, align: 'center', size: 0.034, weight: 500, color: 'textOnBg', maxWidth: 0.9, group: 'info' },
    device: { x: 0.5, y: 0.76, align: 'center', size: 0.034, weight: 500, color: 'textOnBg', maxWidth: 0.9, group: 'info' },
    code: { x: 0.5, y: 0.815, align: 'center', size: 0.034, weight: 700, color: 'textOnBg', prefix: 'NO.', maxWidth: 0.9, group: 'info' },
    brand: { x: 0.5, y: 0.955, align: 'center', size: 0.016, weight: 500, color: 'textOnBg', uppercase: true, letterSpacing: 2 },
  },
  preferRatio: '3:4',
}