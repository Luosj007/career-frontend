import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  sub?: ReactNode
  /** 右侧操作按钮；不传则不渲染右侧容器 */
  children?: ReactNode
}

/** 页头：标题 + 副标题，右侧可放导出 / 新增 / 返回等按钮 */
export default function PageHeader({ title, sub, children }: PageHeaderProps) {
  return (
    <div className="phead">
      <div>
        <h1 className="h1">{title}</h1>
        {sub ? <div className="h1-sub">{sub}</div> : null}
      </div>
      {children ? <div className="phead-r">{children}</div> : null}
    </div>
  )
}
