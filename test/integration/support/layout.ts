import type { Locator } from '@playwright/test'

export interface GridLayout {
  columns: number
  columnGap: number
  rowGap: number
  /** Tile width and height, from the first tile. */
  tile: { width: number; height: number }
  width: number
}

/** How a gallery grid is laid out, read from the browser. */
export async function gridLayout(grid: Locator): Promise<GridLayout> {
  return await grid.evaluate((element) => {
    const style = getComputedStyle(element)
    const first = element.querySelector('li')
    const tile = first?.getBoundingClientRect()
    return {
      columns: style.gridTemplateColumns.split(' ').length,
      columnGap: Number.parseFloat(style.columnGap),
      rowGap: Number.parseFloat(style.rowGap),
      tile: { width: tile?.width ?? 0, height: tile?.height ?? 0 },
      width: element.getBoundingClientRect().width,
    }
  })
}
