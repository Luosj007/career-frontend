import { useEffect, useRef, useState } from 'react'
import type { SubmissionStatus } from '../api/types'
import { COUNT_STATUS } from '../utils/constant'

/** 三档审核状态计数：三次 size=1 的请求拿 total，跟随 tick 一起刷新 */
export function useStatusCounts(
  fetcher: (q: { page: number; size: number; status: SubmissionStatus }) => Promise<{ total: number }>,
  tick: number
) {
  const [counts, setCounts] = useState<Record<SubmissionStatus, number>>({
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0
  })

  // fetcher 存 ref，页面传内联箭头函数也不会每次渲染都重拉
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  useEffect(() => {
    let isAlive = true
    Promise.all(COUNT_STATUS.map((s) => fetcherRef.current({ page: 1, size: 1, status: s })))
      .then(([p, a, r]) => {
        if (isAlive) setCounts({ PENDING: p.total, APPROVED: a.total, REJECTED: r.total })
      })
      .catch(() => {})
    return () => {
      isAlive = false
    }
  }, [tick])

  return { counts, totalAll: counts.PENDING + counts.APPROVED + counts.REJECTED }
}
