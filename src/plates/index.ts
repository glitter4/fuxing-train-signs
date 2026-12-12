import type { PlateSpec } from './types'
import { plate10 } from './plate10'
import { plate11 } from './plate11'
import { plate12 } from './plate12'
import { plate13 } from './plate13'

export const PLATES: PlateSpec[] = [plate11, plate12, plate10, plate13]

export function getPlate(id: string): PlateSpec {
  const found = PLATES.find((plate) => plate.id === id)
  if (!found) throw new Error(`未实现的水牌样式：${id}`)
  return found
}
