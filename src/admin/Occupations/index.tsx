import { useEffect, useMemo, useState } from 'react'
import { App as AntdApp, AutoComplete, Form, Input, Modal, Select as AntdSelect } from 'antd'
import {
  createOccupation,
  deleteOccupation,
  getAdminOccupationCategories,
  getAdminOccupations,
  updateOccupation
} from '../../api/admin'
import { emitAdminStatsChanged } from '../../api/stats'
import type {
  AdminOccupationQuery,
  AdminOccupationRow,
  CategoryCount,
  OccupationFormBody
} from '../../api/types'
import { useListQuery } from '../../hooks/useListQuery'
import { useCrudForm } from '../../hooks/useCrudForm'
import {
  BARRIER_META,
  BARRIER_OPTIONS,
  LINKED_OPTIONS,
  COMPACT_PAGE_SIZE
} from '../../utils/constant'
import Pager from '../../components/Pager'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import Table from '../../components/Table'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import { exportCsv } from '../../utils/csv'
import { confirmDelete } from '../../utils/confirm'
import { withAllOption } from '../../utils/options'
import './index.less'

/**
 * 管理端 · 职业管理
 *
 * 和专业管理同一套结构：列表 + 筛选 + 弹窗新增/编辑。
 * 未关联专业的治理入口收口在侧栏「未关联职业」，本页只提供关联状态筛选。
 */
export default function AdminOccupations() {
  const { message, modal } = AntdApp.useApp()

  const list = useListQuery<AdminOccupationQuery, AdminOccupationRow>({
    fetcher: getAdminOccupations,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE }
  })
  const { query, rows, isLoading, keywordInput, setKeywordInput, patch, tick, reload } = list

  const [cats, setCats] = useState<CategoryCount[]>([])
  const [form] = Form.useForm<OccupationFormBody>()

  const {
    isFormOpen,
    editingRow,
    isSaving,
    openCreate,
    openEdit,
    closeForm,
    submit
  } = useCrudForm<AdminOccupationRow, OccupationFormBody>({
    form,
    create: createOccupation,
    update: updateOccupation,
    toFormValues: (row) => ({
      code: row.code ?? undefined,
      name: row.name,
      category: row.category,
      barrier: row.barrier,
      definition: row.definition ?? undefined,
      duties: row.duties ?? undefined
    }),
    onCreated: () => {
      list.setPage(1)
      emitAdminStatsChanged()
    },
    reload
  })

  // 大类清单，删改后跟着 tick 一起刷新
  useEffect(() => {
    getAdminOccupationCategories().then(setCats).catch(() => {})
  }, [tick])

  const catOptions = useMemo<SelectOption[]>(
    () =>
      withAllOption(
        '全部大类',
        cats.map((c) => ({ value: c.name, label: c.name, extra: String(c.count) }))
      ),
    [cats]
  )

  const remove = (row: AdminOccupationRow) => {
    if (row.majorCount > 0) {
      modal.warning({
        title: '不能删除',
        content: `「${row.name}」已被 ${row.majorCount} 个专业关联，请先在关联管理里解除，否则学生从这些专业会走到空。`
      })
      return
    }
    if (row.skillCount > 0) {
      modal.warning({
        title: '不能删除',
        content: `「${row.name}」还要求着 ${row.skillCount} 项技能，请先在关联管理里解除。`
      })
      return
    }

    confirmDelete(modal, {
      title: `删除职业「${row.name}」？`,
      content: '删除后不可恢复。',
      onOk: async () => {
        await deleteOccupation(row.id)
        message.success('已删除')
        emitAdminStatsChanged()
        reload()
      }
    })
  }

  const handleExport = () =>
    exportCsv<AdminOccupationQuery, AdminOccupationRow>({
      fetcher: getAdminOccupations,
      query,
      fileName: '职业库',
      header: [
        '职业代码',
        '职业名称',
        '大类',
        '进入门槛',
        '所需技能数',
        '专业关联数',
        '职业定义',
        '主要职责'
      ],
      mapRow: (r) => [
        r.code ?? '',
        r.name,
        r.category,
        BARRIER_META[r.barrier].text,
        r.skillCount,
        r.majorCount,
        r.definition ?? '',
        r.duties ?? ''
      ],
      onDone: (n) => message.success(`已导出 ${n} 条`)
    })

  return (
    <div>
      <PageHeader title="职业管理">
        <button className="btn ghost" onClick={handleExport}>
          导出职业库
        </button>
        <button className="btn" onClick={openCreate}>
          + 新增职业
        </button>
      </PageHeader>

      <div className="filters">
        <KeywordSearch
          placeholder="搜索职业名称"
          value={keywordInput}
          onChange={setKeywordInput}
        />

        <Select
          value={query.category ?? ''}
          options={catOptions}
          onChange={(v) => patch({ category: v || undefined })}
          width={108}
        />

        <Select
          value={query.linked ?? ''}
          options={LINKED_OPTIONS}
          onChange={(v) => patch({ linked: v || undefined })}
          width={108}
        />
      </div>

      <Table<AdminOccupationRow>
        rows={rows}
        rowKey={(o) => o.id}
        isLoading={isLoading}
        skeletonRows={COMPACT_PAGE_SIZE}
        empty="没有符合条件的职业"
        columns={[
          {
            key: 'name',
            title: '职业名称',
            flex: 250,
            className: 'cell-nowrap oc-name',
            render: (o) => o.name
          },
          { key: 'cat', title: '大类', flex: 120, render: (o) => o.category },
          {
            key: 'bar',
            title: '进入门槛',
            flex: 120,
            render: (o) => (
              <span className={`tag ${BARRIER_META[o.barrier].cls}`}>
                {BARRIER_META[o.barrier].adminText}
              </span>
            )
          },
          { key: 'skl', title: '所需技能', flex: 110, render: (o) => `${o.skillCount} 项` },
          {
            key: 'maj',
            title: '专业关联',
            flex: 140,
            render: (o) =>
              o.majorCount > 0 ? (
                <span className="tag ok">已关联 {o.majorCount} 个</span>
              ) : (
                <span className="tag warn">未关联</span>
              )
          },
          {
            key: 'act',
            title: '操作',
            flex: 180,
            render: (o) => (
              <>
                <span className="act" onClick={() => openEdit(o)}>
                  编辑
                </span>
                <span className="act del" onClick={() => remove(o)}>
                  删除
                </span>
              </>
            )
          }
        ]}
      />

      <Pager {...list.pagerProps} />

      {/* ---------- 新增 / 编辑弹窗 ---------- */}
      <Modal
        open={isFormOpen}
        onCancel={closeForm}
        title={editingRow ? `编辑职业 · ${editingRow.name}` : '新增职业'}
        width={580}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isSaving}
        onOk={submit}
        className="occ-modal"
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <div className="oc-row two">
            <Form.Item
              name="name"
              label="职业名称"
              rules={[{ required: true, message: '请填写职业名称' }]}
            >
              <Input placeholder="如：提示词工程师" maxLength={100} />
            </Form.Item>
            <Form.Item name="code" label="职业编码">
              <Input placeholder="选填，大典细类编码" maxLength={20} />
            </Form.Item>
          </div>

          <div className="oc-row">
            <Form.Item
              name="category"
              label="所属大类"
              rules={[{ required: true, message: '请填写职业大类' }]}
            >
              <AutoComplete
                options={cats.map((c) => ({ value: c.name }))}
                placeholder="如：开发类"
              />
            </Form.Item>
            <Form.Item name="barrier" label="进入门槛" initialValue="MEDIUM">
              <AntdSelect options={BARRIER_OPTIONS} />
            </Form.Item>
          </div>

          <Form.Item name="definition" label="职业定义">
            <Input.TextArea rows={2} maxLength={500} placeholder="一句话说明这个岗位做什么" />
          </Form.Item>
          <Form.Item name="duties" label="主要职责">
            <Input.TextArea rows={3} maxLength={1000} placeholder="1. …；2. …" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
