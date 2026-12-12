import { exteriorDisplay } from './exterior-display'

export const plate10 = exteriorDisplay({
  number: 10, name: '车外屏 · 琥珀点阵', width: 600, height: 150,
  font: 'screenSong', fonts: [], color: '#ffda66', glow: { color: '#ff9109', blur: 6 },
  carSuffix: '车', rowSuffix: '排', separator: '→',
  defaults: { carNumber: '15', trainNumber: 'G6334', firstRow: '01', lastRow: '15', origin: '珠海', destination: '深圳北' },
  layers: [
    { id: 'screen', rect: [0, 0, 600, 150], image: 'amber-screen.svg' },
    { id: 'car', rect: [11, 32, 134, 91], size: 54 },
    { id: 'train', rect: [143, 12, 148, 76], size: 55, align: 'left' },
    { id: 'rows', rect: [294, 11, 282, 76], size: 53, align: 'right' },
    { id: 'route', rect: [141, 69, 436, 70], size: 54, align: 'right' },
    { id: 'matrix', rect: [0, 0, 600, 150], image: 'amber-matrix.svg' },
  ],
})
