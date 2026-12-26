import './index.less'

/**
 * 骨架块：加载态的灰色占位，带一道横扫的微光。
 *
 * 只画一个块，不关心上下文——宽高由调用方给，
 * 这样卡片、分类栏、标题里的数字都能复用同一套动画。
 */

export interface SkeletonProps {
  width?: number | string
  height?: number | string
  /** 圆角，默认 6 */
  radius?: number | string
  className?: string
}

export default function Skeleton({
  width = '100%',
  height = 12,
  radius = 6,
  className
}: SkeletonProps) {
  return (
    <span
      className={`skel${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}
