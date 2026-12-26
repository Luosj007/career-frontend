import request from './request'
import { CACHE_TTL } from '../utils/constant'
import { cached, queryKey } from '../utils/cache'
import type { MajorCard, MajorDetail, MajorRecommend, PageResult } from './types'

/** 专业库列表：分页，可按关键字 / 门类 / 专业类筛选，带对口职业数 */
export function getMajors(query: {
  page?: number
  size?: number
  /** 同时匹配专业名称与专业代码 */
  keyword?: string
  category?: string
  subCategory?: string
}) {
  return cached(`majors:list?${queryKey({ ...query })}`, CACHE_TTL.LIST, () =>
    request.get<PageResult<MajorCard>>('/majors', { params: query })
  )
}

/** 专业详情（名称、代码、门类、学位），只从专业库进入 */
export function getMajorDetail(id: number) {
  return cached(`majors:detail:${id}`, CACHE_TTL.STATIC, () =>
    request.get<MajorDetail>(`/majors/${id}`)
  )
}

/** 按专业推荐职业，已按四档分组；首页与专业详情共用 */
export function getMajorOccupations(id: number) {
  return cached(`majors:occupations:${id}`, CACHE_TTL.LIST, () =>
    request.get<MajorRecommend>(`/majors/${id}/occupations`)
  )
}
