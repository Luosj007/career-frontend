import { useContext, useEffect, useState } from 'react'
import { App as AntdApp, Empty, Spin } from 'antd'
import dayjs from 'dayjs'
import { useNavigate, useParams } from 'react-router-dom'
import { approveSubmission, getAdminSubmission, rejectSubmission } from '../../../api/admin'
import { emitAdminStatsChanged } from '../../../api/stats'
import type { SubmissionRow } from '../../../api/types'
import Table from '../../../components/Table'
import PageHeader from '../../../components/PageHeader'
import { useNameMaps } from '../../../hooks/useNameMaps'
import { TopbarTitleContext } from '../../../layouts/topbarTitle'
import { SUBMIT_TYPE_TEXT } from '../../../utils/constant'
import { nameOf, submissionFields, submissionSummary, type NameMaps } from '../../../utils/submission'
import './index.less'

/**
 * 管理端 · 审核详情
 *
 * 主判断材料是「提交依据」——学生为什么认为这条数据该进库。
 * 通过 = 写正式表 + 改状态 + 记日志，三件事在同一事务里；
 * 驳回必须填理由，它会推到学生的「我的提交」页。
 *
 * 设计稿上是「现有值 / 提交值」双列对比，但当前后端只支持新增，
 * 没有「现有值」可比，所以只展示提交值。
 */

export default function ReviewDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { message } = AntdApp.useApp()
  const setTopbarTitle = useContext(TopbarTitleContext)

  const [row, setRow] = useState<SubmissionRow | null>(null)
  const { maps } = useNameMaps()
  const [isLoading, setIsLoading] = useState(true)
  const [comment, setComment] = useState('')
  const [isBusy, setIsBusy] = useState<'approve' | 'reject' | null>(null)

  useEffect(() => {
    if (!id) return
    let isAlive = true
    setIsLoading(true)
    getAdminSubmission(Number(id))
      .then((d) => {
        if (isAlive) setRow(d)
      })
      .catch(() => {})
      .finally(() => {
        if (isAlive) setIsLoading(false)
      })
    return () => {
      isAlive = false
    }
  }, [id])

  // 顶栏面包屑二级显示提交摘要（如新增的专业/职业名），依赖 maps 以便关联类提交翻成名称
  useEffect(() => {
    if (row) setTopbarTitle(submissionSummary(row, maps))
  }, [row, maps, setTopbarTitle])

  const back = () => navigate('/admin/reviews')

  const approve = async () => {
    if (!row || isBusy) return
    setIsBusy('approve')
    try {
      const r = await approveSubmission(row.id)
      message.success(r.message || '已通过，内容已写入正式库')
      emitAdminStatsChanged()
      back()
    } catch {
      // 错误提示由 request.ts 统一弹出
    } finally {
      setIsBusy(null)
    }
  }

  const reject = async () => {
    if (!row || isBusy) return
    const text = comment.trim()
    if (!text) {
      message.warning('请填写驳回理由，提交人需要知道为什么被驳回')
      return
    }
    setIsBusy('reject')
    try {
      await rejectSubmission(row.id, text)
      message.success('已驳回，理由会显示在提交人的「我的提交」里')
      emitAdminStatsChanged()
      back()
    } catch {
      // 同上
    } finally {
      setIsBusy(null)
    }
  }

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin />
      </div>
    )
  }

  if (!row) {
    return (
      <div className="card rd-isLoading">
        <Empty description="提交单不存在或已被删除" />
      </div>
    )
  }

  const isPending = row.status === 'PENDING'
  const fields = submissionFields(row.payload, row.submitType, maps)

  return (
    <div>
      {/* 标题不带提交编号：自增主键会因测试数据删除而跳号 */}
      <PageHeader
        title="审核详情"
        sub={
          <>
            提交人：{row.submitterName ?? '—'} · {dayjs(row.createdAt).format('YYYY-MM-DD HH:mm')} · 类型：
            {SUBMIT_TYPE_TEXT[row.submitType]}
          </>
        }
      >
        <button className="btn ghost" onClick={back}>
          返回队列
        </button>
      </PageHeader>

      {/* ---------- 提交内容 ---------- */}
      <Table<[string, string]>
        rows={fields}
        rowKey={(f) => f[0]}
        columns={[
          { key: 'k', title: '字段', width: 150, className: 'rd-k', render: (f) => f[0] },
          { key: 'v', title: '提交值', flex: 1, render: (f) => f[1] },
          {
            key: 's',
            title: '状态',
            width: 90,
            render: () => <span className="tag info">新增</span>
          }
        ]}
        empty="这条提交没有可展示的字段"
      />

      {/* ---------- 审核区 ---------- */}
      <div className="rd-grid">
        <div className="card rd-main">
          <div className="card-t">提交依据</div>
          <p className="rd-reason">{row.reason}</p>

          {isPending ? (
            <>
              <label className="rd-lab">
                驳回理由
                <i>（驳回时必填，将推送给提交人）</i>
              </label>
              <textarea
                className="field rd-textarea"
                placeholder="请填写驳回原因"
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              <div className="rd-actions">
                <button className="btn danger" onClick={reject} disabled={!!isBusy}>
                  {isBusy === 'reject' ? '处理中…' : '驳回'}
                </button>
                <button className="btn" onClick={approve} disabled={!!isBusy}>
                  {isBusy === 'approve' ? '处理中…' : '通过并入库'}
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="rd-lab">
                审核结果
                {row.reviewedAt && <i>{dayjs(row.reviewedAt).format('YYYY-MM-DD HH:mm')}</i>}
              </div>
              {row.status === 'REJECTED' ? (
                <div className="rd-reject-box">{row.reviewComment ?? '未填写理由'}</div>
              ) : (
                <p className="rd-reason">
                  已通过，内容已写入正式库。
                  {row.reviewComment ? `审核备注：${row.reviewComment}` : ''}
                </p>
              )}
            </>
          )}
        </div>

        <div className="card rd-side">
          <div className="card-t">通过后的影响</div>
          {impactOf(row, maps).map(([k, v]) => (
            <div className="kv" key={k}>
              <span className="k">{k}</span>
              <span className="v">{v}</span>
            </div>
          ))}

          <div className="note">
            <span className="dotw" />
            <div>
              通过后立即写入正式表，用户端刷新即可见；驳回理由会出现在提交人的「我的提交」页。
              本系统目前只支持新增，所以没有「现有值」可比。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** 通过后会动到哪张表、影响什么，按提交类型给 */
function impactOf(row: SubmissionRow, maps: NameMaps): [string, string][] {
  const p = row.payload
  switch (row.submitType) {
    case 'MAJOR':
      return [
        ['写入表', 'major'],
        ['影响范围', '学生端「切换专业」列表多一项'],
        ['首页推荐', '不受影响']
      ]
    case 'OCCUPATION':
      return [
        ['写入表', 'occupation'],
        ['影响范围', '职业库多一条'],
        ['首页推荐', '需被某个专业关联后才会出现']
      ]
    case 'SKILL':
      return [
        ['写入表', 'skill'],
        ['影响范围', '技能库多一条'],
        ['首页推荐', '不受影响']
      ]
    case 'MAJOR_OCCUPATION':
      return [
        ['写入表', 'major_occupation'],
        ['影响专业', nameOf(maps.major, p.majorId)],
        ['影响职业', nameOf(maps.occ, p.occupationId)],
        ['首页推荐', '该专业的对口职业与四档匹配随之变化']
      ]
    case 'OCCUPATION_SKILL':
      return [
        ['写入表', 'occupation_skill'],
        ['影响职业', nameOf(maps.occ, p.occupationId)],
        ['影响技能', nameOf(maps.skill, p.skillId)],
        ['首页推荐', '职业详情技能清单 +1，技能库计数 +1']
      ]
    default:
      return []
  }
}
