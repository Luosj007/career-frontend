import { useContext, useEffect, useState } from 'react'
import { Empty, Spin } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import { getMajorDetail, getMajorOccupations } from '../../../api/major'
import { openSubmit } from '../../../api/submission'
import type { MajorDetail, MajorRecommend, MatchLevel, OccupationItem } from '../../../api/types'
import OccupationCard from '../../../components/OccupationCard'
import { TopbarTitleContext } from '../../../layouts/topbarTitle'
import { LEVEL_ORDER } from '../../../utils/constant'
import './index.less'

/**
 * 学生端 · 专业详情
 *
 * 数据来自两个已有接口：
 *   /majors/{id}              专业基本信息
 *   /majors/{id}/occupations  对口职业（已按四档分组）
 * 页面把分组按「高→中→低→关联度低」展平，档内本身就是相关度降序，
 * 所以视觉上是一条从 92 分往下走的连续列表。
 */

/** 展平后带上所属档位，卡片配色要看它 */
type FlatOccupation = OccupationItem & { level: MatchLevel }

export default function MajorDetailPage() {
  const { id } = useParams()
  const majorId = Number(id)
  const navigate = useNavigate()
  const setTopbarTitle = useContext(TopbarTitleContext)

  const [major, setMajor] = useState<MajorDetail | null>(null)
  const [rec, setRec] = useState<MajorRecommend | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    let isAlive = true
    setIsLoading(true)
    setIsNotFound(false)
    Promise.all([getMajorDetail(majorId), getMajorOccupations(majorId)])
      .then(([detail, recommend]) => {
        if (!isAlive) return
        setMajor(detail)
        setRec(recommend)
        setTopbarTitle(detail.name)
      })
      .catch(() => {
        // 404 由 request 统一提示，这里只切到空态
        if (isAlive) setIsNotFound(true)
      })
      .finally(() => {
        if (isAlive) setIsLoading(false)
      })
    return () => {
      isAlive = false
    }
  }, [majorId, setTopbarTitle])

  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    )
  }

  if (isNotFound || !major) {
    return (
      <div className="card">
        <Empty description="专业不存在或已下线">
          <button className="btn" onClick={() => navigate('/')}>
            回首页
          </button>
        </Empty>
      </div>
    )
  }

  const flat: FlatOccupation[] = LEVEL_ORDER.flatMap((level) => {
    const group = rec?.groups.find((g) => g.matchLevel === level)
    return (group?.occupations ?? []).map((o) => ({ ...o, level }))
  })
  const highCount = flat.filter((o) => o.level === '高匹配').length

  return (
    <div>
      <div className="crumb">
        <span className="crumb-link" onClick={() => navigate('/')}>
          首页
        </span>{' '}
        /{' '}
        <span className="crumb-link" onClick={() => navigate('/majors')}>
          专业库
        </span>{' '}
        / <b>{major.name}</b>
      </div>

      {/* ---------- 专业概览 ---------- */}
      <div className="hero">
        <div className="left">
          {major.code && <div className="eyebrow">MAJOR · {major.code}</div>}
          <h1>{major.name}</h1>

          <div className="chips">
            <span className="chip b">
              {major.category}
              {major.subCategory ? ` · ${major.subCategory}` : ''}
            </span>
            {major.degree && <span className="chip">{major.degree}</span>}
          </div>

          {major.description && <p className="md-desc">{major.description}</p>}
        </div>

        <div className="nums">
          <div className="num c2">
            <div className="k">对口职业</div>
            <div className="v">{flat.length}</div>
          </div>
          <div className="num c1">
            <div className="k">高匹配</div>
            <div className="v">{highCount}</div>
          </div>
          <div className="num c4">
            <div className="k">覆盖技能</div>
            <div className="v">{rec?.skillCount ?? 0}</div>
          </div>
        </div>
      </div>

      {/* ---------- 对口职业 ---------- */}
      <div className="toolbar">
        <div className="t">对口职业</div>
        <div className="c">按相关度降序，等级由「相关度 × 门槛」判定</div>
        <div className="r">
          <div className="pill" onClick={() => openSubmit()}>
            + 提交补充
          </div>
        </div>
      </div>

      {flat.length === 0 ? (
        <div className="card">
          <Empty description="该专业暂无对口职业" />
        </div>
      ) : (
        <div className="grid3">
          {flat.map((occ) => (
            <OccupationCard
              key={occ.occupationId}
              name={occ.name}
              category={occ.category}
              barrier={occ.barrier}
              relevance={occ.relevance}
              skillCount={occ.skillCount}
              level={occ.level}
              // 带 majorId 跳过去，职业详情才知道「本专业相关度」是多少
              onClick={() => navigate(`/occupations/${occ.occupationId}?majorId=${majorId}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
