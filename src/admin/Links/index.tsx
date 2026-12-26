import { useCallback, useEffect, useMemo, useState } from 'react'
import { App as AntdApp, Form, Input, InputNumber, Modal, Select as AntSelect } from 'antd'
import {
  createMajorOccupationLink,
  createOccupationSkillLink,
  deleteMajorOccupationLink,
  deleteOccupationSkillLink,
  getLinkOptions,
  getLinkStats,
  getMajorOccupationLinks,
  getOccupationSkillLinks,
  updateMajorOccupationLink,
  updateOccupationSkillLink
} from '../../api/admin'
import { emitAdminStatsChanged } from '../../api/stats'
import type {
  LinkOptions,
  LinkStats,
  MajorOccupationFormBody,
  MajorOccupationQuery,
  MajorOccupationRow,
  OccupationSkillFormBody,
  OccupationSkillQuery,
  OccupationSkillRow,
  SourceType
} from '../../api/types'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import Table from '../../components/Table'
import { useListQuery } from '../../hooks/useListQuery'
import {
  REQUIREMENT_META,
  REQUIREMENT_OPTIONS,
  SOURCE_FILTER,
  SOURCE_META,
  SOURCE_OPTIONS,
  COMPACT_PAGE_SIZE
} from '../../utils/constant'
import { confirmDelete } from '../../utils/confirm'
import { withAllOption } from '../../utils/options'
import './index.less'

/**
 * 管理端 · 关联管理
 *
 * 专业—职业：相关度 0-100（与门槛一起决定匹配等级）
 * 职业—技能：要求等级 + 权重 1-5
 *
 * 关联双方一旦建立就不在编辑里改（两张表都有 (a, b) 唯一索引），换对象请删除后重建。
 */

type TabKey = 'major' | 'skill'

/** 来源枚举 → 带配色的标签，找不到对应项时兜底成「官方整理」 */
function sourceTag(type: SourceType) {
  const meta = SOURCE_META[type] ?? SOURCE_META.OFFICIAL
  return <span className={`tag${meta.cls ? ` ${meta.cls}` : ''}`}>{meta.text}</span>
}

/** 删掉当前页最后一条后往回退一页，避免停在空页 */
function stepBackIfLastOne(list: {
  rows: unknown[]
  query: { page?: number }
  setPage: (p: number) => void
}) {
  if (list.rows.length === 1 && (list.query.page ?? 1) > 1) {
    list.setPage((list.query.page ?? 1) - 1)
  }
}

export default function Links() {
  const { message, modal } = AntdApp.useApp()

  const [tab, setTab] = useState<TabKey>('major')
  const [stats, setStats] = useState<LinkStats | null>(null)
  const [options, setOptions] = useState<LinkOptions>({ majors: [], occupations: [], skills: [] })

  // 两个 Tab 各一份列表，只拉当前 Tab，切过去再拉
  const major = useListQuery<MajorOccupationQuery, MajorOccupationRow>({
    fetcher: getMajorOccupationLinks,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE },
    enabled: tab === 'major'
  })
  const skill = useListQuery<OccupationSkillQuery, OccupationSkillRow>({
    fetcher: getOccupationSkillLinks,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE },
    enabled: tab === 'skill'
  })
  const isMajor = tab === 'major'
  const isLoading = isMajor ? major.isLoading : skill.isLoading

  const [statsTick, setStatsTick] = useState(0)
  const [modalKind, setModalKind] = useState<TabKey | null>(null)
  const [editingMajor, setEditingMajor] = useState<MajorOccupationRow | null>(null)
  const [editingSkill, setEditingSkill] = useState<OccupationSkillRow | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [majorForm] = Form.useForm<MajorOccupationFormBody>()
  const [skillForm] = Form.useForm<OccupationSkillFormBody>()

  const majorReload = major.reload
  const skillReload = skill.reload
  const refreshAll = useCallback(() => {
    majorReload()
    skillReload()
    setStatsTick((t) => t + 1)
  }, [majorReload, skillReload])

  useEffect(() => {
    getLinkStats().then(setStats).catch(() => {})
  }, [statsTick])

  useEffect(() => {
    getLinkOptions().then(setOptions).catch(() => {})
  }, [])

  // ---------- 筛选下拉候选 ----------
  const idOptions = (items: LinkOptions['majors']) =>
    items.map((o) => ({ value: String(o.id), label: o.name, extra: o.extra ?? undefined }))

  const majorOptions = useMemo<SelectOption[]>(
    () => withAllOption('全部专业', idOptions(options.majors)),
    [options.majors]
  )
  const occupationOptions = useMemo<SelectOption[]>(
    () => withAllOption('全部职业', idOptions(options.occupations)),
    [options.occupations]
  )
  const skillOptions = useMemo<SelectOption[]>(
    () => withAllOption('全部技能', idOptions(options.skills)),
    [options.skills]
  )

  // ---------- 弹窗候选：id 作为值 ----------
  const formMajorOptions = useMemo(
    () => options.majors.map((o) => ({ value: o.id, label: o.name })),
    [options.majors]
  )
  const formOccupationOptions = useMemo(
    () => options.occupations.map((o) => ({ value: o.id, label: o.name })),
    [options.occupations]
  )
  const formSkillOptions = useMemo(
    () => options.skills.map((o) => ({ value: o.id, label: `${o.name}（${o.extra ?? '未分类'}）` })),
    [options.skills]
  )

  // ---------- 弹窗开关 ----------
  const openCreate = () => {
    if (isMajor) {
      setEditingMajor(null)
      majorForm.resetFields()
      majorForm.setFieldsValue({ relevance: 80, sourceType: 'OFFICIAL' })
    } else {
      setEditingSkill(null)
      skillForm.resetFields()
      skillForm.setFieldsValue({ requirement: 'REQUIRED', weight: 3, sourceType: 'OFFICIAL' })
    }
    setModalKind(tab)
  }

  const openEditMajor = (row: MajorOccupationRow) => {
    setEditingMajor(row)
    majorForm.setFieldsValue({
      majorId: row.majorId,
      occupationId: row.occupationId,
      relevance: row.relevance,
      remark: row.remark ?? undefined,
      sourceType: row.sourceType
    })
    setModalKind('major')
  }

  const openEditSkill = (row: OccupationSkillRow) => {
    setEditingSkill(row)
    skillForm.setFieldsValue({
      occupationId: row.occupationId,
      skillId: row.skillId,
      requirement: row.requirement,
      weight: row.weight,
      remark: row.remark ?? undefined,
      sourceType: row.sourceType
    })
    setModalKind('skill')
  }

  // ---------- 保存：两套表单走同一套成功/失败处理 ----------
  const submit = async () => {
    setIsSaving(true)
    try {
      if (modalKind === 'major') {
        const values = await majorForm.validateFields()
        if (editingMajor) {
          await updateMajorOccupationLink(editingMajor.id, values)
          message.success('已保存')
        } else {
          await createMajorOccupationLink(values)
          message.success('已新增')
          major.setPage(1)
          emitAdminStatsChanged()
        }
      } else {
        const values = await skillForm.validateFields()
        if (editingSkill) {
          await updateOccupationSkillLink(editingSkill.id, values)
          message.success('已保存')
        } else {
          await createOccupationSkillLink(values)
          message.success('已新增')
          skill.setPage(1)
        }
      }
      setModalKind(null)
      refreshAll()
    } catch {
      // 校验失败停在弹窗；409（重复关联）由 request 统一提示
    } finally {
      setIsSaving(false)
    }
  }

  const removeMajor = (row: MajorOccupationRow) =>
    confirmDelete(modal, {
      title: '删除这条关联？',
      content: `「${row.majorName}」→「${row.occupationName}」，删除后该职业不再出现在这个专业的对口列表里。`,
      onOk: async () => {
        await deleteMajorOccupationLink(row.id)
        message.success('已删除')
        emitAdminStatsChanged()
        stepBackIfLastOne(major)
        refreshAll()
      }
    })

  const removeSkill = (row: OccupationSkillRow) =>
    confirmDelete(modal, {
      title: '删除这条关联？',
      content: `「${row.occupationName}」不再要求「${row.skillName}」。`,
      onOk: async () => {
        await deleteOccupationSkillLink(row.id)
        message.success('已删除')
        stepBackIfLastOne(skill)
        refreshAll()
      }
    })

  // ---------- 当前 Tab 的筛选下拉配置 ----------
  const idStr = (id?: number) => (id ? String(id) : '')
  const filterItems: { value: string; options: SelectOption[]; width: number; onChange: (v: string) => void }[] =
    isMajor
      ? [
          {
            value: idStr(major.query.majorId),
            options: majorOptions,
            width: 190,
            onChange: (v) => major.patch({ majorId: v ? Number(v) : undefined })
          },
          {
            value: idStr(major.query.occupationId),
            options: occupationOptions,
            width: 190,
            onChange: (v) => major.patch({ occupationId: v ? Number(v) : undefined })
          },
          {
            value: major.query.sourceType ?? '',
            options: SOURCE_FILTER,
            width: 120,
            onChange: (v) => major.patch({ sourceType: v ? (v as SourceType) : undefined })
          }
        ]
      : [
          {
            value: idStr(skill.query.occupationId),
            options: occupationOptions,
            width: 190,
            onChange: (v) => skill.patch({ occupationId: v ? Number(v) : undefined })
          },
          {
            value: idStr(skill.query.skillId),
            options: skillOptions,
            width: 190,
            onChange: (v) => skill.patch({ skillId: v ? Number(v) : undefined })
          },
          {
            value: skill.query.sourceType ?? '',
            options: SOURCE_FILTER,
            width: 120,
            onChange: (v) => skill.patch({ sourceType: v ? (v as SourceType) : undefined })
          }
        ]

  const activePager = isMajor ? major.pagerProps : skill.pagerProps

  return (
    <div>
      <PageHeader title="关联管理" sub="相关度决定首页推荐排序，等级由「相关度 × 门槛」判定">
        <button className="btn" onClick={openCreate}>
          + 新增关联
        </button>
      </PageHeader>

      <div className="ln-tabs">
        <button className={tab === 'major' ? 'on' : ''} onClick={() => setTab('major')}>
          专业—职业
          <b>{stats ? stats.majorOccupation : '—'}</b>
        </button>
        <button className={tab === 'skill' ? 'on' : ''} onClick={() => setTab('skill')}>
          职业—技能
          <b>{stats ? stats.occupationSkill : '—'}</b>
        </button>
      </div>

      <div className="filters">
        {filterItems.map((f, i) => (
          <Select key={i} value={f.value} options={f.options} width={f.width} onChange={f.onChange} />
        ))}
      </div>

      {isMajor ? (
        <Table<MajorOccupationRow>
          rows={major.rows}
          rowKey={(r) => r.id}
          isLoading={isLoading}
          skeletonRows={COMPACT_PAGE_SIZE}
          empty="没有符合条件的关联"
          columns={[
            {
              key: 'major',
              title: '专业',
              flex: 300,
              className: 'cell-nowrap ln-name',
              render: (r) => r.majorName
            },
            {
              key: 'occ',
              title: '职业',
              flex: 330,
              className: 'cell-nowrap',
              render: (r) => r.occupationName
            },
            {
              key: 'rel',
              title: '相关度',
              flex: 130,
              render: (r) => (
                <b className="ln-num" title={r.remark ?? undefined}>
                  {r.relevance}
                </b>
              )
            },
            { key: 'src', title: '数据来源', flex: 160, render: (r) => sourceTag(r.sourceType) },
            {
              key: 'act',
              title: '操作',
              flex: 190,
              render: (r) => (
                <>
                  <span className="act" onClick={() => openEditMajor(r)}>
                    编辑
                  </span>
                  <span className="act del" onClick={() => removeMajor(r)}>
                    删除
                  </span>
                </>
              )
            }
          ]}
        />
      ) : (
        <Table<OccupationSkillRow>
          rows={skill.rows}
          rowKey={(r) => r.id}
          isLoading={isLoading}
          skeletonRows={COMPACT_PAGE_SIZE}
          empty="没有符合条件的关联"
          columns={[
            {
              key: 'occ',
              title: '职业',
              flex: 300,
              className: 'cell-nowrap ln-name',
              render: (r) => r.occupationName
            },
            {
              key: 'skill',
              title: '技能',
              flex: 300,
              className: 'cell-nowrap',
              render: (r) => r.skillName
            },
            {
              key: 'req',
              title: '要求',
              flex: 110,
              render: (r) => {
                const meta = REQUIREMENT_META[r.requirement] ?? REQUIREMENT_META.REQUIRED
                return <span className={`tag ${meta.cls}`}>{meta.text}</span>
              }
            },
            {
              key: 'wt',
              title: '权重',
              flex: 100,
              render: (r) => (
                <b className="ln-num" title={r.remark ?? undefined}>
                  {r.weight}
                </b>
              )
            },
            { key: 'src', title: '数据来源', flex: 140, render: (r) => sourceTag(r.sourceType) },
            {
              key: 'act',
              title: '操作',
              flex: 170,
              render: (r) => (
                <>
                  <span className="act" onClick={() => openEditSkill(r)}>
                    编辑
                  </span>
                  <span className="act del" onClick={() => removeSkill(r)}>
                    删除
                  </span>
                </>
              )
            }
          ]}
        />
      )}

      <Pager {...activePager} />

      {/* ---------- 新增 / 编辑：共用一个弹窗壳，按类型换表单 ---------- */}
      <Modal
        open={modalKind !== null}
        onCancel={() => setModalKind(null)}
        title={
          modalKind === 'major'
            ? editingMajor
              ? '编辑关联 · 专业—职业'
              : '新增专业—职业关联'
            : editingSkill
              ? '编辑关联 · 职业—技能'
              : '新增职业—技能关联'
        }
        width={560}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isSaving}
        onOk={submit}
        className="ln-modal"
      >
        {modalKind === 'major' ? (
          <Form form={majorForm} layout="vertical" requiredMark={false}>
            <div className="ln-row">
              <Form.Item
                name="majorId"
                label="专业"
                rules={[{ required: true, message: '请选择专业' }]}
              >
                <AntSelect
                  showSearch
                  optionFilterProp="label"
                  disabled={!!editingMajor}
                  options={formMajorOptions}
                  placeholder="输入名称搜索"
                />
              </Form.Item>
              <Form.Item
                name="occupationId"
                label="职业"
                rules={[{ required: true, message: '请选择职业' }]}
              >
                <AntSelect
                  showSearch
                  optionFilterProp="label"
                  disabled={!!editingMajor}
                  options={formOccupationOptions}
                  placeholder="输入名称搜索"
                />
              </Form.Item>
            </div>

            <div className="ln-row">
              <Form.Item
                name="relevance"
                label="相关度"
                rules={[{ required: true, message: '请填写相关度' }]}
              >
                <InputNumber min={0} max={100} precision={0} style={{ width: '100%' }} placeholder="0-100" />
              </Form.Item>
              <Form.Item name="sourceType" label="数据来源">
                <AntSelect options={SOURCE_OPTIONS} />
              </Form.Item>
            </div>

            <Form.Item name="remark" label="备注">
              <Input.TextArea rows={3} maxLength={255} showCount placeholder="这条关联的依据，如「课程覆盖」" />
            </Form.Item>

            {editingMajor && <div className="ln-hint">关联双方不可修改，如需更换请删除后重建。</div>}
          </Form>
        ) : (
          <Form form={skillForm} layout="vertical" requiredMark={false}>
            <div className="ln-row">
              <Form.Item
                name="occupationId"
                label="职业"
                rules={[{ required: true, message: '请选择职业' }]}
              >
                <AntSelect
                  showSearch
                  optionFilterProp="label"
                  disabled={!!editingSkill}
                  options={formOccupationOptions}
                  placeholder="输入名称搜索"
                />
              </Form.Item>
              <Form.Item
                name="skillId"
                label="技能"
                rules={[{ required: true, message: '请选择技能' }]}
              >
                <AntSelect
                  showSearch
                  optionFilterProp="label"
                  disabled={!!editingSkill}
                  options={formSkillOptions}
                  placeholder="输入名称搜索"
                />
              </Form.Item>
            </div>

            <div className="ln-row">
              <Form.Item
                name="requirement"
                label="要求等级"
                rules={[{ required: true, message: '请选择要求等级' }]}
              >
                <AntSelect options={REQUIREMENT_OPTIONS} />
              </Form.Item>
              <Form.Item
                name="weight"
                label="权重"
                rules={[{ required: true, message: '请填写权重' }]}
              >
                <InputNumber min={1} max={5} precision={0} style={{ width: '100%' }} placeholder="1-5" />
              </Form.Item>
              <Form.Item name="sourceType" label="数据来源">
                <AntSelect options={SOURCE_OPTIONS} />
              </Form.Item>
            </div>

            <Form.Item name="remark" label="备注">
              <Input.TextArea rows={3} maxLength={255} showCount placeholder="补充说明，如「核心语言」" />
            </Form.Item>

            {editingSkill && <div className="ln-hint">关联双方不可修改，如需更换请删除后重建。</div>}
          </Form>
        )}
      </Modal>
    </div>
  )
}
