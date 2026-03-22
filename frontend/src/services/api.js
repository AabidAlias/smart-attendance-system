/**
 * API Service
 * Centralized axios instance with auth token injection
 */

import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
})

// Inject JWT token on every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (err) => Promise.reject(err)
)

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('admin')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login:  (data)  => api.post('/auth/login', data),
  getMe:  ()      => api.get('/auth/me'),
}

// ─── Students ─────────────────────────────────────────────────────────────────
export const studentsAPI = {
  getAll:    (params) => api.get('/students', { params }),
  getById:   (id)     => api.get(`/students/${id}`),
  create:    (form)   => api.post('/students', form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:    (id, form) => api.put(`/students/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:    (id)     => api.delete(`/students/${id}`),
  getDepts:  ()       => api.get('/students/departments'),
}

// ─── Attendance ───────────────────────────────────────────────────────────────
export const attendanceAPI = {
  getAll:        (params) => api.get('/attendance', { params }),
  getToday:      ()       => api.get('/attendance/today'),
  getStats:      ()       => api.get('/attendance/stats'),
  markManual:    (data)   => api.post('/attendance', { ...data, method: 'manual' }),
  getReport:     (sid, params) => api.get(`/attendance/report/${sid}`, { params }),
}

export default api
