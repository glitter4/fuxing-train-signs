import type { LayoutNode, NodePatch, PatchMap, PlateValues } from '../core/types'
import { str, type PlateSpec } from './types'

const layers = ['train', 'clock', 'coach', 'car', 'route', 'dots']
const layout: LayoutNode = {
  tag: 'RelativeLayout',
  attrs: { 'android:background': '#000000' },
  children: layers.map(id => ({
    tag: id === 'coach' || id === 'dots' ? 'ImageView' : 'TextView',
    attrs: { 'android:id': id },
    children: [],
  })),
}

const defaults = { trainNumber: 'G2587', clock: '18:40', carNumber: '2', origin: '北京南站', destination: '连云港站' }
const height = 64
// The photographed 12-row numerals are about 63% of the visible Han glyph height.
const stationSize = 21

function routeText(values: PlateValues) {
  return [str(values, 'origin'), str(values, 'destination')].filter(Boolean).join('—')
}

function displayWidth(values: PlateValues) {
  const columns = Array.from(routeText(values)).reduce((width, char) =>
    width + (/[\x20-\x7e]/.test(char) ? 0.62 : 1), 0)
  return Math.max(120, Math.ceil(columns * stationSize) + 8)
}

export const plate13: PlateSpec = {
  id: 'plate13', name: '和谐号 · CRH380B',
  ratio: displayWidth(defaults) / height, ratioFor: values => displayWidth(values) / height,
  designHeight: height, layout, fonts: ['crhDisplay'],
  cover: 'covers/thumbs/crh380b-g2587.webp',
  defaults,
  fields: [
    { key: 'trainNumber', label: '车次', kind: 'train', maxLength: 15, required: true },
    { key: 'clock', label: '显示时间', kind: 'text', maxLength: 5, placeholder: defaults.clock, required: true },
    { key: 'carNumber', label: '车厢号', kind: 'number', maxLength: 2, required: true },
    { key: 'origin', label: '始发站', kind: 'text', maxLength: 40, required: true },
    { key: 'destination', label: '终到站', kind: 'text', maxLength: 40, required: true },
  ],
  build(values, { k }) {
    const patches: PatchMap = new Map()
    const width = displayWidth(values)
    const frame = (x: number, y: number, width: number, height: number): NodePatch => ({
      width: k(width), height: k(height), margin: { l: k(x), t: k(y) },
    })
    const amber: NodePatch = {
      color: '#ffbe46', font: 'crhDisplay', sizePx: k(16),
      glow: { color: '#ff8100', blur: k(1.25) }, gravity: 'center', fitWidth: true,
    }
    const topRow = { ...amber, scaleX: 0.95 }
    patches.set('train', {
      ...frame(3, 1, width - 47, 18), ...topRow, text: str(values, 'trainNumber').toUpperCase(),
      gravity: 'left|center_vertical',
    })
    patches.set('clock', {
      ...frame(width - 43, 1, 40, 18), ...topRow, text: str(values, 'clock').replace('：', ':'),
      gravity: 'right|center_vertical',
    })
    const car = str(values, 'carNumber')
    const carWidth = Array.from(car).reduce((sum, digit) => sum + (digit === '1' ? 5 : 9), 0)
    const left = (width - 20 - 4 - carWidth) / 2
    patches.set('coach', { ...frame(left, 22, 20, 13), image: 'displays/coach-380b.svg' })
    patches.set('car', { ...frame(left + 24, 19, carWidth, 18), ...amber, text: car })
    patches.set('route', {
      ...frame(0, 36, width, 28), ...amber, font: 'screenSong', text: routeText(values),
      sizePx: k(stationSize), bold: true,
      padding: { l: k(2), r: k(2) },
    })
    patches.set('dots', { ...frame(0, 0, width, height), image: 'displays/dots-380b.svg', scaleType: 'centerCrop' })
    return patches
  },
}
