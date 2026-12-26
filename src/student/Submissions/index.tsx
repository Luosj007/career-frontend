import { useCallback, useEffect, useState } from 'react'
import { Drawer } from 'antd'
import dayjs from 'dayjs'
import { getMySubmissions, openSubmit, SUBMISSION_CREATED_EVENT } from '../../api/submission'
import type { SubmissionQuery, SubmissionRow, SubmissionStatus } from '../../api/types'
import { useListQuery } from '../../hooks/useListQuery'
import { useNameMaps } from '../../hooks/useNameMaps'
import { useStatusCounts } from '../../hooks/useStatusCounts'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import StatusTabs from '../../components/StatusTabs'
import Table from '../../components/Table'
import {
  MY_SUBMISSION_TABS,
  TABLE_PAGE_SIZE,
  SUBMISSION_STATUS_META,
  SUBMIT_TYPE_TEXT
} from '../../utils/constant'
import { submissionFields, submissionSummary } from '../../utils/submission'
import './index.less'

/**
 * 我的提交
 *
 * 顶部按状态分档，表格里每行一条提交记录；详情用抽屉而不是新页面，关掉就回到原列表位置。
 */
export default function Submissions() {
  const list = useListQuery<SubmissionQuery, SubmissionRow>({
    // 「全部」用 undefined 表示，接口不接受 ALL
    fetcher: (q) => getMySubmissions({ ...q, status: q.status ?? undefined }),
    initialQuery: { page: 1, size: TABLE_PAGE_SIZE }
  })
  const { query, rows: listRows, isLoading, patch, setPage, tick, reload: refresh } = list

  const { maps, isReady: isLookupDone } = useNameMaps()
  const { counts } = useStatusCounts(getMySubmissions, tick)
  const [detail, setDetail] = useState<SubmissionRow | null>(null)

  /** 提交成功后：回到第 1 页并重新拉列表 */
  const reload = useCallback(() => {
    setPage(1)
    refresh()
  }, [setPage, refresh])

  // ---------- 提交成功后刷新 ----------
  useEffect(() => {
    window.addEventListener(SUBMISSION_CREATED_EVENT, reload)
    return () => window.removeEventListener(SUBMISSION_CREATED_EVENT, reload)
  }, [reload])

  // 字典没到之前不渲染行：否则关联类提交会先显示 #id，随后跳成名称
  const rows = isLookupDone ? listRows : []
  /** 当前 tab：'ALL' 表示不限状态 */
  const status: SubmissionStatus | 'ALL' = query.status ?? 'ALL'

  const resubmit = (row: SubmissionRow) =>
    openSubmit({
      submitType: row.submitType,
      payload: row.payload,
      reason: row.reason
    })

  return (
    <div>
      <PageHeader title="我的提交" />

      <StatusTabs
        tabs={MY_SUBMISSION_TABS}
        active={status}
        counts={counts}
        onChange={(key) => patch({ status: key === 'ALL' ? undefined : key })}
      />

      <Table<SubmissionRow>
        rows={rows}
        rowKey={(r) => r.id}
        isLoading={isLoading || !isLookupDone}
        skeletonRows={TABLE_PAGE_SIZE}
        empty={status === 'ALL' ? '还没有提交记录' : `没有${SUBMISSION_STATUS_META[status].text}的记录`}
        columns={[
          {
            key: 'type',
            title: '提交类型',
            width: 128,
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
            key: 'time',
            title: '提交时间',
            width: 118,
            className: 'sub-time',
            render: (r) => dayjs(r.createdAt).format('MM-DD HH:mm')
          },
          {
            key: 'status',
            title: '状态',
            width: 88,
            render: (r) => (
              <span className={`tag ${SUBMISSION_STATUS_META[r.status].cls}`}>
                {SUBMISSION_STATUS_META[r.status].text}
              </span>
            )
          },
          {
            key: 'act',
            title: '操作',
            width: 158,
            render: (r) => (
              <>
                <span className="act" onClick={() => setDetail(r)}>
                  查看详情
                </span>
                {r.status === 'REJECTED' && (
                  <span className="act" onClick={() => resubmit(r)}>
                    重新提交
                  </span>
                )}
              </>
            )
          }
        ]}
      />

      {isLookupDone && <Pager {...list.pagerProps} />}

      {/* ---------- 详情抽屉 ---------- */}
      <Drawer
        open={!!detail}
        onClose={() => setDetail(null)}
        width={480}
        title="提交详情"
        footer={
          detail && (
            <div className="sub-drawer-foot">
              <button className="btn ghost" onClick={() => setDetail(null)}>
                关闭
              </button>
              {detail.status === 'REJECTED' && (
                <button
                  className="btn"
                  onClick={() => {
                    resubmit(detail)
                    setDetail(null)
                  }}
                >
                  修改后重新提交
                </button>
              )}
            </div>
          )
        }
      >
        {detail && (
          <div className="sub-detail">
            <div className="sub-detail-hd">
              <span className={`tag ${SUBMISSION_STATUS_META[detail.status].cls}`}>
                {SUBMISSION_STATUS_META[detail.status].text}
              </span>
              <span className="tag">{SUBMIT_TYPE_TEXT[detail.submitType]}</span>
              <span className="sub-detail-time">
                {dayjs(detail.createdAt).format('YYYY-MM-DD HH:mm')}
              </span>
            </div>

            <div className="sub-detail-sec">提交内容</div>
            <div className="sub-kv">
              {submissionFields(detail.payload, detail.submitType, maps).map(([k, v]) => (
                <div className="sub-kv-row" key={k}>
                  <span>{k}</span>
                  <b>{v}</b>
                </div>
              ))}
            </div>

            <div className="sub-detail-sec">提交依据</div>
            <p className="sub-detail-text">{detail.reason}</p>

            {detail.status !== 'PENDING' && (
              <>
                <div className="sub-detail-sec">
                  审核结果
                  {detail.reviewedAt && <i>{dayjs(detail.reviewedAt).format('MM-DD HH:mm')}</i>}
                </div>
                {detail.status === 'REJECTED' ? (
                  <div className="sub-reject-box">{detail.reviewComment ?? '未填写理由'}</div>
                ) : (
                  <p className="sub-detail-text">已通过，内容已录入正式库。</p>
                )}
              </>
            )}
          </div>
        )}
      </Drawer>
    </div>
  )
}
