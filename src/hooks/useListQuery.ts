import { useCallback, useEffect, useRef, useState } from 'react'
import type { PageResult } from '../api/types'
import { DEBOUNCE_MS, TABLE_PAGE_SIZE } from '../utils/constant'

/**
 * 列表页的通用数据层：分页 + 搜索防抖 + 加载态 + 手动刷新。
 *
 * 把各列表页里各抄一遍的「useState + useEffect + isAlive 标记 + 300ms 防抖」
 * 收到一处，页面只声明「用什么接口、初始条件是什么」。
 *
 * 用法：
 *   const list = useListQuery({
 *     fetcher: getAdminMajors,
 *     initialQuery: { page: 1, size: TABLE_PAGE_SIZE }
 *   })
 *   list.rows / list.total / list.isFirstLoad / list.keywordInput ...
 *
 * 注意：fetcher 用 ref 固定，传内联箭头函数也不会导致重复请求；
 * 但也意味着运行中换 fetcher 不会重新拉数据（本项目的页面都不需要）。
 */

/** 所有列表查询条件的公共形状 */
interface BaseQuery {
  page?: number
  size?: number
  keyword?: string
}

interface UseListQueryOptions<Q extends BaseQuery, T> {
  /** 接口函数，例如 getAdminMajors */
  fetcher: (query: Q) => Promise<PageResult<T>>
  /** 初始查询条件，size 由页面按 TABLE/CARD 取 */
  initialQuery: Q
  /**
   * 为 false 时不发请求，用于「只拉当前 Tab」的页面。
   * 切回来变成 true 时会自动请求一次。
   */
  enabled?: boolean
}

export function useListQuery<Q extends BaseQuery, T>({
  fetcher,
  initialQuery,
  enabled = true
}: UseListQueryOptions<Q, T>) {
  const [query, setQuery] = useState<Q>(initialQuery)
  const [data, setData] = useState<PageResult<T> | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  /** 自增即重新请求：新增 / 编辑 / 删除后调用 reload() */
  const [tick, setTick] = useState(0)

  /** 搜索框的即时输入值，防抖后才写进 query.keyword */
  const [keywordInput, setKeywordInput] = useState(
    (initialQuery.keyword as string | undefined) ?? ''
  )

  // fetcher 放 ref：页面传内联函数时，不会因为每次渲染新建而重复请求
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  // ---------- 搜索防抖：停手 DEBOUNCE_MS 后才写 query ----------
  useEffect(() => {
    const next = keywordInput.trim() || undefined
    const timer = setTimeout(() => {
      setQuery((q) => (q.keyword === next ? q : { ...q, keyword: next, page: 1 }))
    }, DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [keywordInput])

  // ---------- 拉列表 ----------
  useEffect(() => {
    if (!enabled) return
    let isAlive = true
    setIsLoading(true)
    fetcherRef
      .current(query)
      .then((d) => {
        if (isAlive) setData(d)
      })
      .catch(() => {})
      .finally(() => {
        if (isAlive) setIsLoading(false)
      })
    return () => {
      isAlive = false
    }
  }, [query, tick, enabled])

  /** 合并筛选条件；任何筛选变动都回到第 1 页 */
  const patch = useCallback((p: Partial<Q>) => {
    setQuery((q) => ({ ...q, ...p, page: 1 }))
  }, [])

  const setPage = useCallback((page: number) => {
    setQuery((q) => ({ ...q, page }))
  }, [])

  /** 数据被改动后手动刷新（保持当前页） */
  const reload = useCallback(() => setTick((t) => t + 1), [])

  const total = data?.total ?? 0

  return {
    query,
    rows: data?.list ?? [],
    total,
    isLoading,
    /** 首次加载：还没有任何数据，页面铺骨架 */
    isFirstLoad: isLoading && data === null,
    /** 重新请求：旧数据还在，页面压淡即可 */
    isBusy: isLoading && data !== null,
    keywordInput,
    setKeywordInput,
    patch,
    setPage,
    /** 内部刷新计数：页面里其他「跟着列表一起刷新」的请求可以把它放进依赖 */
    tick,
    reload,
    /** 直接展开给 Pager：<Pager {...list.pagerProps} /> */
    pagerProps: {
      page: query.page ?? 1,
      size: query.size ?? initialQuery.size ?? TABLE_PAGE_SIZE,
      total,
      onChange: setPage
    }
  }
}
