import { useEffect, useMemo, useState } from 'react'
import { App as AntdApp, AutoComplete, Form, Input, Modal } from 'antd'
import {
  createMajor,
  deleteMajor,
  getAdminMajors,
  getMajorCategories,
  updateMajor
} from '../../api/admin'
import type { MajorCategory, MajorFormBody, MajorQuery, MajorRow } from '../../api/types'
import { useListQuery } from '../../hooks/useListQuery'
import { useCrudForm } from '../../hooks/useCrudForm'
import Pager from '../../components/Pager'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import Table from '../../components/Table'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import { COMPACT_PAGE_SIZE } from '../../utils/constant'
import { exportCsv } from '../../utils/csv'
import { confirmDelete } from '../../utils/confirm'
import { withAllOption } from '../../utils/options'
import './index.less'

/**
 * 管理端 · 专业管理
 *
 * 新增 / 编辑共用一个弹窗；删除前先看对口职业数——
 * 有职业关联的直接说明原因，不让用户白点一次再收到 409。
 */
export default function Majors() {
  const { message, modal } = AntdApp.useApp()

  const list = useListQuery<MajorQuery, MajorRow>({
    fetcher: getAdminMajors,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE }
  })
  const { query, rows, isLoading, keywordInput, setKeywordInput, patch, setPage, reload } =
    list

  const [cats, setCats] = useState<MajorCategory[]>([])
  const [form] = Form.useForm<MajorFormBody>()
  /** 表单里的门类一变，专业类的候选跟着换 */
  const formCategory = Form.useWatch('category', form)

  const {
    isFormOpen,
    editingRow,
    isSaving,
    openCreate,
    openEdit,
    closeForm,
    submit
  } = useCrudForm<MajorRow, MajorFormBody>({
    form,
    create: createMajor,
    update: updateMajor,
    toFormValues: (row) => ({
      code: row.code ?? undefined,
      name: row.name,
      category: row.category,
      subCategory: row.subCategory ?? undefined,
      degree: row.degree ?? undefined,
      description: row.description ?? undefined
    }),
    onCreated: () => setPage(1),
    reload
  })

  // ---------- 门类清单（只拉一次） ----------
  useEffect(() => {
    getMajorCategories().then(setCats).catch(() => {})
  }, [])

  const catOptions = useMemo<SelectOption[]>(
    () => withAllOption('全部门类', cats.map((c) => ({ value: c.category, label: c.category }))),
    [cats]
  )

  /** 专业类候选：选了门类就只列该门类的，否则列全部并去重 */
  const subOptions = useMemo<SelectOption[]>(() => {
    const names = query.category
      ? (cats.find((c) => c.category === query.category)?.subCategories ?? [])
      : Array.from(new Set(cats.flatMap((c) => c.subCategories)))
    return withAllOption('全部专业类', names.map((n) => ({ value: n, label: n })))
  }, [cats, query.category])

  /** 弹窗里的专业类建议：跟随表单选的门类 */
  const formSubOptions = useMemo(() => {
    const names = formCategory
      ? (cats.find((c) => c.category === formCategory)?.subCategories ?? [])
      : Array.from(new Set(cats.flatMap((c) => c.subCategories)))
    return names.map((n) => ({ value: n }))
  }, [cats, formCategory])

  const remove = (row: MajorRow) => {
    if (row.occupationCount > 0) {
      modal.warning({
        title: '不能删除',
        content: `「${row.name}」已关联 ${row.occupationCount} 个职业，请先在关联管理里解除关联，避免产生孤立数据。`
      })
      return
    }

    confirmDelete(modal, {
      title: `删除专业「${row.name}」？`,
      content: '删除后不可恢复。',
      onOk: async () => {
        await deleteMajor(row.id)
        message.success('已删除')
        reload()
      }
    })
  }

  const handleExport = () =>
    exportCsv<MajorQuery, MajorRow>({
      fetcher: getAdminMajors,
      query,
      fileName: '专业库',
      header: ['专业代码', '专业名称', '所属门类', '专业类', '授予学位', '对口职业数', '专业简介'],
      mapRow: (r) => [
        r.code ?? '',
        r.name,
        r.category,
        r.subCategory ?? '',
        r.degree ?? '',
        r.occupationCount,
        r.description ?? ''
      ],
      onDone: (n) => message.success(`已导出 ${n} 条`)
    })

  return (
    <div>
      <PageHeader title="专业管理">
        <button className="btn ghost" onClick={handleExport}>
          导出专业库
        </button>
        <button className="btn" onClick={openCreate}>
          + 新增专业
        </button>
      </PageHeader>

      <div className="filters">
        <KeywordSearch
          placeholder="搜索专业名称或代码"
          value={keywordInput}
          onChange={setKeywordInput}
        />

        <Select
          value={query.category ?? ''}
          options={catOptions}
          onChange={(v) => patch({ category: v || undefined, subCategory: undefined })}
          width={108}
        />

        <Select
          value={query.subCategory ?? ''}
          options={subOptions}
          onChange={(v) => patch({ subCategory: v || undefined })}
          width={120}
        />
      </div>

      <Table<MajorRow>
        rows={rows}
        rowKey={(m) => m.id}
        isLoading={isLoading}
        skeletonRows={COMPACT_PAGE_SIZE}
        empty="没有符合条件的专业"
        columns={[
          {
            key: 'code',
            title: '专业代码',
            flex: 110,
            className: 'mj-code',
            render: (m) => m.code ?? '—'
          },
          {
            key: 'name',
            title: '专业名称',
            flex: 270,
            className: 'cell-nowrap mj-name',
            render: (m) => m.name
          },
          { key: 'cat', title: '门类', flex: 100, render: (m) => m.category },
          {
            key: 'sub',
            title: '专业类',
            flex: 150,
            className: 'cell-nowrap',
            render: (m) => m.subCategory ?? '—'
          },
          { key: 'occ', title: '对口职业', flex: 110, render: (m) => `${m.occupationCount} 个` },
          {
            key: 'act',
            title: '操作',
            flex: 180,
            render: (m) => (
              <>
                <span className="act" onClick={() => openEdit(m)}>
                  编辑
                </span>
                <span className="act del" onClick={() => remove(m)}>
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
        title={editingRow ? `编辑专业 · ${editingRow.name}` : '新增专业'}
        width={560}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isSaving}
        onOk={submit}
        className="major-modal"
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <div className="mj-row two">
            <Form.Item
              name="name"
              label="专业名称"
              rules={[{ required: true, message: '请填写专业名称' }]}
            >
              <Input placeholder="如：区块链工程" maxLength={100} />
            </Form.Item>
            <Form.Item name="code" label="专业代码">
              <Input placeholder="如：080917T" maxLength={20} />
            </Form.Item>
          </div>

          <div className="mj-row">
            <Form.Item
              name="category"
              label="所属门类"
              rules={[{ required: true, message: '请填写所属门类' }]}
            >
              <AutoComplete
                options={cats.map((c) => ({ value: c.category }))}
                placeholder="如：工学"
              />
            </Form.Item>
            <Form.Item name="subCategory" label="专业类">
              <AutoComplete options={formSubOptions} placeholder="如：计算机类" />
            </Form.Item>
            <Form.Item name="degree" label="授予学位">
              <Input placeholder="如：工学学士" maxLength={50} />
            </Form.Item>
          </div>

          <Form.Item name="description" label="专业简介">
            <Input.TextArea rows={3} maxLength={1000} showCount placeholder="这个专业学什么、培养什么能力" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
