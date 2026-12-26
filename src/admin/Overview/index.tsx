import { useEffect, useState } from 'react'
import { App as AntdApp, Empty, Spin } from 'antd'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { getAdminStats } from '../../api/stats'
import type { AdminStats, SubmissionRow } from '../../api/types'
import Table from '../../components/Table'
import PageHeader from '../../components/PageHeader'
import { useNameMaps } from '../../hooks/useNameMaps'
import { SUBMISSION_STATUS_META, SUBMIT_TYPE_TEXT } from '../../utils/constant'
import { submissionSummary } from '../../utils/submission'
import { downloadText, toCsv } from '../../utils/csv'
import './index.less'

/**
 * 管理端 · 数据总览
 *
 * 一屏回答三个问题：库有多大、最近提交多不多、有没有积压要处理。
 * 所有指标由 GET /api/admin/stats 一次返回，7 日趋势在服务端补好零。
 */
export default function Overview() {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()

  const [stats, setStats] = useState<AdminStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const { maps } = useNameMaps()

  useEffect(() => {
    let isAlive = true
    getAdminStats()
      .then((d) => {
        if (isAlive) setStats(d)
      })
      .catch(() => {})
      .finally(() => {
        if (isAlive) setIsLoading(false)
      })
    return () => {
      isAlive = false
    }
  }, [])

  /** 把关键指标导成 CSV，交给 Excel 出图或贴进文档 */
  const exportCsv = () => {
    if (!stats) return
    const rows: (string | number)[][] = [
      ['指标', '数值'],
      ['专业', stats.majorCount],
      ['专业门类', stats.majorCategoryCount],
      ['职业', stats.occupationCount],
      ['职业大类', stats.occupationCategoryCount],
      ['技能', stats.skillCount],
      ['技能分类', stats.skillCategoryCount],
      ['待审核', stats.pendingCount],
      ['超 24 小时未处理', stats.pendingOver24h],
      ['未关联职业', stats.orphanOccupationCount],
      ['无技能职业', stats.noSkillOccupationCount],
      ['近 7 日提交', stats.weeklyTotal],
      ['近 7 日通过率', stats.weeklyApprovalRate === null ? '—' : `${stats.weeklyApprovalRate}%`]
    ]
    downloadText(`数据总览-${dayjs().format('YYYYMMDD')}.csv`, toCsv(rows))
    message.success('统计已导出')
  }

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="card ov-isLoading">
        <Empty description="统计数据加载失败" />
      </div>
    )
  }

  const peak = Math.max(...stats.weeklyTrend.map((p) => p.total), 0)

  return (
    <div>
      <PageHeader title="数据总览" sub="数据规模、提交趋势与待办事项">
        <button className="btn ghost" onClick={exportCsv}>
          导出统计
        </button>
      </PageHeader>

      {/* ---------- 四张规模卡 ---------- */}
      <div className="grid4">
        <Stat label="专业" value={stats.majorCount} sub={`${stats.majorCategoryCount} 个门类`} />
        <Stat
          label="职业"
          value={stats.occupationCount}
          sub={`${stats.occupationCategoryCount} 个大类`}
        />
        <Stat
          label="技能"
          value={stats.skillCount}
          sub={`${stats.skillCategoryCount} 个分类`}
        />
        <Stat
          label="待审核"
          value={stats.pendingCount}
          tone={stats.pendingCount > 0 ? 'danger' : undefined}
          sub={stats.pendingOver24h > 0 ? `其中 ${stats.pendingOver24h} 条已超 24 小时` : '暂无积压'}
        />
      </div>

      {/* ---------- 趋势 + 待办 ---------- */}
      <div className="ov-mid">
        <div className="card ov-chart">
          <div className="card-t">
            近 7 日提交量<span className="n">共 {stats.weeklyTotal} 条</span>
          </div>

          {stats.weeklyTotal === 0 ? (
            <div className="ov-chart-empty">近 7 日暂无提交</div>
          ) : (
            <div className="chart">
              {stats.weeklyTrend.map((p) => {
                // 最高的一天高亮；0 条的日子不画柱，靠横轴标签占位
                const h = peak > 0 && p.total > 0 ? Math.max(6, Math.round((p.total / peak) * 120)) : 0
                const hi = peak > 0 && p.total === peak
                return (
                  <div className="col" key={p.day} title={`${p.day}：${p.total} 条`}>
                    <div className={`b${hi ? ' hi' : ''}`} style={{ height: `${h}px` }} />
                    <div className="x">{p.day}</div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="card ov-todo">
          <div className="card-t">待办</div>

          <div className="kv">
            <span className="k">待审核提交</span>
            <span className={`v${stats.pendingCount > 0 ? ' danger' : ''}`}>
              {stats.pendingCount}
            </span>
          </div>
          <div className="kv">
            <span className="k">未关联职业</span>
            <span className={`v${stats.orphanOccupationCount > 0 ? ' warn' : ''}`}>
              {stats.orphanOccupationCount}
            </span>
          </div>
          <div className="kv">
            <span className="k">无技能职业</span>
            <span className={`v${stats.noSkillOccupationCount > 0 ? ' warn' : ''}`}>
              {stats.noSkillOccupationCount}
            </span>
          </div>
          <div className="kv">
            <span className="k">近 7 日通过率</span>
            <span className="v">
              {stats.weeklyApprovalRate === null ? '—' : `${stats.weeklyApprovalRate}%`}
            </span>
          </div>
        </div>
      </div>

      {/* ---------- 快捷入口 ---------- */}
      <div className="grid3 ov-actions">
        <button className="card hover ov-act" onClick={() => navigate('/admin/orphans')}>
          <div className="t">补关联</div>
          <div className="s">为孤立职业挂上专业，避免入口不可达</div>
        </button>
        <button className="card hover ov-act" onClick={() => navigate('/admin/reviews')}>
          <div className="t">去审核</div>
          <div className="s">处理用户补充申请，共 {stats.pendingCount} 条待办</div>
        </button>
        <button className="card hover ov-act" onClick={() => navigate('/admin/logs')}>
          <div className="t">查日志</div>
          <div className="s">每次通过或驳回都有记录，含理由</div>
        </button>
      </div>

      {/* ---------- 最近提交 ---------- */}
      <Table<SubmissionRow>
        className="ov-recent"
        rows={stats.recent}
        rowKey={(r) => r.id}
        title={
          <>
            最近提交<span className="ov-recent-note">最新 {stats.recent.length} 条</span>
          </>
        }
        empty="还没有提交记录"
        columns={[
          {
            key: 'type',
            title: '提交类型',
            width: 150,
            render: (r) => <span className="tag">{SUBMIT_TYPE_TEXT[r.submitType]}</span>
          },
          {
            key: 'body',
            title: '提交内容',
            flex: 1,
            className: 'cell-nowrap',
            render: (r) => {
              const text = submissionSummary(r, maps)
              return <span title={text}>{text}</span>
            }
          },
          {
            key: 'who',
            title: '提交人',
            width: 120,
            className: 'cell-nowrap',
            render: (r) => r.submitterName ?? '—'
          },
          {
            key: 'time',
            title: '提交时间',
            width: 130,
            className: 'ov-time',
            render: (r) => dayjs(r.createdAt).format('MM-DD HH:mm')
          },
          {
            key: 'status',
            title: '状态',
            width: 100,
            render: (r) => (
              <span className={`tag ${SUBMISSION_STATUS_META[r.status].cls}`}>
                {SUBMISSION_STATUS_META[r.status].text}
              </span>
            )
          }
        ]}
      />
    </div>
  )
}

/** 规模卡：主数字 + 一行说明，颜色只在「待审核」且非零时才用红 */
function Stat({
  label,
  value,
  sub,
  tone
}: {
  label: string
  value: number
  sub: string
  tone?: 'danger'
}) {
  return (
    <div className="stat">
      <div className="k">{label}</div>
      <div className={`v${tone ? ` ${tone}` : ''}`}>{value}</div>
      <div className="s">{sub}</div>
    </div>
  )
}
