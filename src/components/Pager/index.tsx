import './index.less'

/**
 * 分页条：左边总条数，右边上一页 / 页码 / 下一页。
 *
 * 职业库和技能库共用。页码超过 7 个时首尾保留、当前页左右各留一个，中间折成省略号。
 */

/** 生成要渲染的页码序列，'...' 表示省略 */
function pageList(cur: number, pages: number): (number | '...')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)

  const keep = [...new Set([1, pages, cur - 1, cur, cur + 1])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b)

  const out: (number | '...')[] = []
  keep.forEach((n, i) => {
    if (i > 0 && n - keep[i - 1] > 1) out.push('...')
    out.push(n)
  })
  return out
}

export interface PagerProps {
  page: number
  size: number
  total: number
  onChange: (page: number) => void
}

export default function Pager({ page, size, total, onChange }: PagerProps) {
  // 一页能装下就不渲染：调用处不用再写 total > 0 之类的判断
  if (total <= size) return null

  const pages = Math.max(1, Math.ceil(total / size))

  return (
    <div className="pager">
      <span className="pg-total">共 {total} 条</span>

      <div className="pg-btns">
        <button className="pg" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          上一页
        </button>

        {pageList(page, pages).map((p, i) =>
          p === '...' ? (
            <span className="pg-gap" key={`gap-${i}`}>
              …
            </span>
          ) : (
            <button
              key={p}
              className={`pg num${p === page ? ' on' : ''}`}
              onClick={() => onChange(p)}
            >
              {p}
            </button>
          )
        )}

        <button className="pg" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          下一页
        </button>
      </div>
    </div>
  )
}
