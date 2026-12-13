// Метры. Камера смотрит вдоль −Z, уровень настила — Y = 0.
export const stations = [
  { x: -1.65, z: -24, number: '01', title: 'Интерфейсы' },
  { x: 1.65, z: -50, number: '02', title: 'Игры' },
  { x: -1.65, z: -76, number: '03', title: 'Инфраструктура' },
] as const

export const start = { x: 0, z: 5 }
export const decks = [
  { x: 0, z: 6, w: 12, d: 12 },
  ...stations.map(({ z }) => ({ x: 0, z, w: 10, d: 8 })),
]
export const bridges = stations.map(({ z }, i) => {
  const edge = decks[i].z - decks[i].d / 2
  return { x: [0, 0.65, -0.65][i], z: (edge + z + 4) / 2, w: 4.4, d: edge - z - 4 }
})
// Можно перепрыгнуть по опорам слева от второго моста или пройти по настилу.
export const supports = [-31.5, -37, -42.5].map(z => ({ x: -3.72, z, w: 2.45, d: 4 }))
export const surfaces = [...decks, ...bridges, ...supports]

export const fences = bridges.flatMap(({ x, z, w, d }) =>
  [-1, 1].map(side => ({ x: x + side * (w / 2 - 0.05), z, d })),
)
