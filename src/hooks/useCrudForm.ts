import { useState } from 'react'
import { App as AntdApp } from 'antd'
import type { FormInstance } from 'antd'

/**
 * 管理端「新增 / 编辑共用一个弹窗」的状态与保存流程。
 *
 * 页面只给：表单实例、新增/更新接口、编辑时怎么把行填进表单，
 * 以及新增成功后回第 1 页的回调。
 */
interface UseCrudFormOptions<T extends { id: number }, B> {
  form: FormInstance<B>
  create: (body: B) => Promise<unknown>
  update: (id: number, body: B) => Promise<unknown>
  toFormValues: (row: T) => Parameters<FormInstance<B>['setFieldsValue']>[0]
  onCreated: () => void
  reload: () => void
}

export function useCrudForm<T extends { id: number }, B>(options: UseCrudFormOptions<T, B>) {
  const { form, create, update, toFormValues, onCreated, reload } = options
  const { message } = AntdApp.useApp()

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingRow, setEditingRow] = useState<T | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const openCreate = () => {
    setEditingRow(null)
    form.resetFields()
    setIsFormOpen(true)
  }

  const openEdit = (row: T) => {
    setEditingRow(row)
    form.setFieldsValue(toFormValues(row))
    setIsFormOpen(true)
  }

  const closeForm = () => setIsFormOpen(false)

  const submit = async () => {
    const values = await form.validateFields().catch(() => null)
    if (!values) return

    setIsSaving(true)
    try {
      if (editingRow) {
        await update(editingRow.id, values)
        message.success('已保存')
      } else {
        await create(values)
        message.success('已新增')
        onCreated()
      }
      setIsFormOpen(false)
      reload()
    } catch {
      // 409（重名等）由 request.ts 统一提示，弹窗保留让用户改
    } finally {
      setIsSaving(false)
    }
  }

  return { isFormOpen, editingRow, isSaving, openCreate, openEdit, closeForm, submit }
}
