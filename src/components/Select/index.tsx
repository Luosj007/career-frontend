import { useEffect, useRef, useState } from 'react'
import './index.less'

/**
 * 全站统一下拉选择器。
 *
 * 为什么不用 antd 的 Select / Dropdown：
 *   · antd 的菜单项 40px 高、圆角 8、阴影偏重，和本项目的卡片语言（16 圆角 + 极淡阴影）不搭
 *   · 筛选场景要「固定宽度 + 内容居中 + 打开时蓝色聚焦环」，antd 要覆写一堆内部类名
 *   · 自己写一个 80 行的组件，样式和交互都完全可控
 *
 * 用法：
 *   <Select value={v} options={[{ value: '', label: '全部' }]} onChange={setV} width={108} />
 */

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  /** 右侧的附加说明，如大类后面的职业数 */
  extra?: string
}

interface SelectProps<T extends string> {
  value: T
  options: SelectOption<T>[]
  onChange: (value: T) => void
  /** 固定宽度：传了它，切换选项时按钮宽度不会跳动 */
  width?: number
  className?: string
}

export default function Select<T extends string>({
  value,
  options,
  onChange,
  width,
  className
}: SelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false)
  /** 下方放不下时改为向上弹 */
  const [isUp, setIsUp] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const current = options.find((o) => o.value === value)

  // ---------- 点击外部 / Esc 关闭 ----------
  useEffect(() => {
    if (!isOpen) return

    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [isOpen])

  const toggle = () => {
    if (!isOpen && rootRef.current) {
      const r = rootRef.current.getBoundingClientRect()
      // 弹层最高 336px（见 less），估算实际高度时不能超过它
      const need = Math.min(options.length * 32 + 10, 336) + 8
      setIsUp(window.innerHeight - r.bottom < need && r.top > need)
    }
    setIsOpen((v) => !v)
  }

  return (
    <div className={`sel${className ? ` ${className}` : ''}`} ref={rootRef}>
      <button
        type="button"
        className={`sel-btn${isOpen ? ' is-open' : ''}`}
        style={width ? { width, minWidth: width } : undefined}
        onClick={toggle}
      >
        <span className="sel-label">{current?.label ?? '请选择'}</span>
        <svg className="sel-caret" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M3 4.75L6 7.75L9 4.75" />
        </svg>
      </button>

      {isOpen && (
        <div className={`sel-pop${isUp ? ' up' : ''}`} role="listbox">
          {options.map((o) => (
            <div
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              className={`sel-opt${o.value === value ? ' on' : ''}`}
              onClick={() => {
                onChange(o.value)
                setIsOpen(false)
              }}
            >
              <svg className="sel-tick" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.6 6.2L4.9 8.5L9.4 3.6" />
              </svg>
              <span className="sel-opt-label">{o.label}</span>
              {o.extra && <span className="sel-opt-extra">{o.extra}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
