type Location = Readonly<{ x: number; y: number; z: number }>

export const platformDollGreeting = 'Hello, good hunter.'
export const platformDollCaptionSeconds = 3.2

// Feet height keeps this from triggering on the island directly above the platform.
export function createPlatformDollEncounter() {
  let greeted = false
  return (player: Location, doll: Location) => {
    if (greeted || Math.abs(player.y-doll.y) > .72 ||
      (player.x-doll.x)**2 + (player.z-doll.z)**2 > 2.8**2) return false
    greeted = true
    return true
  }
}