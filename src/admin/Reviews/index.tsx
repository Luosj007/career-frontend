import { useCallback, useState } from 'react'
import { App as AntdApp } from 'antd'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { approveSubmission, getAdminSubmissions } from '../../api/admin'
import { emitAdminStatsChanged } from '../../api/stats'
import type { SubmissionQuery, SubmissionRow, SubmissionStatus } from '../../api/types'
import Pager from '../../components/Pager'
import Table from '../../components/Table'
import PageHeader from '../../components/PageHeader'
import StatusTabs from '../../components/StatusTabs'
import { useListQuery } from '../../hooks/useListQuery'
import { useNameMaps } from '../../hooks/useNameMaps'
import { useStatusCounts } from '../../hooks/useStatusCounts'
import {
  REVIEW_STATUS_TABS,
  TABLE_PAGE_SIZE,
  SUBMISSION_STATUS_META,
  SUBMIT_TYPE_TEXT
} from '../../utils/constant'
import { submissionSummary } from '../../utils/submission'
import './index.less'

/**
 * 管理端 · 审核队列
 *
 * 默认只看待审核。点「审核」进详情页做通过 / 驳回；
 * 也可以全选当前页批量通过（逐条调用通过接口，失败会单独统计）。
 */
export default function Reviews() {
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()

  const list = useListQuery<SubmissionQuery, SubmissionRow>({
    // 空串 / undefined 都表示「全部状态」，接口不接受 ALL
    fetcher: (q) => getAdminSubmissions({ ...q, status: q.status ?? undefined }),
    initialQuery: { page: 1, size: TABLE_PAGE_SIZE, status: 'PENDING' }
  })
  const { query, rows, isLoading, patch, setPage, tick, reload: refresh } = list

  const { maps } = useNameMaps()
  const { counts } = useStatusCounts(getAdminSubmissions, tick)
  const [selected, setSelected] = useState<number[]>([])
  const [isBusy, setIsBusy] = useState(false)

  /** 审核完成后：回到第 1 页、清空勾选、刷新列表与计数 */
  const reload = useCallback(() => {
    setPage(1)
    setSelected([])
    refresh()
  }, [setPage, refresh])

  const isAllSelected = rows.length > 0 && selected.length === rows.length
  /** 当前 tab：'ALL' 表示不限状态 */
  const status: SubmissionStatus | 'ALL' = query.status ?? 'ALL'
  const isOnlyPending = status === 'PENDING'

  const toggleAll = () => {
    setSelected(isAllSelected ? [] : rows.map((r) => r.id))
  }

  /** 批量通过：逐条调用，失败的单独计数，不因为一条失败就中断 */
  const bulkApprove = async () => {
    if (!selected.length || isBusy) return
    setIsBusy(true)
    const results = await Promise.allSettled(selected.map((id) => approveSubmission(id)))
    const ok = results.filter((r) => r.status === 'fulfilled').length
    const fail = results.length - ok
    setIsBusy(false)
    setSelected([])

    if (fail === 0) {
      message.success(`已通过 ${ok} 条`)
    } else {
      message.warning(`通过 ${ok} 条，${fail} 条失败（可能已被其他管理员处理）`)
    }
    reload()
    emitAdminStatsChanged()
  }

  return (
    <div>
      <PageHeader title="审核队列" sub="用户提交先进入待审核队列，通过后写入正式表">
        {isOnlyPending && (
          <>
            <button className="btn ghost" onClick={toggleAll} disabled={!rows.length}>
              {isAllSelected ? '取消全选' : '全选'}
            </button>
            <button
              className="btn"
              onClick={bulkApprove}
              disabled={!selected.length || isBusy}
            >
              {isBusy ? '处理中…' : `批量通过${selected.length ? `（${selected.length}）` : ''}`}
            </button>
          </>
        )}
      </PageHeader>

      <StatusTabs
        tabs={REVIEW_STATUS_TABS}
        active={status}
        counts={counts}
        onChange={(key) => {
          patch({ status: key === 'ALL' ? undefined : key })
          setSelected([])
        }}
      />

      <Table<SubmissionRow>
        rows={rows}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        skeletonRows={TABLE_PAGE_SIZE}
        empty={status === 'ALL' ? '还没有提交记录' : `没有${SUBMISSION_STATUS_META[status].text}的提交`}
        rowClassName={(r) => (isOnlyPending && selected.includes(r.id) ? 'rev-on' : undefined)}
        columns={[
          {
            key: 'id',
            title: '编号',
            width: 90,
            className: 'rev-id',
            render: (r) => r.id
          },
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
            className: 'rev-time',
            render: (r) => dayjs(r.createdAt).format('MM-DD HH:mm')
          },
          // 「全部」下才需要状态列，其他筛选下状态已知，多一列只是噪音
          ...(status === 'ALL'
            ? [
                {
                  key: 'status',
                  title: '状态',
                  width: 100,
                  render: (r: SubmissionRow) => (
                    <span className={`tag ${SUBMISSION_STATUS_META[r.status].cls}`}>
                      {SUBMISSION_STATUS_META[r.status].text}
                    </span>
                  )
                }
              ]
            : []),
          {
            key: 'act',
            title: '操作',
            width: 90,
            render: (r) => (
              <span className="act" onClick={() => navigate(`/admin/reviews/${r.id}`)}>
                {r.status === 'PENDING' ? '审核' : '查看'}
              </span>
            )
          }
        ]}
      />

      <Pager {...list.pagerProps} />
    </div>
  )
}
