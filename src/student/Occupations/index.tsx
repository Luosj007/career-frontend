import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Select from '../../components/Select'
import type { SelectOption } from '../../components/Select'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import Table from '../../components/Table'
import { getOccupationCategories, getOccupations } from '../../api/occupation'
import type { Barrier, CategoryCount, OccupationQuery, OccupationRow } from '../../api/types'
import { useListQuery } from '../../hooks/useListQuery'
import {
  BARRIER_FILTER_OPTIONS,
  BARRIER_META,
  SORT_OPTIONS,
  COMPACT_PAGE_SIZE
} from '../../utils/constant'
import { withAllOption } from '../../utils/options'
import './index.less'

/**
 * 职业库 · 列表
 *
 * 筛选条件（query）变化 → 重新请求 /api/occupations → 渲染表格。
 */
export default function Occupations() {
  const navigate = useNavigate()

  const list = useListQuery<OccupationQuery, OccupationRow>({
    fetcher: getOccupations,
    initialQuery: { page: 1, size: COMPACT_PAGE_SIZE }
  })
  const { query, rows, isLoading, keywordInput, setKeywordInput, patch } = list

  const [categories, setCategories] = useState<CategoryCount[]>([])
  const [catBar, setCatBar] = useState(false)

  // ---------- 大类清单（只拉一次） ----------
  useEffect(() => {
    getOccupationCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  const totalAll = useMemo(() => categories.reduce((s, c) => s + c.count, 0), [categories])

  /** 大类下拉：第一项「全部大类」的 value 是空串，其余带上职业数作为右侧说明 */
  const catOptions = useMemo<SelectOption[]>(
    () =>
      withAllOption(
        '全部大类',
        categories.map((c) => ({ value: c.name, label: c.name, extra: String(c.count) }))
      ),
    [categories]
  )

  return (
    <div>
      <PageHeader title="职业库">
        <button className="btn ghost" onClick={() => setCatBar((v) => !v)}>
          {catBar ? '收起大类' : '按大类浏览'}
        </button>
      </PageHeader>

      {/* ---------- 按大类浏览：展开一排大类 chips ---------- */}
      {catBar && (
        <div className="cat-bar">
          <span
            className={`cat-chip${!query.category ? ' on' : ''}`}
            onClick={() => patch({ category: undefined })}
          >
            全部 <b>{totalAll}</b>
          </span>
          {categories.map((c) => (
            <span
              key={c.name}
              className={`cat-chip${query.category === c.name ? ' on' : ''}`}
              onClick={() => patch({ category: query.category === c.name ? undefined : c.name })}
            >
              {c.name} <b>{c.count}</b>
            </span>
          ))}
        </div>
      )}

      <div className="filters">
        <KeywordSearch
          placeholder="按职业名称搜索"
          value={keywordInput}
          onChange={setKeywordInput}
        />

        <Select
          value={query.category ?? ''}
          options={catOptions}
          onChange={(v) => patch({ category: v || undefined })}
          width={108}
        />

        <Select
          value={query.barrier ?? ''}
          options={BARRIER_FILTER_OPTIONS}
          onChange={(v) => patch({ barrier: (v || undefined) as Barrier | undefined })}
          width={108}
        />

        <Select
          value={query.sort ?? ''}
          options={SORT_OPTIONS}
          onChange={(v) => patch({ sort: v === 'majors' ? 'majors' : undefined })}
          width={108}
        />
      </div>

      <Table<OccupationRow>
        rows={rows}
        rowKey={(o) => o.id}
        isLoading={isLoading}
        empty="没有符合条件的职业"
        skeletonRows={COMPACT_PAGE_SIZE}
        columns={[
          {
            key: 'name',
            title: '职业名称',
            flex: 240,
            className: 'cell-nowrap',
            render: (o) => (
              <span className="tbl-link" onClick={() => navigate(`/occupations/${o.id}`)}>
                {o.name}
              </span>
            )
          },
          { key: 'cat', title: '大类', flex: 130, render: (o) => o.category },
          {
            key: 'bar',
            title: '进入门槛',
            flex: 120,
            render: (o) => (
              <span className={`tag ${BARRIER_META[o.barrier].cls}`}>
                {BARRIER_META[o.barrier].text}
              </span>
            )
          },
          { key: 'skl', title: '所需技能', flex: 110, render: (o) => `${o.skillCount} 项` },
          { key: 'maj', title: '相关专业', flex: 130, render: (o) => `${o.majorCount} 个` },
          {
            key: 'act',
            title: '操作',
            flex: 150,
            render: (o) => (
              <span className="act" onClick={() => navigate(`/occupations/${o.id}`)}>
                查看详情
              </span>
            )
          }
        ]}
      />

      <Pager {...list.pagerProps} />
    </div>
  )
}
