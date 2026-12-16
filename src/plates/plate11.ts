import { exteriorDisplay } from './exterior-display'

const hasHan = (text: string) => /\p{Script=Han}/u.test(text)

export const plate11 = exteriorDisplay({
  number: 11, name: '车外屏 · 蓝环 LCD', width: 760, height: 216,
  font: 'screenHei', fonts: ['lcdG', 'lcdLatin'], color: '#e4faff', glow: { color: '#00aeff', blur: 6 },
  separator: '—', rowSuffix: route => hasHan(route) ? '排' : '', fitWidth: 'uniform',
  cover: 'covers/thumbs/blue-ring-1461.webp',
  defaults: { carNumber: '5', trainNumber: '1461', firstRow: '01', lastRow: '13', origin: 'BeiJing', destination: 'ShangHai' },
  layers: [
    { id: 'screen', rect: [0, 0, 760, 216], image: 'blue-overlay.svg' },
    { id: 'halo', rect: [12, 6, 202, 202], image: 'car-halo.png' },
    { id: 'car', rect: [50, 46, 126, 130], size: 103 },
    { id: 'train', rect: [203, 10, 236, 84], size: 49, align: 'left' },
    { id: 'rows', rect: [463, 11, 282, 84], size: 53 },
    // G4546 / G511: the whole route is centered between the ring and screen edge.
    { id: 'route', rect: [204, 115, 556, 101], size: text => hasHan(text) ? 50 : 54, font: 'lcdLatin' },
  ],
})
