import type { Box } from './types'
import { fontFamily } from './fonts'

const imageCache = new Map<string, HTMLImageElement>()
const imageLoading = new Map<string, Promise<HTMLImageElement | null>>()

export function assetUrl(path: string): string {
  if (/^(https?:|data:|blob:)/.test(path)) return path
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`
}

/** 封面原图 → 导航用 WebP 缩略图；非封面路径原样返回。 */
export function coverThumb(cover: string): string {
  const match = /^(.*covers\/)([^/]+)\.png$/.exec(cover)
  return match ? `${match[1]}thumbs/${match[2]}.webp` : cover
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  const cached = imageCache.get(src)
  if (cached) return Promise.resolve(cached)
  const loading = imageLoading.get(src)
  if (loading) return loading
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      const done = (): void => {
        imageCache.set(src, img)
        resolve(img)
      }
      // 先解码再绘制，避免首帧 fillText/drawImage 时同步解码大图造成卡顿。
      if (typeof img.decode === 'function') {
        img.decode().then(done, () => resolve(null))
      } else {
        done()
      }
    }
    img.onerror = () => resolve(null)
    img.src = assetUrl(src)
  })
  imageLoading.set(src, promise)
  return promise
}

/** 供 Node 预览等非浏览器环境注入已加载的图片。 */
export function putImage(src: string, image: CanvasImageSource & { width: number; height: number }): void {
  imageCache.set(src, image as unknown as HTMLImageElement)
}

/** 预加载布局树中出现的所有图片，保证导出时图片已就绪。 */
export async function preloadImages(box: Box): Promise<void> {
  const tasks: Promise<unknown>[] = []
  const walk = (node: Box): void => {
    if (node.image) tasks.push(loadImage(node.image.src))
    node.children.forEach(walk)
  }
  walk(box)
  await Promise.all(tasks)
}

function drawImage(ctx: CanvasRenderingContext2D, box: Box): void {
  if (!box.image) return
  const img = imageCache.get(box.image.src)
  if (!img) return
  const x = box.x
  const y = box.y
  const w = box.w
  const h = box.h
  const scaleType = box.image.scaleType
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  if (scaleType === 'centerCrop') {
    const scale = Math.max(w / img.width, h / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  } else if (scaleType === 'centerInside' || scaleType === 'fitCenter') {
    const scale = Math.min(w / img.width, h / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  } else {
    ctx.drawImage(img, x, y, w, h)
  }
  ctx.restore()
}

export interface TextRunLayout {
  contentX: number
  contentY: number
  contentW: number
  contentH: number
  glyphLine: number
  lineHeight: number
  textWidth: number
  scaleX: number
  scaleY: number
  originX: number
  baseline: number
}

/** 计算一个 TextView 的文字绘制位置；Canvas 与 SVG 导出共用，保证几何一致。 */
export function computeTextRun(
  box: Box,
  rawWidth: number,
  ascent: number,
  descent: number,
): TextRunLayout {
  const t = box.text!
  const contentX = box.x + box.padding.l
  const contentY = box.y + box.padding.t
  const contentW = Math.max(0, box.w - box.padding.l - box.padding.r)
  const contentH = Math.max(0, box.h - box.padding.t - box.padding.b)
  const scaleX = t.fitWidth && rawWidth > 0 ? Math.min(t.scaleX, contentW / rawWidth) : t.scaleX
  const scaleY = t.fitWidth === 'uniform' ? scaleX : 1
  const scaledAscent = ascent * scaleY
  const glyphLine = (ascent + descent) * scaleY
  const lineHeight = glyphLine * (t.lineHeightFactor ?? 1)
  const topPad = (lineHeight - glyphLine) / 2
  const textWidth = rawWidth * scaleX
  const parts = t.gravity.split('|')
  const centerH = parts.includes('center') || parts.includes('center_horizontal')
  const centerV = parts.includes('center') || parts.includes('center_vertical')
  const rightH = parts.includes('right') || parts.includes('end')
  const bottomV = parts.includes('bottom')
  let originX = contentX
  if (centerH) originX = contentX + (contentW - textWidth) / 2
  else if (rightH) originX = contentX + contentW - textWidth
  if (t.marquee && textWidth > contentW) {
    originX = contentX - (t.scrollX ?? 0)
  }
  let baseline = contentY + topPad + scaledAscent
  if (centerV) baseline = contentY + (contentH - lineHeight) / 2 + topPad + scaledAscent
  else if (bottomV) baseline = contentY + contentH - lineHeight + topPad + scaledAscent
  baseline += t.baselineOffset ?? 0
  return { contentX, contentY, contentW, contentH, glyphLine, lineHeight, textWidth, scaleX, scaleY, originX, baseline }
}

// 手机可能把 ↔ 替换为彩色表情。按一个 em 留位，箭头与文字共用填色和辉光。
function drawDisplayArrow(ctx: CanvasRenderingContext2D, x: number, size: number, both: boolean): void {
  ctx.save()
  ctx.translate(x, -size * 0.36)
  ctx.scale(size, size)
  ctx.beginPath()
  ctx.moveTo(0.05, 0)
  if (both) {
    ctx.lineTo(0.29, -0.18)
    ctx.lineTo(0.29, -0.05)
  } else {
    ctx.lineTo(0.05, -0.05)
  }
  ctx.lineTo(0.71, -0.05)
  ctx.lineTo(0.71, -0.18)
  ctx.lineTo(0.95, 0)
  ctx.lineTo(0.71, 0.18)
  ctx.lineTo(0.71, 0.05)
  if (both) {
    ctx.lineTo(0.29, 0.05)
    ctx.lineTo(0.29, 0.18)
  } else {
    ctx.lineTo(0.05, 0.05)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** 在给定 canvas 上绘制单个 TextView（含裁剪）；供 SVG 缺字回退复用。 */
export function drawTextBox(ctx: CanvasRenderingContext2D, box: Box): void {
  const t = box.text
  if (!t || !t.value) return
  ctx.font = `${t.bold ? '700 ' : ''}${t.sizePx}px ${fontFamily(t.font)}`
  ctx.fillStyle = t.color
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  const parts = t.glow ? t.value.split(/([↔→])[\uFE0E\uFE0F]?/u) : [t.value]
  const metrics = ctx.measureText(parts[0] || '0')
  const widths = parts.map((part, index) => {
    if (index % 2 === 1) return t.sizePx
    if (!part) return 0
    return index === 0 ? metrics.width : ctx.measureText(part).width
  })
  const drawLine = () => {
    let x = 0
    parts.forEach((part, index) => {
      if (index % 2 === 1) drawDisplayArrow(ctx, x, t.sizePx, part === '↔')
      else if (part) ctx.fillText(part, x, 0)
      x += widths[index]
    })
  }
  const ascent = metrics.fontBoundingBoxAscent ?? t.sizePx * 0.88
  const descent = metrics.fontBoundingBoxDescent ?? t.sizePx * 0.22
  const run = computeTextRun(box, widths.reduce((sum, width) => sum + width, 0), ascent, descent)
  ctx.save()
  ctx.beginPath()
  if (t.glow) ctx.rect(box.x, box.y, box.w, box.h)
  else ctx.rect(run.contentX, run.contentY, run.contentW, run.contentH)
  ctx.clip()
  ctx.translate(run.originX, run.baseline)
  ctx.scale(run.scaleX, run.scaleY)
  if (t.glow) {
    ctx.shadowColor = t.glow.color
    ctx.shadowBlur = t.glow.blur
    drawLine()
    ctx.shadowBlur = t.glow.blur * 0.36
  }
  drawLine()
  ctx.restore()
}

export function renderBox(ctx: CanvasRenderingContext2D, box: Box): void {
  if (!box.visible) return
  ctx.save()
  ctx.beginPath()
  ctx.rect(box.x, box.y, box.w, box.h)
  ctx.clip()
  if (box.bg && box.bg !== 'border') {
    ctx.fillStyle = box.bg
    ctx.fillRect(box.x, box.y, box.w, box.h)
  }
  if (box.border) {
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'
    ctx.lineWidth = 1
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, Math.max(0, box.w - 1), Math.max(0, box.h - 1))
  }
  if (box.image) drawImage(ctx, box)
  if (box.text) drawTextBox(ctx, box)
  for (const child of box.children) renderBox(ctx, child)
  ctx.restore()
}

/** 创建离屏画布并按布局树绘制，用于预览与导出。 */
export function renderToCanvas(canvas: HTMLCanvasElement, box: Box, width: number, height: number): void {
  const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1))
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  renderBox(ctx, box)
}
