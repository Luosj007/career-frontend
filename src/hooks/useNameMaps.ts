import { useMemo } from 'react'
import { toNameMaps } from '../utils/submission'
import { useLookups } from './useLookups'

/** id → 名称映射表：提交列表、审核详情、数据总览把 payload 里的 id 翻成中文名时用 */
export function useNameMaps() {
  const { lookups, isReady } = useLookups()
  const maps = useMemo(() => toNameMaps(lookups), [lookups])
  return { maps, isReady }
}
