import request from './request'
import { CACHE_TTL } from '../utils/constant'
import { cached, clearCache } from '../utils/cache'
import type { LoginParams, LoginResult, UserProfile } from './types'

/**
 * 登录。返回 token 和基本信息。
 *
 * 无论成功失败都清一次缓存：成功后不能让上一个账号的资料残留在内存里，
 * 失败后重登也一样。
 */
export async function login(data: LoginParams) {
  try {
    return await request.post<LoginResult>('/auth/login', data)
  } finally {
    clearCache()
  }
}

/** 当前登录人资料。比登录返回多了 majorId / majorName */
export function getProfile() {
  return cached('me', CACHE_TTL.PROFILE, () => request.get<UserProfile>('/users/me'))
}

/** 切换当前专业：成功后清掉资料缓存，首页再进来会重新拉 */
export async function updateMajor(majorId: number) {
  const me = await request.put<UserProfile>('/users/me/major', { majorId })
  clearCache('me')
  return me
}

/**
 * 资料变更事件：改完用户名后顶栏要立刻换名。
 *
 * 顶栏的 profile 只在布局挂载时拉一次，设置页改了它不知道；
 * 用事件通知它重拉，比整页刷新温和。
 */
export const PROFILE_UPDATED_EVENT = 'profile:updated'

/**
 * 改用户名。账号名属于登录凭据，所以要求带当前密码二次确认。
 * 成功后清资料缓存并通知顶栏重拉。
 */
export async function updateUsername(username: string, password: string) {
  const me = await request.put<UserProfile>('/users/me/username', { username, password })
  clearCache('me')
  window.dispatchEvent(new Event(PROFILE_UPDATED_EVENT))
  return me
}

/**
 * 改密码。JWT 无状态，后端没法让旧 token 失效，
 * 所以「改完强制退出」由调用方清 token 回登录页来完成。
 */
export function updatePassword(oldPassword: string, newPassword: string) {
  return request.put<void>('/users/me/password', { oldPassword, newPassword })
}
