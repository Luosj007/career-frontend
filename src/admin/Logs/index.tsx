import { App as AntdApp } from 'antd'
import dayjs from 'dayjs'
import { getAuditLogs } from '../../api/admin'
import type { AuditLogQuery, AuditLogRow } from '../../api/types'
import Pager from '../../components/Pager'
import Select from '../../components/Select'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import { useListQuery } from '../../hooks/useListQuery'
import Table from '../../components/Table'
import { ACTION_META, ACTION_OPTIONS, DAYS_OPTIONS, TABLE_PAGE_SIZE } from '../../utils/constant'
import { exportCsv } from '../../utils/csv'
import './index.less'

/**
 * 管理端 · 审核日志
 *
 * 只读页面：每次通过 / 驳回都会在 audit_log 留一条，这里按时间倒序展示。
 * 筛选条件（关键字 / 动作 / 最近天数）任意组合，都交给后端查，前端不做二次过滤。
 */
export default function Logs() {
  const { message } = AntdApp.useApp()

  const list = useListQuery<AuditLogQuery, AuditLogRow>({
    fetcher: getAuditLogs,
    initialQuery: { page: 1, size: TABLE_PAGE_SIZE }
  })
  const { query, rows, isLoading, keywordInput, setKeywordInput, patch } = list

  const handleExport = () =>
    exportCsv<AuditLogQuery, AuditLogRow>({
      fetcher: getAuditLogs,
      query,
      fileName: '审核日志',
      header: ['提交单号', '动作', '操作人', '时间', '审核理由'],
      mapRow: (r) => [
        r.submissionId,
        ACTION_META[r.action]?.text ?? r.action,
        r.operatorName ?? '—',
        dayjs(r.createdAt).format('YYYY-MM-DD HH:mm'),
        r.comment ?? ''
      ],
      onDone: (n) => message.success(`已导出 ${n} 条`)
    })

  return (
    <div>
      <PageHeader title="审核日志" sub="记录每一次通过或驳回，含操作人、时间与理由">
        <button className="btn ghost" onClick={handleExport}>
          导出日志库
        </button>
      </PageHeader>

      <div className="filters">
        <KeywordSearch
          placeholder="按提交单号、操作人或理由搜索"
          value={keywordInput}
          onChange={setKeywordInput}
        />

        <Select
          value={query.action ?? ''}
          options={ACTION_OPTIONS}
          onChange={(v) => patch({ action: v || undefined })}
          width={108}
        />

        <Select
          value={query.days ? String(query.days) : ''}
          options={DAYS_OPTIONS}
          onChange={(v) => patch({ days: v ? Number(v) : undefined })}
          width={108}
        />
      </div>

      <Table<AuditLogRow>
        rows={rows}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        skeletonRows={TABLE_PAGE_SIZE}
        empty="没有符合条件的日志"
        columns={[
          {
            key: 'sid',
            title: '提交单号',
            width: 110,
            className: 'lg-id',
            render: (r) => `#${r.submissionId}`
          },
          {
            key: 'act',
            title: '动作',
            width: 110,
            render: (r) => (
              <span className={`tag ${ACTION_META[r.action]?.cls ?? ''}`}>
                {ACTION_META[r.action]?.text ?? r.action}
              </span>
            )
          },
          {
            key: 'who',
            title: '操作人',
            width: 120,
            className: 'cell-nowrap',
            render: (r) => r.operatorName ?? '—'
          },
          {
            key: 'time',
            title: '时间',
            width: 150,
            className: 'lg-time',
            render: (r) => dayjs(r.createdAt).format('MM-DD HH:mm')
          },
          {
            key: 'cmt',
            title: '审核理由',
            flex: 1,
            className: 'cell-nowrap',
            render: (r) => <span title={r.comment ?? ''}>{r.comment || '—'}</span>
          }
        ]}
      />

      <Pager {...list.pagerProps} />
    </div>
  )
}
