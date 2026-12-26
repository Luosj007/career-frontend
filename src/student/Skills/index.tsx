import { useEffect, useMemo, useState } from 'react'
import { Empty } from 'antd'
import { getSkillCategories, getSkills } from '../../api/skill'
import type { CategoryCount, SkillQuery, SkillRow } from '../../api/types'
import SkillCard from '../../components/SkillCard'
import CategoryNav from '../../components/CategoryNav'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import { useListQuery } from '../../hooks/useListQuery'
import { CARD_PAGE_SIZE, SKILL_CATEGORY_TONE } from '../../utils/constant'
import './index.less'

/**
 * 技能库
 *
 * 左分类树 + 右卡片网格。搜索同时打技能名和别名，所以输入「JS」能命中 JavaScript。
 * 加载态：首次进来两边都铺骨架；之后换筛选条件只把旧卡片压淡，不整屏闪骨架。
 */
export default function Skills() {
  const list = useListQuery<SkillQuery, SkillRow>({
    fetcher: getSkills,
    initialQuery: { page: 1, size: CARD_PAGE_SIZE }
  })
  const { query, rows, keywordInput, setKeywordInput, patch, isFirstLoad, isBusy } = list

  const [categories, setCategories] = useState<CategoryCount[]>([])
  const [isCatLoading, setIsCatLoading] = useState(true)

  // ---------- 分类清单（只拉一次） ----------
  useEffect(() => {
    getSkillCategories()
      .then(setCategories)
      .catch(() => {})
      .finally(() => setIsCatLoading(false))
  }, [])

  const totalAll = useMemo(() => categories.reduce((s, c) => s + c.count, 0), [categories])

  /** 分类项带上装饰色号，左栏选中态才能和右侧卡片同色（映射见 constant.ts） */
  const catItems = useMemo(
    () => categories.map((c) => ({ ...c, tone: SKILL_CATEGORY_TONE[c.name] ?? 0 })),
    [categories]
  )

  return (
    <div>
      <PageHeader title="技能库" />

      <KeywordSearch
        className="sk-search"
        placeholder="搜索技能名称或别名"
        value={keywordInput}
        onChange={setKeywordInput}
      />

      <div className="sk-body">
        <CategoryNav
          title="技能分类"
          total={totalAll}
          items={catItems}
          value={query.category}
          isLoading={isCatLoading}
          onChange={(name) => patch({ category: name })}
        />

        <div className="sk-main">
          {isFirstLoad ? (
            <div className="grid3">
              {Array.from({ length: CARD_PAGE_SIZE }, (_, i) => (
                <SkillCard key={i} isLoading />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="card sk-state">
              <Empty description="没有符合条件的技能" />
            </div>
          ) : (
            <div className={`grid3${isBusy ? ' is-busy' : ''}`}>
              {rows.map((s) => (
                <SkillCard
                  key={s.id}
                  name={s.name}
                  category={s.category}
                  description={s.description}
                  aliases={s.aliases}
                  occupationCount={s.occupationCount}
                />
              ))}
            </div>
          )}

          <Pager {...list.pagerProps} />
        </div>
      </div>
    </div>
  )
}
