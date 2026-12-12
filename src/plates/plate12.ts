import { exteriorDisplay } from './exterior-display'

export const plate12 = exteriorDisplay({
  number: 12, name: '车外屏 · 青色 LCD', width: 610, height: 188,
  font: 'screenHei', fonts: ['lcdG'], color: '#06efff', glow: { color: '#00c8ff', blur: 8 },
  rowSuffix: '排',
  defaults: { carNumber: '8', trainNumber: 'G6446', firstRow: '01', lastRow: '11', origin: '深圳', destination: '汕头南' },
  layers: [
    { id: 'screen', rect: [0, 0, 610, 188], image: 'cyan-screen.svg' },
    { id: 'car', rect: [20, 25, 127, 135], size: 96 },
    { id: 'train', rect: [152, 9, 153, 70], size: 43 },
    { id: 'rows', rect: [319, 8, 253, 72], size: 44 },
    { id: 'origin', rect: [140, 82, 148, 85], size: 50, align: 'right' },
    { id: 'direction', rect: [291, 103, 102, 46], image: 'four-chevrons.svg' },
    { id: 'destination', rect: [399, 82, 201, 85], size: 50, align: 'left' },
  ],
})
