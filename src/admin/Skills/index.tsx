import { useEffect, useMemo, useState } from 'react'
import { App as AntdApp, AutoComplete, Form, Input, Modal, Select as AntdSelect } from 'antd'
import {
  createSkill,
  deleteSkill,
  getAdminSkillCategories,
  getAdminSkills,
  updateSkill
} from '../../api/admin'
import type { AdminSkillQuery, CategoryCount, SkillFormBody, SkillRow } from '../../api/types'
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
 * 管理端 · 技能管理
 *
 * 别名在这里维护：它决定检索能否归一（搜「JS」要能命中 JavaScript）。
 * 新增/编辑带全量表单，「别名」按钮单独开一个只有别名的轻弹窗，改同义词不用翻整张表。
 */
export default function AdminSkills() {
  const { message, modal } = AntdApp.useApp()

  const list = useListQuery<AdminSkillQuery, SkillRow>({
    fetcher: getAdminSkills,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE }
  })
  const { query, rows, isLoading, keywordInput, setKeywordInput, patch, reload } = list

  const [cats, setCats] = useState<CategoryCount[]>([])
  const [form] = Form.useForm<SkillFormBody>()

  const {
    isFormOpen,
    editingRow,
    isSaving,
    openCreate,
    openEdit,
    closeForm,
    submit
  } = useCrudForm<SkillRow, SkillFormBody>({
    form,
    create: (values) => createSkill({ ...values, aliases: values.aliases ?? [] }),
    update: (id, values) => updateSkill(id, { ...values, aliases: values.aliases ?? [] }),
    toFormValues: (row) => ({
      name: row.name,
      category: row.category,
      description: row.description ?? undefined,
      aliases: row.aliases
    }),
    onCreated: () => list.setPage(1),
    reload
  })

  // ---------- 别名轻弹窗 ----------
  const [isAliasOpen, setIsAliasOpen] = useState(false)
  const [aliasRow, setAliasRow] = useState<SkillRow | null>(null)
  const [isAliasSaving, setIsAliasSaving] = useState(false)
  const [aliasForm] = Form.useForm<{ aliases: string[] }>()

  // 分类清单（只拉一次）
  useEffect(() => {
    getAdminSkillCategories().then(setCats).catch(() => {})
  }, [])

  const catOptions = useMemo<SelectOption[]>(
    () =>
      withAllOption(
        '全部分类',
        cats.map((c) => ({ value: c.name, label: c.name, extra: String(c.count) }))
      ),
    [cats]
  )

  const openAlias = (row: SkillRow) => {
    setAliasRow(row)
    aliasForm.setFieldsValue({ aliases: row.aliases })
    setIsAliasOpen(true)
  }

  /** 改别名要连同名称/分类/说明一起发：后端 PUT 是全量，别名单独走不了 */
  const saveAliases = async () => {
    const values = await aliasForm.validateFields().catch(() => null)
    if (!values || !aliasRow) return
    setIsAliasSaving(true)
    try {
      await updateSkill(aliasRow.id, {
        name: aliasRow.name,
        category: aliasRow.category,
        description: aliasRow.description ?? undefined,
        aliases: values.aliases ?? []
      })
      message.success('别名已保存')
      setIsAliasOpen(false)
      reload()
    } catch {
      // 409 别名冲突由 request 提示
    } finally {
      setIsAliasSaving(false)
    }
  }

  const remove = (row: SkillRow) => {
    if (row.occupationCount > 0) {
      modal.warning({
        title: '不能删除',
        content: `「${row.name}」已被 ${row.occupationCount} 个职业要求，请先在关联管理里解除。`
      })
      return
    }

    confirmDelete(modal, {
      title: `删除技能「${row.name}」？`,
      content: row.aliases.length
        ? `它的 ${row.aliases.length} 个别名会一起删除，删除后不可恢复。`
        : '删除后不可恢复。',
      onOk: async () => {
        await deleteSkill(row.id)
        message.success('已删除')
        reload()
      }
    })
  }

  const handleExport = () =>
    exportCsv<AdminSkillQuery, SkillRow>({
      fetcher: getAdminSkills,
      query,
      fileName: '技能库',
      header: ['技能名称', '分类', '别名', '被要求职业数', '说明'],
      mapRow: (r) => [
        r.name,
        r.category,
        r.aliases.join('、'),
        r.occupationCount,
        r.description ?? ''
      ],
      onDone: (n) => message.success(`已导出 ${n} 条`)
    })

  return (
    <div>
      <PageHeader title="技能管理">
        <button className="btn ghost" onClick={handleExport}>
          导出技能库
        </button>
        <button className="btn" onClick={openCreate}>
          + 新增技能
        </button>
      </PageHeader>

      <div className="filters">
        <KeywordSearch
          placeholder="搜索技能名称或别名"
          value={keywordInput}
          onChange={setKeywordInput}
        />

        <Select
          value={query.category ?? ''}
          options={catOptions}
          onChange={(v) => patch({ category: v || undefined })}
          width={120}
        />
      </div>

      <Table<SkillRow>
        rows={rows}
        rowKey={(s) => s.id}
        isLoading={isLoading}
        skeletonRows={COMPACT_PAGE_SIZE}
        empty="没有符合条件的技能"
        columns={[
          {
            key: 'name',
            title: '技能名称',
            flex: 210,
            className: 'cell-nowrap sk-name',
            render: (s) => s.name
          },
          { key: 'cat', title: '分类', flex: 130, className: 'cell-nowrap', render: (s) => s.category },
          {
            key: 'alias',
            title: '别名',
            flex: 330,
            render: (s) =>
              s.aliases.length ? (
                <div className="sk-aliases">
                  {s.aliases.map((a) => (
                    <span className="tag" key={a}>
                      {a}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="sk-none">—</span>
              )
          },
          {
            key: 'used',
            title: '被要求次数',
            flex: 130,
            render: (s) => `${s.occupationCount} 个`
          },
          {
            key: 'act',
            title: '操作',
            flex: 240,
            render: (s) => (
              <>
                <span className="act" onClick={() => openEdit(s)}>
                  编辑
                </span>
                <span className="act" onClick={() => openAlias(s)}>
                  别名
                </span>
                <span className="act del" onClick={() => remove(s)}>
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
        title={editingRow ? `编辑技能 · ${editingRow.name}` : '新增技能'}
        width={560}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isSaving}
        onOk={submit}
        className="skill-modal"
      >
        <Form form={form} name="skillEdit" layout="vertical" requiredMark={false}>
          <div className="sk-row">
            <Form.Item
              name="name"
              label="技能名称"
              rules={[{ required: true, message: '请填写技能名称' }]}
            >
              <Input placeholder="如：JavaScript" maxLength={100} />
            </Form.Item>
            <Form.Item
              name="category"
              label="所属分类"
              rules={[{ required: true, message: '请填写技能分类' }]}
            >
              <AutoComplete options={cats.map((c) => ({ value: c.name }))} placeholder="如：编程语言" />
            </Form.Item>
          </div>

          <Form.Item name="description" label="技能说明">
            <Input.TextArea rows={2} maxLength={500} placeholder="这项技能具体指什么" />
          </Form.Item>

          <Form.Item
            name="aliases"
            label="别名"
            extra="最多 10 个。别名不能和已有技能名重复，也不能被别的技能占用"
          >
            <AntdSelect mode="tags" open={false} placeholder="输入后回车，如：JS、ES6" />
          </Form.Item>
        </Form>
      </Modal>

      {/* ---------- 只改别名的轻弹窗 ---------- */}
      <Modal
        open={isAliasOpen}
        onCancel={() => setIsAliasOpen(false)}
        title={aliasRow ? `维护别名 · ${aliasRow.name}` : '维护别名'}
        width={520}
        forceRender
        maskClosable={false}
        okText="保存"
        cancelText="取消"
        confirmLoading={isAliasSaving}
        onOk={saveAliases}
        className="skill-modal"
      >
        <p className="sk-alias-tip">
          别名用于检索归一：给 JavaScript 配上 JS、ES6，学生搜「JS」也能命中它。
        </p>
        <Form form={aliasForm} name="skillAlias" layout="vertical" requiredMark={false}>
          <Form.Item name="aliases" label="别名" extra="输入后回车；留空保存等于清空别名">
            <AntdSelect mode="tags" open={false} placeholder="如：JS、ES6" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
