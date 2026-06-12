// ──────────────────────────────────────────────────────────────────
// CyberWatch API Client
// ──────────────────────────────────────────────────────────────────

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios'
import type {
  ThreatArticle, CVEEntry, IOCEntry, ScamReport, User,
  DashboardStats, ThreatsByType, IndustryRisk, CountryStat,
  FeedSourceStatus, AuditLog, ModerationItem,
  ApiResponse, PaginatedResponse, SearchFilters,
} from '@/types'

// ── Axios Instance ────────────────────────────────────────────────

const api: AxiosInstance = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + '/api/v1',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
})

// Request interceptor — attach access token
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('cw_access_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Response interceptor — handle token refresh
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config as AxiosRequestConfig & { _retry?: boolean }
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true
      try {
        const { data } = await api.post('/auth/refresh')
        localStorage.setItem('cw_access_token', data.accessToken)
        api.defaults.headers.common.Authorization = `Bearer ${data.accessToken}`
        return api(original)
      } catch {
        localStorage.removeItem('cw_access_token')
        window.location.href = '/auth/login'
      }
    }
    return Promise.reject(err)
  }
)

// ── Helper to build query string ──────────────────────────────────

function buildParams(filters: SearchFilters): URLSearchParams {
  const p = new URLSearchParams()
  Object.entries(filters).forEach(([k, v]) => {
    if (v === undefined || v === null) return
    if (Array.isArray(v)) v.forEach((i) => p.append(k, String(i)))
    else p.set(k, String(v))
  })
  return p
}

// ── Dashboard ─────────────────────────────────────────────────────

export const dashboardApi = {
  getStats: () =>
    api.get<ApiResponse<DashboardStats>>('/dashboard/stats').then((r) => r.data.data),

  getThreatsByType: (period: '24h' | '7d' | '30d' = '7d') =>
    api.get<ApiResponse<ThreatsByType[]>>(`/dashboard/threats-by-type?period=${period}`).then((r) => r.data.data),

  getIndustryRisk: (country: string = 'IN') =>
    api.get<ApiResponse<IndustryRisk[]>>(`/dashboard/industry-risk?country=${country}`).then((r) => r.data.data),

  getCountryStats: () =>
    api.get<ApiResponse<CountryStat[]>>('/dashboard/country-stats').then((r) => r.data.data),

  getAttackTimeline: (period: '24h' | '7d' | '30d' = '24h') =>
    api.get(`/dashboard/attack-timeline?period=${period}`).then((r) => r.data.data),
}

// ── Threats ───────────────────────────────────────────────────────

export const threatsApi = {
  getAll: (filters?: SearchFilters) =>
    api.get<PaginatedResponse<ThreatArticle>>(
      `/threats?${filters ? buildParams(filters) : ''}`
    ).then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<ThreatArticle>>(`/threats/${id}`).then((r) => r.data.data),

  getLive: (limit = 20) =>
    api.get<ApiResponse<ThreatArticle[]>>(`/threats/live?limit=${limit}`).then((r) => r.data.data),

  getIndia: (filters?: SearchFilters) =>
    api.get<PaginatedResponse<ThreatArticle>>(
      `/threats/india?${filters ? buildParams(filters) : ''}`
    ).then((r) => r.data),

  submit: (payload: Partial<ThreatArticle>) =>
    api.post<ApiResponse<ThreatArticle>>('/threats', payload).then((r) => r.data.data),

  upvote: (id: string) =>
    api.post(`/threats/${id}/upvote`).then((r) => r.data),

  report: (id: string, reason: string) =>
    api.post(`/threats/${id}/report`, { reason }).then((r) => r.data),

  search: (q: string, filters?: SearchFilters) =>
    api.get<PaginatedResponse<ThreatArticle>>(
      `/threats/search?q=${encodeURIComponent(q)}&${filters ? buildParams(filters) : ''}`
    ).then((r) => r.data),
}

// ── CVEs ──────────────────────────────────────────────────────────

export const cveApi = {
  getAll: (filters?: Partial<SearchFilters>) =>
    api.get<PaginatedResponse<CVEEntry>>(
      `/cve?${filters ? buildParams(filters as SearchFilters) : ''}`
    ).then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<CVEEntry>>(`/cve/${id}`).then((r) => r.data.data),

  getLatest: (limit = 10) =>
    api.get<ApiResponse<CVEEntry[]>>(`/cve/latest?limit=${limit}`).then((r) => r.data.data),

  getKEV: (page = 1) =>
    api.get<PaginatedResponse<CVEEntry>>(`/cve/kev?page=${page}`).then((r) => r.data),

  getIndiaImpact: () =>
    api.get<ApiResponse<CVEEntry[]>>('/cve/india-impact').then((r) => r.data.data),

  search: (q: string) =>
    api.get<PaginatedResponse<CVEEntry>>(`/cve/search?q=${encodeURIComponent(q)}`).then((r) => r.data),
}

// ── IOC Explorer ──────────────────────────────────────────────────

export const iocApi = {
  lookup: (value: string) =>
    api.get<ApiResponse<IOCEntry>>(`/ioc/lookup?value=${encodeURIComponent(value)}`).then((r) => r.data.data),

  getLatest: (limit = 50) =>
    api.get<ApiResponse<IOCEntry[]>>(`/ioc/latest?limit=${limit}`).then((r) => r.data.data),

  submit: (ioc: Partial<IOCEntry>) =>
    api.post<ApiResponse<IOCEntry>>('/ioc', ioc).then((r) => r.data.data),

  bulkLookup: (values: string[]) =>
    api.post<ApiResponse<IOCEntry[]>>('/ioc/bulk', { values }).then((r) => r.data.data),
}

// ── Scams ─────────────────────────────────────────────────────────

export const scamsApi = {
  getAll: (filters?: Partial<SearchFilters>) =>
    api.get<PaginatedResponse<ScamReport>>(
      `/scams?${filters ? buildParams(filters as SearchFilters) : ''}`
    ).then((r) => r.data),

  getIndia: (page = 1) =>
    api.get<PaginatedResponse<ScamReport>>(`/scams/india?page=${page}`).then((r) => r.data),

  getLatestAlerts: () =>
    api.get<ApiResponse<ScamReport[]>>('/scams/alerts').then((r) => r.data.data),

  submit: (report: Partial<ScamReport>) =>
    api.post<ApiResponse<ScamReport>>('/scams', report).then((r) => r.data.data),
}

// ── Feeds ─────────────────────────────────────────────────────────

export const feedsApi = {
  getStatus: () =>
    api.get<ApiResponse<FeedSourceStatus[]>>('/feeds/status').then((r) => r.data.data),

  triggerRefresh: (feedId: string) =>
    api.post(`/feeds/${feedId}/refresh`).then((r) => r.data),

  getTicker: () =>
    api.get<ApiResponse<string[]>>('/feeds/ticker').then((r) => r.data.data),
}

// ── Auth ──────────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string, mfaCode?: string) =>
    api.post('/auth/login', { email, password, mfaCode }).then((r) => r.data),

  register: (firstName: string, email: string, password: string) =>
    api.post('/auth/register', { firstName, email, password }).then((r) => r.data),

  logout: () =>
    api.post('/auth/logout').then((r) => r.data),

  refresh: () =>
    api.post('/auth/refresh').then((r) => r.data),

  me: () =>
    api.get<ApiResponse<User>>('/auth/me').then((r) => r.data.data),

  enableMfa: () =>
    api.post('/auth/mfa/enable').then((r) => r.data),

  verifyMfa: (code: string) =>
    api.post('/auth/mfa/verify', { code }).then((r) => r.data),

  forgotPassword: (email: string) =>
    api.post('/auth/forgot-password', { email }).then((r) => r.data),

  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }).then((r) => r.data),
}

// ── Admin ─────────────────────────────────────────────────────────

export const adminApi = {
  getAuditLogs: (page = 1, limit = 50) =>
    api.get<PaginatedResponse<AuditLog>>(`/admin/audit-logs?page=${page}&limit=${limit}`).then((r) => r.data),

  getModerationQueue: (status = 'pending') =>
    api.get<PaginatedResponse<ModerationItem>>(`/admin/moderation?status=${status}`).then((r) => r.data),

  approveItem: (id: string) =>
    api.post(`/admin/moderation/${id}/approve`).then((r) => r.data),

  rejectItem: (id: string, reason: string) =>
    api.post(`/admin/moderation/${id}/reject`, { reason }).then((r) => r.data),

  banUser: (userId: string, reason: string) =>
    api.post(`/admin/users/${userId}/ban`, { reason }).then((r) => r.data),

  suspendUser: (userId: string, hours: number) =>
    api.post(`/admin/users/${userId}/suspend`, { hours }).then((r) => r.data),

  getUsers: (page = 1) =>
    api.get<PaginatedResponse<User>>(`/admin/users?page=${page}`).then((r) => r.data),

  getSystemStats: () =>
    api.get('/admin/system-stats').then((r) => r.data.data),
}

export default api
