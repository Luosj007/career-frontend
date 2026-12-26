import type { CSSProperties, ReactNode } from 'react'
import { Empty } from 'antd'
import Skeleton from '../Skeleton'
import './index.less'

/**
 * 表格：白卡容器 + 表头 + 数据行。
 *
 * 列由 columns 声明，宽度两种写法：
 *   flex: 240   → 按比例分配（和其他 flex 列一起铺满容器）
 *   width: 128  → 固定 px
 * 所以页面不用再为每列写一个 .c-xxx 类。
 *
 * 加载态分两种：首次进来（还没有任何数据）铺骨架行；之后换筛选条件重新请求时
 * 保留旧行并整体压淡——和技能库同一套做法，避免整屏闪一下导致页面高度跳动。
 */

/** 骨架条宽度，按列序循环：长短不一才像真实数据，全一样宽看着像色块 */
const SKEL_W = ['68%', '52%', '60%', '44%', '50%', '46%']

export interface TableColumn<T> {
  /** 列唯一标识，同时作为 React key */
  key: string
  title: ReactNode
  /** 按比例分配剩余宽度，默认 1 */
  flex?: number
  /** 固定宽度，优先于 flex */
  width?: number
  /** 追加到表头与单元格上的类名，如 'cell-nowrap' */
  className?: string
  render: (row: T, index: number) => ReactNode
}

export interface TableProps<T> {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string | number
  isLoading?: boolean
  /** 空态文案 */
  empty?: ReactNode
  /** 卡片内标题，渲染在表头上方（不传则没有标题行） */
  title?: ReactNode
  /** 行附加类名（如高亮选中行） */
  rowClassName?: (row: T, index: number) => string | undefined
  /** 首次加载的骨架行数，默认 6；传当页 size 能让骨架与真实表格等高 */
  skeletonRows?: number
  /** 外层附加类名 */
  className?: string
}

function colStyle<T>(col: TableColumn<T>): CSSProperties {
  return col.width !== undefined
    ? { flex: `0 0 ${col.width}px` }
    : { flex: `${col.flex ?? 1} 1 0` }
}

export default function Table<T>({
  columns,
  rows,
  rowKey,
  isLoading,
  empty = '暂无数据',
  title,
  rowClassName,
  skeletonRows = 6,
  className
}: TableProps<T>) {
  /** 首次加载：一条数据都还没有，铺骨架行占住表格高度 */
  const isFirstLoad = isLoading && rows.length === 0

  return (
    <div className={`tbl${className ? ` ${className}` : ''}`}>
      {title && <div className="tbl-title">{title}</div>}

      <div className="tbl-h">
        {columns.map((c) => (
          <div key={c.key} className={c.className} style={colStyle(c)}>
            {c.title}
          </div>
        ))}
      </div>

      {isFirstLoad ? (
        Array.from({ length: skeletonRows }, (_, i) => (
          <div className="tbl-item" key={`skel-${i}`}>
            <div className="tbl-r is-skel">
              {columns.map((c, ci) => (
                <div key={c.key} className={c.className} style={colStyle(c)}>
                  <Skeleton width={SKEL_W[ci % SKEL_W.length]} height={12} radius={4} />
                </div>
              ))}
            </div>
          </div>
        ))
      ) : rows.length === 0 ? (
        <div className="tbl-state">
          <Empty description={empty} />
        </div>
      ) : (
        // 换筛选条件的重新请求：旧行留着压淡，不闪骨架、页面高度不动
        <div className={isLoading ? 'tbl-isBusy' : undefined}>
          {rows.map((row, i) => {
            const cls = rowClassName?.(row, i)
            return (
              <div className="tbl-item" key={rowKey(row)}>
                <div className={`tbl-r${cls ? ` ${cls}` : ''}`}>
                  {columns.map((c) => (
                    <div key={c.key} className={c.className} style={colStyle(c)}>
                      {c.render(row, i)}
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
