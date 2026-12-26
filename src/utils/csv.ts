import dayjs from 'dayjs'
import { EXPORT_SIZE } from './constant'

/**
 * CSV 导出工具。
 *
 * 审核日志、专业库导出等共用：统一处理 BOM、逗号/引号转义和浏览器下载。
 */

/** 单元格：含逗号、引号或换行时用双引号包起来，内部引号翻倍 */
function csvCell(v: string | number) {
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** 拼成 CSV 文本，开头加 BOM 让 Excel 认 UTF-8（否则中文乱码） */
export function toCsv(rows: (string | number)[][]) {
  return '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n')
}

/** 触发浏览器下载一段文本 */
export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * 按当前筛选导出全量列表（不受分页限制），文件名自动带当天日期。
 *
 * 用法：列表页只需给表头和「一行数据 → CSV 单元格」的映射，请求失败时静默返回
 * （提示由 request.ts 统一弹出）。
 */
export async function exportCsv<Q extends { page?: number; size?: number }, T>(options: {
  fetcher: (query: Q) => Promise<{ list: T[] }>
  query: Q
  /** 文件名前缀，如「专业库」 */
  fileName: string
  header: string[]
  mapRow: (row: T) => (string | number)[]
  onDone?: (count: number) => void
}) {
  const all = await options
    .fetcher({ ...options.query, page: 1, size: EXPORT_SIZE } as Q)
    .catch(() => null)
  if (!all) return

  const rows = all.list.map(options.mapRow)
  downloadText(`${options.fileName}-${dayjs().format('YYYYMMDD')}.csv`, toCsv([options.header, ...rows]))
  options.onDone?.(all.list.length)
}
