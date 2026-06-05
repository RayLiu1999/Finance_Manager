import axios from 'axios'
import type { AxiosInstance, AxiosResponse } from 'axios'
import type { ErrorResponse } from './types'

const client: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor — attach auth headers in future phases
client.interceptors.request.use(
  config => config,
  error => Promise.reject(error),
)

// Response interceptor — normalise error shape
client.interceptors.response.use(
  (response: AxiosResponse) => response,
  error => {
    const apiError: ErrorResponse = error.response?.data ?? {
      error: { code: 'NETWORK_ERROR', message: '網路錯誤，請稍後再試' },
    }
    return Promise.reject(apiError)
  },
)

export default client
