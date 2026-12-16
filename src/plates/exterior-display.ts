import type { FontKey, LayoutNode, PatchMap, PlateValues } from '../core/types'
import { str, type PlateField, type PlateSpec } from './types'

type Rect = [x: number, y: number, width: number, height: number]
type DisplayText = 'car' | 'train' | 'rows' | 'route' | 'origin' | 'destination'

interface DisplayLabel {
  id: DisplayText
  rect: Rect
  size: number | ((value: string) => number)
  font?: FontKey
  align?: 'left' | 'right'
}

interface DisplayImage {
  id: string
  rect: Rect
  image: string
}

interface DisplayDesign {
  number: number
  cover?: string
  name: string
  width: number
  height: number
  font: FontKey
  fonts: FontKey[]
  color: string
  glow: { color: string; blur: number }
  fitWidth?: 'uniform'
  carSuffix?: string
  rowSuffix?: string | ((route: string) => string)
  separator?: string
  defaults: Record<'carNumber' | 'trainNumber' | 'firstRow' | 'lastRow' | 'origin' | 'destination', string>
  layers: (DisplayLabel | DisplayImage)[]
}

const fields: PlateField[] = [
  { key: 'carNumber', label: '车厢号', kind: 'number', maxLength: 2, required: true, group: '车厢与席位' },
  { key: 'trainNumber', label: '车次', kind: 'train', maxLength: 15, required: true, group: '车厢与席位' },
  { key: 'firstRow', label: '起始排号', kind: 'number', maxLength: 2, required: true, group: '车厢与席位' },
  { key: 'lastRow', label: '结束排号', kind: 'number', maxLength: 2, required: true, group: '车厢与席位' },
  { key: 'origin', label: '始发站', kind: 'text', maxLength: 40, required: true, group: '运行区间' },
  { key: 'destination', label: '终到站', kind: 'text', maxLength: 40, required: true, group: '运行区间' },
]

export function exteriorDisplay(design: DisplayDesign): PlateSpec {
  const layout: LayoutNode = {
    tag: 'RelativeLayout',
    attrs: { 'android:background': '#000000' },
    children: design.layers.map(layer => ({
      tag: 'image' in layer ? 'ImageView' : 'TextView',
      attrs: { 'android:id': layer.id },
      children: [],
    })),
  }

  function labels(values: PlateValues): Record<DisplayText, string> {
    const car = str(values, 'carNumber')
    const origin = str(values, 'origin')
    const destination = str(values, 'destination')
    const route = [origin, destination].filter(Boolean).join(design.separator ?? '')
    const suffix = typeof design.rowSuffix === 'function' ? design.rowSuffix(route) : design.rowSuffix ?? ''
    const rows = ['firstRow', 'lastRow']
      .map(key => str(values, key))
      .filter(Boolean)
      .map(row => row + suffix)
    return {
      car: car && car + (design.carSuffix ?? ''),
      train: str(values, 'trainNumber').toUpperCase(),
      rows: rows.join('↔'),
      route,
      origin, destination,
    }
  }

  return {
    id: `plate${design.number}`,
    name: design.name,
    ratio: design.width / design.height,
    designHeight: design.height,
    cover: design.cover ?? `covers/bg_plate_${design.number}.png`,
    fields, fonts: design.fonts, defaults: design.defaults, layout,
    build(values, { k }): PatchMap {
      const text = labels(values)
      const patches: PatchMap = new Map()
      for (const layer of design.layers) {
        const [x, y, width, height] = layer.rect
        const frame = { width: k(width), height: k(height), margin: { l: k(x), t: k(y) } }
        if ('image' in layer) {
          patches.set(layer.id, { ...frame, image: `displays/${layer.image}`, scaleType: 'fitXY' })
        } else {
          const value = text[layer.id]
          const size = typeof layer.size === 'function' ? layer.size(value) : layer.size
          patches.set(layer.id, {
            ...frame, text: value, sizePx: k(size), font: layer.font ?? design.font,
            gravity: layer.align ? layer.align + '|center_vertical' : 'center',
            bold: true, color: design.color, fitWidth: design.fitWidth ?? true,
            padding: { l: k(5), r: k(5) },
            glow: { color: design.glow.color, blur: k(design.glow.blur) },
          })
        }
      }
      return patches
    },
  }
}
