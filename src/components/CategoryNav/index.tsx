import Skeleton from '../Skeleton'
import './index.less'

/**
 * 分类导航：左侧一列「分类 + 数量」。
 *
 * 点一次筛选；已选中的再点不做任何事——取消统一走顶部「全部」项。
 * 早先是「再点一次取消」，结果用户想确认当前分类时反而被踢回全量列表。
 *
 * 自己做容器（白卡），不依赖页面背景，所以放在任何页面里都能直接用。
 * 宽度固定，右侧内容区自适应；窄屏自动收成一排横滚 chips。
 *
 * isLoading 时按同样的行高铺一批灰条——分类接口通常比列表快，
 * 没有骨架就会先跳出一个「全部 0」，数据回来再纠正。
 */

export interface CategoryNavItem {
  /** 分类名，同时作为唯一标识 */
  name: string
  /** 该分类下的条目数 */
  count: number
  /** 装饰色号 1-5，只作用在选中态；不传则用主色蓝 */
  tone?: number
}

export interface CategoryNavProps {
  /** 栏目标题，不传则不渲染标题行 */
  title?: string
  /** 「全部」项显示的条目总数；不传则不渲染「全部」项 */
  total?: number
  /** 「全部」项的文案，默认「全部」 */
  allLabel?: string
  items: CategoryNavItem[]
  /** 当前选中的分类名；传 undefined 表示「全部」 */
  value?: string
  /** 选中分类时回调；回「全部」由「全部」项回传 undefined */
  onChange: (name?: string) => void
  /** 加载态：忽略 items，渲染等高的骨架行 */
  isLoading?: boolean
  /** 追加在外层容器上的类名 */
  className?: string
}

/** 骨架行的文字条宽度，长短交替，看起来更像真实分类名；条数按「全部 + 10 类」估 */
const PH_W = [30, 42, 52, 40, 56, 48, 44, 38, 50, 46, 54]

export default function CategoryNav({
  title,
  total,
  allLabel = '全部',
  items,
  value,
  onChange,
  isLoading,
  className
}: CategoryNavProps) {
  if (isLoading) {
    return (
      <nav className={`cat-nav${className ? ` ${className}` : ''}`} aria-busy="true">
        {title && <div className="cat-nav-hd">{title}</div>}

        <div className="cat-nav-list">
          {PH_W.map((w, i) => (
            <div className="cat-item is-ph" key={i}>
              <Skeleton width={w} height={11} radius={4} />
              <Skeleton width={16} height={10} radius={3} className="cat-num" />
            </div>
          ))}
        </div>
      </nav>
    )
  }

  return (
    <nav className={`cat-nav${className ? ` ${className}` : ''}`}>
      {title && <div className="cat-nav-hd">{title}</div>}

      <div className="cat-nav-list">
        {total !== undefined && (
          <button
            type="button"
            className={`cat-item${value ? '' : ' on'}`}
            aria-current={value ? undefined : 'true'}
            onClick={() => onChange(undefined)}
          >
            <span className="cat-name">{allLabel}</span>
            <span className="cat-num">{total}</span>
          </button>
        )}

        {items.map((it) => {
          const on = value === it.name
          const tone = on && it.tone ? ` tone-${it.tone}` : ''
          return (
            <button
              key={it.name}
              type="button"
              className={`cat-item${on ? ' on' : ''}${tone}`}
              aria-current={on ? 'true' : undefined}
              onClick={() => {
                // 已选中的再点保持不动：取消统一走「全部」，避免误触回全量
                if (!on) onChange(it.name)
              }}
            >
              <span className="cat-name">{it.name}</span>
              <span className="cat-num">{it.count}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
