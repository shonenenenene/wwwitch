import type { Kit } from '../architecture'
import type { Batch, XYZ } from '../batch'
import { lift } from '../route.ts'

const half = lift.width / 2
const length = lift.exit - lift.entry
const front = -lift.exit

// Пока кабина наверху, бетонный простенок скрывает мост и небо шахты.
export function liftShaft({ stone, metal, stencil, white }: Kit) {
  const lintel = lift.bottom + 5.6
  stone.box(0, lintel + 14, front - 2, 14, 28, 4, 0x70716b, 5)
  stone.box(0, lintel + .26, front - 2, 14, .52, 4.12, 0x414442)
  // Не выносить подпорные блоки сквозь криволинейную стенку наружу.
  stone.box(0, -21.5, -lift.entry + .35, 5.1, 41.8, .7, 0x565854)
  stone.box(0, 7.3, -lift.center, 7.4, 3, length, 0x494c49)
  for (const sign of [-1, 1]) {
    const x = sign * half
    stone.box(x + sign * .9, -9, -lift.center, .7, 52, length, 0x62625f, 6)
    stone.box(x + sign * 2.25, -14, front - 2, 4.5, 37, 4, 0x767a78, 6)
    for (const z of [front + .55, -lift.entry - .55]) {
      metal.box(x + sign * .34, -9, z, .43, 40, .52, 0x292c2d)
      metal.box(x + sign * .12, -9, z, .1, 40, .2, 0x8e9394)
    }
    for (let i = 0; i < 3; i++) {
      metal.box(x + sign * .38, -9, -lift.center + i * .24, .085, 40, .085, 0x303030)
    }
    for (let y = lift.bottom; y <= 4; y += 2) {
      metal.box(x + sign * .38, y, -lift.center, .18, .16, length, 0x363739)
      metal.box(x + sign * .05, y, front + .55, .08, .11, .26, 0xffaa52)
    }
    metal.box(x * .86, -.4, front + .06, .12, 10.3, .11, 0x333333)
    metal.box(x * .86, 1.6, front + .13, .047, 3.9, .06, 0xffac55)
    // Указатели уровня проходят перед глазами во время спуска.
    for (let y = -.9; y > lintel + .7; y -= 1.55) {
      const z = front + .04
      const halfArrow: [XYZ, XYZ, XYZ, XYZ] = [
        [0, y - .34, z], [sign * .48, y - .07, z], [sign * .48, y + .07, z], [0, y - .2, z],
      ]
      if (sign < 0) halfArrow.reverse()
      metal.quad(...halfArrow, 0xff9b37)
    }
    metal.box(x * .88, lintel - .13, front - 1.9, .51, .26, .65, 0x343638)
    white.push([x * .88, lintel - .27, front - 1.9])
  }
  stencil.quad([-1,.9,front+.04], [1,.9,front+.04],
    [1,3,front+.04], [-1,3,front+.04], 0xeee7d3)
}

// Настил и перила перемещаются вместе. Поперечная перекладина убирается отдельно.
export function liftCar(deck: Batch, gate: Batch) {
  deck.box(0, -.42, -lift.center, lift.width, .8, length, 0x282b2c)
  for (let i = 0; i < 12; i++) {
    const z = -lift.entry - (i + .5) * length / 12
    deck.box(0, -.035, z, lift.width - .05, .07, length / 12 - .02, i % 2 ? 0x494b4b : 0x424547)
  }
  for (const sign of [-1, 1]) {
    const x = sign * (half - .08)
    deck.box(x * .86, .008, -lift.center, .085, .016, length, 0xe9933b)
    deck.box(x, .12, -lift.center, .15, .24, length, 0x343638)
    for (const z of [front + .22, -lift.center, -lift.entry - .22]) {
      deck.box(x, .59, z, .13, 1.18, .14, 0x484b4b)
    }
    for (const y of [.64, 1.14]) deck.box(x, y, -lift.center, .09, .085, length, 0xb69a67)
    const post = sign * (half - .18)
    deck.box(post, .72, front + .21, .29, 1.44, .36, 0x393d3f)
    deck.box(post, 1.29, front + .21, .305, .12, .38, 0xff9335)
    deck.box(post, 1.44, front + .21, .32, .06, .39, 0x1d1e20)
    deck.box(post, 10.4, front + .21, .064, 18, .064, 0x242628)
  }
  const z = front + .21
  gate.box(0, 1.01, z, lift.width - .35, .21, .12, 0x191d1f)
  gate.box(0, .52, z, lift.width - .35, .07, .08, 0x575955)
  for (let i = -7; i <= 7; i++) {
    const x = i * .3
    gate.quad([x-.12,.93,z+.063], [x+.03,.93,z+.063], [x+.12,1.09,z+.063], [x-.03,1.09,z+.063], 0xffac46)
  }
}
