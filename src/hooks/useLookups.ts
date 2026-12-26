import { useEffect, useState } from 'react'
import { getLookups } from '../api/lookup'
import type { Lookups } from '../api/lookup'

/**
 * 基础字典（专业 / 职业 / 技能全量）：默认挂载拉一次，传 enabled=false 可推迟到需要时再拉。
 *
 * isReady 表示请求已结束（成功或失败都算）：把 id 翻成名字的页面要等它完成，
 * 否则关联类记录会先闪一下「#31」，再跳成名称；失败时兜底显示 #id，不会卡死骨架。
 */
export function useLookups(enabled = true) {
  const [lookups, setLookups] = useState<Lookups | null>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (!enabled) return
    let isAlive = true

    getLookups()
      .then((d) => {
        if (isAlive) setLookups(d)
      })
      .catch(() => {})
      .finally(() => {
        if (isAlive) setIsReady(true)
      })

    return () => {
      isAlive = false
    }
  }, [enabled])

  return { lookups, isReady }
}
