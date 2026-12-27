/** Mirrors TemplateText::is_same() in PHP. */
function isSame(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase()
}

/** A name no template has yet: the one asked for, or it with a number added. */
export function freeName(name: string, taken: string[]): string {
  let free = name
  for (let number = 2; taken.some((other) => isSame(other, free)); number++) {
    free = `${name} ${number}`
  }
  return free
}
