import { Empty } from 'antd'
import { useNavigate } from 'react-router-dom'
import { getMajors } from '../../api/major'
import type { MajorCard as MajorCardData, MajorQuery } from '../../api/types'
import MajorCard from '../../components/MajorCard'
import Pager from '../../components/Pager'
import PageHeader from '../../components/PageHeader'
import KeywordSearch from '../../components/KeywordSearch'
import { useListQuery } from '../../hooks/useListQuery'
import { CARD_PAGE_SIZE } from '../../utils/constant'

/**
 * 学生端 · 专业库
 *
 * 全站唯一能「看别的专业」的入口。首页只认当前专业，
 * 想比较别的专业有哪些对口职业，从这里点进去看详情。
 */
export default function Majors() {
  const navigate = useNavigate()

  const list = useListQuery<MajorQuery, MajorCardData>({
    fetcher: getMajors,
    initialQuery: { page: 1, size: CARD_PAGE_SIZE }
  })
  const { rows, keywordInput, setKeywordInput, isFirstLoad, isBusy } = list

  return (
    <div>
      <PageHeader title="专业库" />

      <div className="filters">
        <KeywordSearch
          placeholder="搜索专业名称或代码"
          value={keywordInput}
          onChange={setKeywordInput}
        />
      </div>

      {isFirstLoad ? (
        <div className="grid3">
          {Array.from({ length: CARD_PAGE_SIZE }, (_, i) => (
            <MajorCard key={i} isLoading />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="card">
          <Empty description="没有符合条件的专业" />
        </div>
      ) : (
        <div className={`grid3${isBusy ? ' is-busy' : ''}`}>
          {rows.map((m) => (
            <MajorCard
              key={m.id}
              name={m.name}
              code={m.code}
              category={m.category}
              subCategory={m.subCategory}
              degree={m.degree}
              description={m.description}
              occupationCount={m.occupationCount}
              onClick={() => navigate(`/majors/${m.id}`)}
            />
          ))}
        </div>
      )}

      <Pager {...list.pagerProps} />
    </div>
  )
}
