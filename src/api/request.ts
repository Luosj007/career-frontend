import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios'
import { message } from 'antd'
import type { ApiResult } from './types'

/**
 * 统一的请求封装。
 *
 * baseURL 是 '/api'，靠 vite.config.ts 里的 proxy 转发到后端 8080。
 * 前端代码里只写 request.get('/majors')，不写域名和端口。
 *
 * 拦截器做了两件事：
 *   1. 请求：自动带 Authorization: Bearer <token>
 *   2. 响应：code === 200 时把外壳拆掉，直接把 data 交给调用方
 *
 * 所以页面里的写法是：
 *   const me = await request.get<UserProfile>('/users/me')
 *   me 的类型就是 UserProfile，不是 AxiosResponse
 */

const instance = axios.create({
  baseURL: '/api',
  timeout: 15000
})

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

instance.interceptors.response.use(
  (res: AxiosResponse<ApiResult<unknown>>) => {
    const body = res.data

    if (body.code === 200) {
      // 拆掉 { code, message, data } 外壳，调用方直接拿 data
      return body.data as never
    }

    // 登录过期：清掉本地信息，回登录页
    if (body.code === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
      return Promise.reject(body)
    }

    message.error(body.message || '请求失败')
    return Promise.reject(body)
  },
  (err) => {
    // 网络层错误（后端没启动、端口不对、超时）
    const isOffline = !err.response
    message.error(
      isOffline ? '无法连接到服务器，请确认后端已启动（8080）' : '请求出错，请稍后再试'
    )
    return Promise.reject(err)
  }
)

/**
 * 拦截器已经把返回类型从 ApiResult<T> 改成了 T，
 * 但 axios 的类型定义不知道这件事，所以这里重新声明一遍。
 */
interface Request {
  get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
  post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>
  delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T>
}

export default instance as unknown as Request
