import { useEffect, useState } from 'react'
import { App as AntdApp, Form, Input, InputNumber, Modal, Select as AntdSelect } from 'antd'
import dayjs from 'dayjs'
import { createMajorOccupationLink, getAdminOccupations, getLinkOptions } from '../../api/admin'
import { emitAdminStatsChanged } from '../../api/stats'
import type {
  AdminOccupationQuery,
  AdminOccupationRow,
  LinkOption,
  MajorOccupationFormBody
} from '../../api/types'
import { useListQuery } from '../../hooks/useListQuery'
import { BARRIER_META, SOURCE_OPTIONS, TABLE_PAGE_SIZE } from '../../utils/constant'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import Table from '../../components/Table'
import './index.less'

/**
 * 管理端 · 未关联职业
 *
 * 只列 majorCount = 0 的职业（复用职业管理的 linked=no，口径和那边的
 * 「未关联 N 个」完全一致）。主要动作是「补关联专业」：
 * 就地选一个专业建立关联，成功后这条职业自然从列表里消失。
 */


export default function Orphans() {
  const { message } = AntdApp.useApp()

  const list = useListQuery<
    AdminOccupationQuery,
    AdminOccupationRow
  >({
    // 恒定只看未关联：linked=no 与职业管理页顶部的统计口径一致
    fetcher: (q) => getAdminOccupations({ ...q, linked: 'no' }),
    initialQuery: { page: 1, size: TABLE_PAGE_SIZE, linked: 'no' }
  })
  const { rows, isLoading, reload } = list

  const [majors, setMajors] = useState<LinkOption[]>([])
  /** 当前正在补关联的职业，非空即打开弹窗 */
  const [targetOccupation, setTargetOccupation] = useState<AdminOccupationRow | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [form] = Form.useForm<MajorOccupationFormBody>()

  // 专业候选只拉一次，弹窗里本地搜索
  useEffect(() => {
    getLinkOptions()
      .then((o) => setMajors(o.majors))
      .catch(() => {})
  }, [])

  const openLink = (row: AdminOccupationRow) => {
    setTargetOccupation(row)
    form.resetFields()
    form.setFieldsValue({ relevance: 80, sourceType: 'OFFICIAL' })
  }

  const submit = async () => {
    if (!targetOccupation) return
    setIsSaving(true)
    try {
      const values = await form.validateFields()
      await createMajorOccupationLink({ ...values, occupationId: targetOccupation.id })
      message.success(`已为「${targetOccupation.name}」补上专业关联`)
      setTargetOccupation(null)
      emitAdminStatsChanged()
      reload()
    } catch {
      // 同一对专业重复关联会返回 409，提示由 request 统一弹
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div>
      <PageHeader title="未关联职业" sub="这些职业已入库，但没有任何专业与之关联，用户从专业入口无法到达" />

      {/* ---------- 处理建议 ---------- */}
      <div className="note op-note">
        <span className="dotw" />
        <div>
          <b>处理建议</b>：为职业补充至少一个「专业—职业」关联；若职业本身技能要求不稳定，
          也可考虑移出正式库，避免首页出现信息空壳。
        </div>
      </div>

      {/* ---------- 列表 ---------- */}
      <Table<AdminOccupationRow>
        rows={rows}
        rowKey={(o) => o.id}
        isLoading={isLoading}
        skeletonRows={TABLE_PAGE_SIZE}
        empty="暂无未关联职业"
        columns={[
          {
            key: 'name',
            title: '职业名称',
            flex: 300,
            className: 'cell-nowrap op-name',
            render: (o) => o.name
          },
          { key: 'cat', title: '大类', flex: 130, className: 'cell-nowrap', render: (o) => o.category },
          {
            key: 'barrier',
            title: '进入门槛',
            flex: 120,
            render: (o) => (
              <span className={`tag ${BARRIER_META[o.barrier].cls}`}>
                {BARRIER_META[o.barrier].adminText}
              </span>
            )
          },
          {
            key: 'skills',
            title: '所需技能',
            flex: 120,
            render: (o) =>
              o.skillCount > 0 ? `${o.skillCount} 项` : <span className="op-muted">无技能</span>
          },
          {
            key: 'created',
            title: '入库时间',
            flex: 150,
            className: 'cell-nowrap op-time',
            render: (o) => {
              // 入库时间说成人话：30 天内用「N 天前」，更早直接给日期
              if (!o.createdAt) return '—'
              const d = dayjs(o.createdAt)
              const days = dayjs().startOf('day').diff(d.startOf('day'), 'day')
              if (days <= 0) return '今天'
              if (days === 1) return '昨天'
              if (days < 30) return `${days} 天前`
              return d.format('YYYY-MM-DD')
            }
          },
          {
            key: 'act',
            title: '操作',
            flex: 180,
            render: (o) => (
              <span className="act" onClick={() => openLink(o)}>
                补关联专业
              </span>
            )
          }
        ]}
      />

      <Pager {...list.pagerProps} />

      {/* ---------- 底部说明 ---------- */}
      <div className="grid3 op-guide">
        <div className="card">
          <div className="card-t">为什么会孤立</div>
          <ul>
            <li>用户提交职业时未同时提交专业关联</li>
            <li>批量导入职业后未补关联</li>
            <li>原有专业关联被删除</li>
          </ul>
        </div>
        <div className="card">
          <div className="card-t">处理优先级</div>
          <ul>
            <li>门槛高的先补，学生最需要</li>
            <li>技能信息完整的先补</li>
            <li>长期无关联的考虑移出正式库</li>
          </ul>
        </div>
        <div className="card">
          <div className="card-t">补关联后</div>
          <ul>
            <li>该职业立即从对应专业页可见</li>
            <li>出现在职业库与技能反查中</li>
            <li>计入数据总览的职业数</li>
          </ul>
        </div>
      </div>

      {/* ---------- 补关联弹窗 ---------- */}
      <Modal
        open={!!targetOccupation}
        onCancel={() => setTargetOccupation(null)}
        title="补关联专业"
        width={520}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isSaving}
        onOk={submit}
        className="op-modal"
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item label="职业">
            <Input value={targetOccupation?.name ?? ''} disabled />
          </Form.Item>

          <Form.Item
            name="majorId"
            label="关联专业"
            rules={[{ required: true, message: '请选择专业' }]}
          >
            <AntdSelect
              showSearch
              optionFilterProp="label"
              placeholder="输入名称搜索"
              options={majors.map((m) => ({ value: m.id, label: m.name }))}
            />
          </Form.Item>

          <div className="op-row">
            <Form.Item
              name="relevance"
              label="相关度"
              rules={[{ required: true, message: '请填写相关度' }]}
            >
              <InputNumber
                min={0}
                max={100}
                precision={0}
                style={{ width: '100%' }}
                placeholder="0-100"
              />
            </Form.Item>
            <Form.Item name="sourceType" label="数据来源">
              <AntdSelect options={SOURCE_OPTIONS} />
            </Form.Item>
          </div>

          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} maxLength={255} showCount placeholder="补充依据，如「课程覆盖」" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
