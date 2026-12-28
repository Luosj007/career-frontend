import { useEffect, useState } from 'react'
import { App as AntdApp, Dropdown } from 'antd'
import { MenuFoldOutlined, MenuUnfoldOutlined } from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getProfile, PROFILE_UPDATED_EVENT } from '../api/auth'
import { ADMIN_STATS_CHANGED_EVENT, getAdminStats } from '../api/stats'
import {
  getMySubmissions,
  SUBMIT_OPEN_EVENT,
  SUBMISSION_CREATED_EVENT
} from '../api/submission'
import type { SubmitOpenDetail } from '../api/submission'
import type { UserProfile } from '../api/types'
import NavBadge from '../components/NavBadge'
import SubmitModal from '../components/SubmitModal'
import { ADMIN_NAV, SIDE_COLLAPSED_KEY, STUDENT_NAV } from '../utils/constant'
import type { NavItem } from '../utils/constant'
import { TopbarTitleContext } from './topbarTitle'
import './AppLayout.less'

/**
 * 全站布局：顶栏 64 + 侧栏 208 + 内容区，对齐设计稿 v3 骨架。
 *
 * 学生端和管理端共用这个布局，区别只在菜单配置。
 * 菜单项与「页面开发进度」同步——做了哪个页面才加哪一条，
 * 避免出现「能点但页面是空的」。
 */


/**
 * 登录时缓存的角色（Login 会把整个登录结果写进 localStorage）。
 *
 * 首屏 getProfile 还没回来，先用它决定菜单，
 * 否则管理端会先闪一下学生菜单再切换。
 */
function readCachedRole(): UserProfile['role'] | null {
  try {
    const raw = localStorage.getItem('user')
    if (!raw) return null
    return (JSON.parse(raw) as { role?: UserProfile['role'] }).role ?? null
  } catch {
    return null
  }
}

export default function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { message } = AntdApp.useApp()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [cachedRole] = useState(readCachedRole)

  // 提交弹窗挂在布局层：顶栏、侧栏、页面里的「重新提交」都唤起同一个实例
  const [isSubmitOpen, setIsSubmitOpen] = useState(false)
  const [submitInitial, setSubmitInitial] = useState<SubmitOpenDetail | null>(null)
  /** 管理员侧栏「未关联职业」红点数量 */
  const [orphanCount, setOrphanCount] = useState(0)
  /** 管理员侧栏「审核队列」待审核数量 */
  const [pendingReviewCount, setPendingReviewCount] = useState(0)
  /** 侧栏「我的提交」待审核数量（用户自己的提交） */
  const [myPendingCount, setMyPendingCount] = useState(0)
  /** 详情页实体名称，由详情页通过 TopbarTitleContext 写入，作顶栏面包屑二级文案 */
  const [detailTitle, setDetailTitle] = useState('')
  /** 侧栏是否收起：收起后只留图标，状态存 localStorage 刷新后保留 */
  const [isSideCollapsed, setIsSideCollapsed] = useState(
    () => localStorage.getItem(SIDE_COLLAPSED_KEY) === '1'
  )

  const toggleSide = () => {
    setIsSideCollapsed((v) => {
      localStorage.setItem(SIDE_COLLAPSED_KEY, v ? '0' : '1')
      return !v
    })
  }

  // 换页先清掉上一个详情页的名称，新详情加载完会再写入
  useEffect(() => {
    setDetailTitle('')
  }, [location.pathname])

  // 首屏拉资料顺便验证 token（401 会被 request.ts 踢回登录页）；
  // 设置页改完用户名派发事件时再重拉一次，顶栏的名字跟着换
  useEffect(() => {
    const reload = () => {
      getProfile()
        .then(setProfile)
        .catch(() => {})
    }
    reload()
    window.addEventListener(PROFILE_UPDATED_EVENT, reload)
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, reload)
  }, [])

  useEffect(() => {
    const onOpen = (e: Event) => {
      setSubmitInitial((e as CustomEvent<SubmitOpenDetail>).detail ?? null)
      setIsSubmitOpen(true)
    }
    window.addEventListener(SUBMIT_OPEN_EVENT, onOpen)
    return () => window.removeEventListener(SUBMIT_OPEN_EVENT, onOpen)
  }, [])

  /** 顶栏 / 侧栏的空白提交：先把上次带回的内容清掉 */
  const openBlankSubmit = () => {
    setSubmitInitial(null)
    setIsSubmitOpen(true)
  }

  const isAdmin = (profile?.role ?? cachedRole) === 'ADMIN'
  const nav = isAdmin ? ADMIN_NAV : STUDENT_NAV

  // 管理员侧栏角标：未关联职业数 + 待审核数；切页、关联改动或提交变化时刷新
  useEffect(() => {
    if (!isAdmin) {
      setOrphanCount(0)
      setPendingReviewCount(0)
      return
    }
    let isAlive = true
    const load = () => {
      getAdminStats()
        .then((s) => {
          if (!isAlive) return
          setOrphanCount(s.orphanOccupationCount)
          setPendingReviewCount(s.pendingCount)
        })
        .catch(() => {})
    }
    load()
    window.addEventListener(ADMIN_STATS_CHANGED_EVENT, load)
    window.addEventListener(SUBMISSION_CREATED_EVENT, load)
    return () => {
      isAlive = false
      window.removeEventListener(ADMIN_STATS_CHANGED_EVENT, load)
      window.removeEventListener(SUBMISSION_CREATED_EVENT, load)
    }
  }, [isAdmin, location.pathname])

  // 「我的提交」角标：只查自己的待审核条数；提交成功、切页或回到窗口时刷新
  useEffect(() => {
    let isAlive = true
    const load = () => {
      getMySubmissions({ page: 1, size: 1, status: 'PENDING' })
        .then((r) => {
          if (isAlive) setMyPendingCount(r.total)
        })
        .catch(() => {})
    }
    load()
    window.addEventListener(SUBMISSION_CREATED_EVENT, load)
    window.addEventListener('focus', load)
    return () => {
      isAlive = false
      window.removeEventListener(SUBMISSION_CREATED_EVENT, load)
      window.removeEventListener('focus', load)
    }
  }, [location.pathname])

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    message.success('已退出登录')
    navigate('/login', { replace: true })
  }

  /** 面包屑用全量菜单（学生 + 管理）：管理员点进学生端页面时也能找到上级名称 */
  const allNavItems = [...STUDENT_NAV, ...ADMIN_NAV].flatMap((g) => g.items)
  /** 当前匹配项：取匹配最长的 key，避免 /occupations 把 /occupations/3 也判成同级 */
  const activeKey = allNavItems
    .map((i) => i.key)
    .filter((k) => (k === '/' ? location.pathname === '/' : location.pathname.startsWith(k)))
    .sort((a, b) => b.length - a.length)[0]
  const activeLabel = allNavItems.find((i) => i.key === activeKey)?.label
  /** 详情页比菜单 key 多一段路径，例如 /occupations/3 的上一级是 /occupations */
  const isDetail = !!activeKey && location.pathname.startsWith(`${activeKey}/`)

  /** 菜单角标：静态 badge 优先，其次按菜单 key 取对应计数与提示文案 */
  const getNavBadge = (item: NavItem) => {
    const dynamic: Record<string, { count: number; label: string }> = {
      '/admin/orphans': { count: orphanCount, label: '个职业未关联专业' },
      '/admin/reviews': { count: pendingReviewCount, label: '条提交待审核' },
      '/submissions': { count: myPendingCount, label: '条提交待审核' }
    }
    const meta = dynamic[item.key]
    const count = item.badge ?? meta?.count ?? 0
    if (count <= 0) return null
    return { count, title: `${count} ${meta?.label ?? '项待处理'}` }
  }

  return (
    <div className="app-shell">
      {/* ---------- 深青书脊：品牌 + 导航 + 提交入口 ---------- */}
      <aside className={`side${isSideCollapsed ? ' collapsed' : ''}`}>
        <div className="side-brand">
          <span className="brand-logo" onClick={() => navigate('/')}>
            职<span>径</span>
          </span>
          {isAdmin && <span className="badge">管理后台</span>}
        </div>

        <nav className="side-nav">
          {nav.map((group) => (
            <div key={group.title}>
              <div className="grp">{group.title}</div>
              {group.items.map((item) => {
                const badge = getNavBadge(item)
                const Icon = item.icon
                return (
                  <div
                    key={item.key}
                    className={`nav${activeKey === item.key ? ' on' : ''}`}
                    onClick={() => navigate(item.key)}
                    title={isSideCollapsed ? item.label : undefined}
                  >
                    {Icon && <Icon className="ico" />}
                    <span className="lbl">{item.label}</span>
                    {badge && <NavBadge count={badge.count} title={badge.title} />}
                  </div>
                )
              })}
            </div>
          ))}
        </nav>

        <button className="side-cta" onClick={openBlankSubmit} title="提交补充">
          {isSideCollapsed ? '+' : '+ 提交补充'}
        </button>
      </aside>

      {/* ---------- 右侧：暖纸顶栏 + 内容 ---------- */}
      <div className="app-right">
        <header className="top">
          {/* 侧栏收起 / 展开 */}
          <button
            className="side-toggle"
            onClick={toggleSide}
            title={isSideCollapsed ? '展开侧栏' : '收起侧栏'}
            aria-label={isSideCollapsed ? '展开侧栏' : '收起侧栏'}
          >
            {isSideCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </button>

          <span className="brand-logo top-logo" onClick={() => navigate('/')}>
            职<span>径</span>
          </span>

          {/* 面包屑：首页 / 当前菜单 / 详情名称，前面的层级可点返回 */}
          <nav className="crumbs" aria-label="当前位置">
            {location.pathname === '/' ? (
              <span className="cur">首页</span>
            ) : (
              <>
                <span className="link" onClick={() => navigate('/')}>
                  首页
                </span>
                <span className="sep">/</span>
                {isDetail ? (
                  <>
                    <span className="link" onClick={() => navigate(activeKey)}>
                      {activeLabel}
                    </span>
                    <span className="sep">/</span>
                    <span className="cur">{detailTitle || '详情'}</span>
                  </>
                ) : (
                  <span className="cur">{activeLabel}</span>
                )}
              </>
            )}
          </nav>

          <div className="top-r">
            <Dropdown
              placement="bottomRight"
              menu={{
                items: [
                  { key: 'profile', label: `当前账号：${profile?.username ?? '—'}` },
                  { type: 'divider' },
                  { key: 'logout', label: '退出登录', onClick: logout }
                ]
              }}
            >
              <div className="user-box">
                <div className={`avatar${isAdmin ? ' adm' : ''}`}>
                  {(profile?.username || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="uname">{profile?.username || ''}</span>
                {/* 下拉暗示：不加这个，账号区看起来只是一行静态文字 */}
                <svg
                  className="chevn"
                  width="12"
                  height="12"
                  viewBox="0 0 12 12"
                  aria-hidden="true"
                >
                  <path
                    d="M3 4.5L6 7.5L9 4.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </Dropdown>
          </div>
        </header>

        <main className="main">
          <div className="page-inner">
            <TopbarTitleContext.Provider value={setDetailTitle}>
              <Outlet />
            </TopbarTitleContext.Provider>
          </div>
        </main>
      </div>

      <SubmitModal
        isOpen={isSubmitOpen}
        initial={submitInitial}
        onClose={() => setIsSubmitOpen(false)}
      />
    </div>
  )
}
