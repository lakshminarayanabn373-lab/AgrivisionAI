import axios from 'axios'

export const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1', withCredentials: true, headers: { 'Content-Type': 'application/json' } })
api.interceptors.response.use((response) => response, (error) => {
  const message = error.response?.data?.message || 'Something went wrong. Please try again.'
  return Promise.reject(new Error(message))
})
