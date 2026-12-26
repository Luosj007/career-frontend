import './index.less'

interface NavBadgeProps {
  /** 角标数量；0 或负数不渲染 */
  count: number
  /** 悬停提示，说明这个数字代表什么 */
  title?: string
}

/**
 * 侧栏菜单角标：红底白字，数字超过 99 收口为 99+。
 * 只负责展示，数量来源与刷新时机由布局层决定。
 */
export default function NavBadge({ count, title }: NavBadgeProps) {
  if (count <= 0) return null
  return (
    <span className="nav-badge" title={title}>
      {count > 99 ? '99+' : count}
    </span>
  )
}
