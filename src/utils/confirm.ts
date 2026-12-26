import type { ReactNode } from 'react'
import type { App as AntdApp } from 'antd'

type ModalApi = ReturnType<typeof AntdApp.useApp>['modal']

/** 统一的删除确认弹窗：危险红色按钮，onOk 失败时 reject 会保留弹窗 */
export function confirmDelete(
  modal: ModalApi,
  options: { title: string; content: ReactNode; onOk: () => Promise<unknown> }
) {
  modal.confirm({
    title: options.title,
    content: options.content,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: options.onOk
  })
}
