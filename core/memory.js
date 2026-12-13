export function createMemory(rules) {
  let count = 0
  return {
    get count() { return count },
    trigger(event) {
      if (!rules[count]?.when(event)) return false
      count++
      return true
    },
    reset() { count = 0 }
  }
}
