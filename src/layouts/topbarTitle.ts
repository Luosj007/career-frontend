import { createContext } from 'react'

/**
 * 详情页把实体名称送进顶栏面包屑：
 * 详情数据加载完后调用 setTopbarTitle(name)，AppLayout 的二级文案随之更新。
 */
export const TopbarTitleContext = createContext<(title: string) => void>(() => {})
