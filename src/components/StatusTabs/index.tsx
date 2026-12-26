import type { SubmissionStatus } from '../../api/types'

export interface StatusTabItem {
  key: SubmissionStatus | 'ALL'
  label: string
}

interface StatusTabsProps {
  tabs: StatusTabItem[]
  active: SubmissionStatus | 'ALL'
  counts: Record<SubmissionStatus, number>
  onChange: (key: SubmissionStatus | 'ALL') => void
}

/** 提交状态筛选条：标签 + 对应状态条数（「全部」为三档之和） */
export default function StatusTabs({ tabs, active, counts, onChange }: StatusTabsProps) {
  const totalAll = counts.PENDING + counts.APPROVED + counts.REJECTED
  const countOf = (key: SubmissionStatus | 'ALL') => (key === 'ALL' ? totalAll : counts[key])

  return (
    <div className="tabbar">
      {tabs.map((t) => (
        <button
          key={t.key}
          className={`tab${active === t.key ? ' on' : ''}`}
          onClick={() => onChange(t.key)}
        >
          {t.label}
          <b>{countOf(t.key)}</b>
        </button>
      ))}
    </div>
  )
}
