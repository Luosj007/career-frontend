import type { ReactElement } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import Login from '../Login'
import AppLayout from '../layouts/AppLayout'
import Overview from '../admin/Overview'
import Reviews from '../admin/Reviews'
import ReviewDetail from '../admin/Reviews/Detail'
import Logs from '../admin/Logs'
import Majors from '../admin/Majors'
import AdminOccupations from '../admin/Occupations'
import AdminSkills from '../admin/Skills'
import Links from '../admin/Links'
import Orphans from '../admin/Orphans'
import Home from '../student/Home'
import Occupations from '../student/Occupations'
import OccupationDetailPage from '../student/Occupations/Detail'
import MajorLibrary from '../student/Majors'
import MajorDetailPage from '../student/Majors/Detail'
import Settings from '../student/Settings'
import Skills from '../student/Skills'
import Submissions from '../student/Submissions'

/** 路由守卫：没有 token 的一律回登录页 */
function RequireAuth({ children }: { children: ReactElement }) {
  const token = localStorage.getItem('token')
  return token ? children : <Navigate to="/login" replace />
}

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Home />} />

          {/* 学生端 */}
          <Route path="occupations" element={<Occupations />} />
          <Route path="occupations/:id" element={<OccupationDetailPage />} />
          <Route path="skills" element={<Skills />} />
          <Route path="submissions" element={<Submissions />} />
          <Route path="settings" element={<Settings />} />
          <Route path="majors" element={<MajorLibrary />} />
          <Route path="majors/:id" element={<MajorDetailPage />} />

          {/* 管理端 */}
          <Route path="admin" element={<Overview />} />
          <Route path="admin/reviews" element={<Reviews />} />
          <Route path="admin/reviews/:id" element={<ReviewDetail />} />
          <Route path="admin/logs" element={<Logs />} />
          <Route path="admin/majors" element={<Majors />} />
          <Route path="admin/occupations" element={<AdminOccupations />} />
          <Route path="admin/skills" element={<AdminSkills />} />
          <Route path="admin/links" element={<Links />} />
          <Route path="admin/orphans" element={<Orphans />} />
        </Route>

        {/* 未匹配的路径回首页 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
