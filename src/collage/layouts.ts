// ===== 拼图布局预设 =====
// 每个布局用「网格行列数 + 单元格跨度」描述。
// 跨度写法与 CSS Grid 一致：r = 跨几行，c = 跨几列，s = [行起点, 列起点]（1 起始，可选）。
// 不写 cells 时表示均分网格（rows × cols 个单元格）。

export interface CellDef {
  /** 跨行数 */
  r?: number
  /** 跨列数 */
  c?: number
  /** 显式起点 [row, col]，1 起始 */
  s?: [number, number]
}

export interface LayoutDef {
  id: string
  /** 单元格数量 */
  count: number
  rows: number
  cols: number
  cells?: CellDef[]
}

/** 均分网格（自动生成 rows × cols 个等大单元格） */
function grid(id: string, rows: number, cols: number): LayoutDef {
  return { id, count: rows * cols, rows, cols }
}

function def(id: string, rows: number, cols: number, cells: CellDef[]): LayoutDef {
  return { id, count: cells.length, rows, cols, cells }
}

export const LAYOUTS: LayoutDef[] = [
  // ---- 1 张 ----
  grid('1-full', 1, 1),

  // ---- 2 张 ----
  def('2-tb', 2, 1, [{}, {}]),
  def('2-lr', 1, 2, [{}, {}]),
  def('2-l-wide', 1, 3, [{ c: 2 }, {}]),
  def('2-r-wide', 1, 3, [{}, { c: 2 }]),

  // ---- 3 张 ----
  def('3-cols', 1, 3, [{}, {}, {}]),
  def('3-rows', 3, 1, [{}, {}, {}]),
  def('3-t1b2', 2, 2, [{ c: 2 }, {}, {}]),
  def('3-t2b1', 2, 2, [{}, {}, { c: 2 }]),
  def('3-l1r2', 2, 2, [{ r: 2 }, {}, {}]),
  def('3-l2r1', 2, 2, [{}, { r: 2 }, {}]),
  def('3-l-feat', 3, 3, [{ r: 3, c: 2 }, { r: 1, c: 1 }, { r: 2, c: 1 }]),
  def('3-t-feat', 3, 3, [{ r: 2, c: 3 }, { r: 1, c: 1 }, { r: 1, c: 2 }]),

  // ---- 4 张 ----
  grid('4-2x2', 2, 2),
  def('4-cols', 1, 4, [{}, {}, {}, {}]),
  def('4-rows', 4, 1, [{}, {}, {}, {}]),
  def('4-t1b3', 2, 3, [{ c: 3 }, {}, {}, {}]),
  def('4-t3b1', 2, 3, [{}, {}, {}, { c: 3 }]),
  def('4-l1r3', 3, 2, [{ r: 3 }, {}, {}, {}]),
  def('4-l3r1', 3, 2, [{ r: 3, c: 1, s: [1, 2] }, {}, {}, {}]),
  def('4-l-feat', 3, 3, [{ r: 3, c: 2 }, {}, {}, {}]),
  def('4-121', 3, 2, [{ c: 2 }, {}, {}, { c: 2 }]),
  def('4-212', 2, 3, [{ r: 2 }, {}, { r: 2 }, {}]),

  // ---- 5 张 ----
  def('5-center', 3, 3, [{ c: 2 }, { r: 2 }, { r: 2 }, {}, { c: 2 }]),
  def('5-t1b4', 3, 2, [{ c: 2 }, {}, {}, {}, {}]),
  def('5-t4b1', 3, 2, [{}, {}, {}, {}, { c: 2 }]),
  def('5-l1r4', 4, 2, [{ r: 4 }, {}, {}, {}, {}]),
  def('5-l4r1', 4, 2, [{ r: 4, c: 1, s: [1, 2] }, {}, {}, {}, {}]),
  def('5-t2b3', 2, 6, [{ c: 3 }, { c: 3 }, { c: 2 }, { c: 2 }, { c: 2 }]),
  def('5-t3b2', 2, 6, [{ c: 2 }, { c: 2 }, { c: 2 }, { c: 3 }, { c: 3 }]),
  def('5-l-feat', 4, 3, [{ r: 4, c: 2 }, {}, {}, {}, {}]),
  def('5-131', 3, 3, [{ c: 3 }, {}, {}, {}, { c: 3 }]),

  // ---- 6 张 ----
  grid('6-3x2', 2, 3),
  grid('6-2x3', 3, 2),
  def('6-cols', 1, 6, [{}, {}, {}, {}, {}, {}]),
  def('6-rows', 6, 1, [{}, {}, {}, {}, {}, {}]),
  def('6-t1b5', 3, 4, [{ c: 4 }, { c: 2 }, { c: 2 }, { c: 2 }, { c: 1 }, { c: 1 }]),
  def('6-l-feat', 3, 3, [{ r: 1, c: 1 }, { r: 2, c: 2 }, { r: 1, c: 1 }, { r: 1, c: 1 }, { r: 1, c: 1 }, { r: 1, c: 1 }]),
  def('6-t-feat', 3, 3, [{ r: 2, c: 2 }, {}, {}, {}, {}, {}]),
  def('6-123', 3, 6, [{ c: 6 }, { c: 3 }, { c: 3 }, { c: 2 }, { c: 2 }, { c: 2 }]),
  def('6-321', 3, 6, [{ c: 2 }, { c: 2 }, { c: 2 }, { c: 3 }, { c: 3 }, { c: 6 }]),

  // ---- 7 张 ----
  def('7-feat-l', 3, 4, [{ r: 2, c: 3 }, {}, {}, {}, {}, {}, {}]),
  def('7-t1m2b4', 3, 4, [
    { c: 4 },
    { c: 2 },
    { c: 2 },
    { c: 1 },
    { c: 1 },
    { c: 1 },
    { c: 1 },
  ]),
  def('7-l1r6', 3, 3, [{ r: 3 }, {}, {}, {}, {}, {}, {}]),
  def('7-band', 3, 3, [{}, {}, {}, { c: 3 }, {}, {}, {}]),

  // ---- 8 张 ----
  grid('8-4x2', 2, 4),
  grid('8-2x4', 4, 2),
  def('8-l-feat', 4, 4, [{ r: 3, c: 3, s: [1, 1] }, { r: 1, c: 1, s: [1, 4] }, { r: 1, c: 1, s: [2, 4] }, { r: 1, c: 1, s: [3, 4] }, { r: 1, c: 1, s: [4, 4] }, { r: 1, c: 1, s: [4, 1] }, { r: 1, c: 1, s: [4, 2] }, { r: 1, c: 1, s: [4, 3] }]),
  def('8-t-feat', 4, 4, [{ r: 1, c: 1, s: [1, 1] }, { r: 1, c: 1, s: [1, 2] }, { r: 1, c: 1, s: [1, 3] }, { r: 1, c: 1, s: [1, 4] }, { r: 1, c: 1, s: [2, 1] }, { r: 1, c: 1, s: [3, 1] }, { r: 1, c: 1, s: [4, 1] }, { r: 3, c: 3, s: [2, 2] }]),
  def('8-sandwich', 4, 3, [{ c: 3 }, {}, {}, {}, {}, {}, {}, { c: 3 }]),

  // ---- 9 张 ----
  grid('9-3x3', 3, 3),
  def('9-t1b8', 3, 4, [{ c: 4 }, {}, {}, {}, {}, {}, {}, {}, {}]),
  def('9-l-feat', 4, 3, [{ r: 4, c: 1, s: [1, 1] }, {}, {}, {}, {}, {}, {}, {}, {}]),
  def('9-center-feat', 5, 5, [
    { r: 3, c: 3, s: [2, 2] },
    { r: 1, c: 2, s: [1, 1] },
    { r: 1, c: 2, s: [1, 3] },
    { r: 2, c: 1, s: [1, 5] },
    { r: 2, c: 1, s: [3, 5] },
    { r: 1, c: 2, s: [5, 4] },
    { r: 1, c: 2, s: [5, 2] },
    { r: 2, c: 1, s: [4, 1] },
    { r: 2, c: 1, s: [2, 1] },
  ]),

  // ---- 10 张 ----
  grid('10-5x2', 2, 5),
  grid('10-2x5', 5, 2),
  def('10-t2b8', 3, 4, [{ c: 2 }, { c: 2 }, {}, {}, {}, {}, {}, {}, {}, {}]),
  def('10-l-feat', 3, 4, [{ r: 3, c: 1, s: [1, 1] }, {}, {}, {}, {}, {}, {}, {}, {}, {}]),

  // ---- 12 张 ----
  grid('12-4x3', 3, 4),
  grid('12-3x4', 4, 3),
  def('12-t1b11', 6, 6, [{ r: 5, c: 5, s: [1, 1] }, { r: 1, c: 1, s: [1, 6] }, { r: 1, c: 1, s: [2, 6] }, { r: 1, c: 1, s: [3, 6] }, { r: 1, c: 1, s: [4, 6] }, { r: 1, c: 1, s: [5, 6] }, { r: 1, c: 1, s: [6, 1] }, { r: 1, c: 1, s: [6, 2] }, { r: 1, c: 1, s: [6, 3] }, { r: 1, c: 1, s: [6, 4] }, { r: 1, c: 1, s: [6, 5] }, { r: 1, c: 1, s: [6, 6] }]),

  // ---- 14 / 15 / 16 张 ----
  grid('14-7x2', 2, 7),
  grid('15-5x3', 3, 5),
  grid('16-4x4', 4, 4),
]

export const LAYOUT_MAP: Record<string, LayoutDef> = Object.fromEntries(
  LAYOUTS.map((l) => [l.id, l]),
)

export const DEFAULT_LAYOUT_ID = '4-2x2'

/** 按图片数量分组，便于左侧面板按「N 张」折叠展示 */
export function groupedLayouts(): { count: number; list: LayoutDef[] }[] {
  const map = new Map<number, LayoutDef[]>()
  for (const l of LAYOUTS) {
    if (!map.has(l.count)) map.set(l.count, [])
    map.get(l.count)!.push(l)
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([count, list]) => ({ count, list }))
}

export interface PlacedCell {
  index: number
  row: number
  col: number
  rowSpan: number
  colSpan: number
}

/**
 * 把布局定义解析成显式的行列坐标。
 * 复刻 CSS Grid `grid-auto-flow: row`（sparse 模式）的自动排布规则：
 * 游标只前进不回退，遇到放不下的跨度就换行。
 * 预览（DOM）与导出（Canvas）共用这份结果，保证几何完全一致。
 */
export function placeLayout(layout: LayoutDef): {
  rows: number
  cols: number
  cells: PlacedCell[]
} {
  const cols = Math.max(1, layout.cols)
  const defs: CellDef[] = layout.cells ?? Array.from({ length: layout.count }, () => ({}))
  const occupied: boolean[][] = []
  const ensureRow = (r: number) => {
    while (occupied.length <= r) occupied.push(new Array(cols).fill(false))
  }
  const fits = (r: number, c: number, rs: number, cs: number) => {
    if (c + cs > cols) return false
    for (let i = r; i < r + rs; i++) {
      ensureRow(i)
      for (let j = c; j < c + cs; j++) if (occupied[i][j]) return false
    }
    return true
  }
  const mark = (r: number, c: number, rs: number, cs: number) => {
    for (let i = r; i < r + rs; i++) {
      ensureRow(i)
      for (let j = c; j < c + cs; j++) occupied[i][j] = true
    }
  }

  const cells: PlacedCell[] = []
  let curR = 0
  let curC = 0

  defs.forEach((d, index) => {
    const rs = Math.max(1, d.r ?? 1)
    const cs = Math.min(cols, Math.max(1, d.c ?? 1))

    if (d.s) {
      const r = Math.max(0, d.s[0] - 1)
      const c = Math.max(0, Math.min(cols - cs, d.s[1] - 1))
      mark(r, c, rs, cs)
      cells.push({ index, row: r + 1, col: c + 1, rowSpan: rs, colSpan: cs })
      return
    }

    let r = curR
    let c = curC
    // 从游标处向后找第一个能放下的位置
    for (let guard = 0; guard < 4096; guard++) {
      if (c + cs > cols) {
        r += 1
        c = 0
        continue
      }
      if (fits(r, c, rs, cs)) break
      c += 1
    }
    mark(r, c, rs, cs)
    cells.push({ index, row: r + 1, col: c + 1, rowSpan: rs, colSpan: cs })
    curR = r
    curC = c + cs
  })

  const rows = Math.max(
    layout.rows,
    cells.reduce((m, c) => Math.max(m, c.row - 1 + c.rowSpan), 0),
  )
  return { rows, cols, cells }
}
