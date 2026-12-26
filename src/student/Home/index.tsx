import { useCallback, useEffect, useState } from 'react'
import { Empty, Spin } from 'antd'
import { useNavigate } from 'react-router-dom'
import { getProfile } from '../../api/auth'
import { getMajorDetail, getMajorOccupations } from '../../api/major'
import Select from '../../components/Select'
import OccupationCard from '../../components/OccupationCard'
import type {
  MajorDetail,
  MajorRecommend,
  MatchLevel,
  OccupationItem,
  UserProfile
} from '../../api/types'
import { LEVEL_OPTIONS, LEVEL_ORDER } from '../../utils/constant'
import './index.less'

/** 拍平后的职业项：保留它属于哪一档 */
interface FlatOccupation extends OccupationItem {
  level: MatchLevel
}

/**
 * 首页 · 专业推荐
 *
 * 数据流：当前用户 → 当前专业 → 该专业的四档职业推荐。
 *
 * 首页只读当前专业：切换专业放在「个人设置」里，这里不提供改专业的入口，
 * 避免用户在浏览推荐时误把自己专业换掉。想看其他专业去「专业库」。
 */
export default function Home() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [major, setMajor] = useState<MajorDetail | null>(null)
  const [recommend, setRecommend] = useState<MajorRecommend | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  /** 相关度筛选，空串表示不筛。纯前端过滤，不重新请求接口 */
  const [matchLevel, setMatchLevel] = useState<MatchLevel | ''>('')

  const load = useCallback(async () => {
    setIsLoading(true)
    try {
      const me = await getProfile()
      setProfile(me)

      if (!me.majorId) {
        setMajor(null)
        setRecommend(null)
        return
      }

      const [detail, rec] = await Promise.all([
        getMajorDetail(me.majorId),
        getMajorOccupations(me.majorId)
      ])
      setMajor(detail)
      setRecommend(rec)
    } catch {
      // 错误提示由 request.ts 统一处理
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // ---------- 派生数据 ----------
  const flat: FlatOccupation[] = LEVEL_ORDER.flatMap((level) => {
    const group = recommend?.groups.find((g) => g.matchLevel === level)
    return (group?.occupations ?? []).map((o) => ({ ...o, level }))
  })

  const counts = LEVEL_ORDER.map(
    (level) => recommend?.groups.find((g) => g.matchLevel === level)?.occupations.length ?? 0
  )

  /** 相关度筛选后的列表。四档数字仍用全量 counts，不跟着变，避免误读成「该档只有这么点」 */
  const visible = matchLevel === '' ? flat : flat.filter((o) => o.level === matchLevel)
  const levelLabel = LEVEL_OPTIONS.find((o) => o.value === matchLevel)?.label

  // ---------- 加载态 ----------
  if (isLoading) {
    return (
      <div className="page-loading">
        <Spin size="large" />
      </div>
    )
  }

  // ---------- 未选专业 ----------
  if (!profile?.majorId) {
    return (
      <div className="card home-empty">
        <Empty description="还没有选择专业">
          <p className="text-tertiary" style={{ marginBottom: 16 }}>
            专业在「个人设置」里选择，选好后首页会按四档匹配度推荐对口职业
          </p>
          <button className="btn" onClick={() => navigate('/settings')}>
            去个人设置
          </button>
        </Empty>
      </div>
    )
  }

  return (
    <div>
      {/* ---------- hero ---------- */}
      <div className="hero">
        <div className="left">
          <div className="eyebrow">CURRENT MAJOR</div>
          <h1>{major?.name ?? profile.majorName}</h1>

          <div className="chips">
            {major?.code && <span className="chip">{major.code}</span>}
            <span className="chip b">
              {major?.category ?? '—'}
              {major?.subCategory ? ` · ${major.subCategory}` : ''}
            </span>
            {major?.degree && <span className="chip">{major.degree}</span>}
          </div>
        </div>

        <div className="nums">
          {LEVEL_ORDER.map((level, i) => (
            <div className={`num c${i + 1}`} key={level}>
              <div className="k">{level}</div>
              <div className="v">{counts[i]}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ---------- 工具条 ---------- */}
      <div className="toolbar">
        <div className="t">对口职业</div>
        <div className="r">
          <span className="lb">相关度：</span>
          <Select
            value={matchLevel}
            options={LEVEL_OPTIONS}
            onChange={setMatchLevel}
            width={104}
          />
        </div>
      </div>

      {/* ---------- 职业卡 ---------- */}
      {visible.length === 0 ? (
        <div className="card">
          <Empty
            description={
              flat.length === 0 ? '该专业暂无关联职业' : `没有${levelLabel}的职业`
            }
          />
        </div>
      ) : (
        <div className="grid3">
          {visible.map((occ) => (
            <OccupationCard
              key={occ.occupationId}
              name={occ.name}
              category={occ.category}
              barrier={occ.barrier}
              relevance={occ.relevance}
              skillCount={occ.skillCount}
              level={occ.level}
              onClick={() => navigate(`/occupations/${occ.occupationId}`)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
