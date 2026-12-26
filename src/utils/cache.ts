/**
 * 轻量接口缓存：TTL + 同 key 请求去重 + 手动失效。
 *
 * 解决的问题：数据存在页面组件的 useState 里，组件卸载就没了，
 * 切回页面必须重新请求。这里把缓存放到模块作用域（组件外），
 * 组件卸载不影响缓存，回来时直接读。
 *
 * 用法：
 *   cached('majors:list?page=1', CACHE_TTL.LIST, () => request.get('/majors'))
 *   clearCache('majors:')   // 数据变更后按前缀失效
 *   clearCache()            // 全清，登录换账号时用
 */

interface CacheEntry {
  /** 写入时间戳，用来判断是否过期 */
  at: number
  data: unknown
}

const store = new Map<string, CacheEntry>()

/** 正在飞的请求：同一 key 并发调用只发一次，避免多个组件同时请求同一接口 */
const pending = new Map<string, Promise<unknown>>()

/**
 * 取缓存；没有或已过期才真正发请求。
 *
 * @param key     缓存键，建议「资源:类型?参数」的格式，方便按前缀清理
 * @param ttl     有效期（毫秒）
 * @param fetcher 真正发请求的函数，只在未命中时调用
 */
export function cached<T>(key: string, ttl: number, fetcher: () => Promise<T>): Promise<T> {
  const hit = store.get(key)
  if (hit && Date.now() - hit.at < ttl) {
    return Promise.resolve(hit.data as T)
  }

  const inflight = pending.get(key)
  if (inflight) {
    return inflight as Promise<T>
  }

  const task = fetcher()
    .then((data) => {
      store.set(key, { at: Date.now(), data })
      return data
    })
    .finally(() => {
      // 失败也删掉，下次调用能重试；成功的条目已经在 store 里
      pending.delete(key)
    })

  pending.set(key, task)
  return task
}

/**
 * 按前缀清缓存。
 * 不传 prefix 时清空全部——登录成功时必须调用，否则会读到上一个账号的资料。
 */
export function clearCache(prefix = '') {
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key)
    }
  }
}

/** 把查询参数拼成稳定的键片段：按字段名排序，undefined / null 统一成空串 */
export function queryKey(params: Record<string, unknown>) {
  return Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k] ?? ''}`)
    .join('&')
}
