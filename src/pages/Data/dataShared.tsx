// Shared helpers for the 数据中心 tabs.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Alert, Empty, Spin } from 'antd'
import { apiClient } from '../../api/client'

export const pct = (v?: number | null) => (v === null || v === undefined ? '—' : `${(v * 100).toFixed(1)}%`)

export function useData<T>(path: string, params: Record<string, unknown>) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const key = JSON.stringify(params)
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setData((await apiClient.get<T>(path, { params: JSON.parse(key) })).data) }
    catch { setError('加载失败') }
    finally { setLoading(false) }
  }, [path, key])
  useEffect(() => { void load() }, [load])
  return { data, loading, error }
}

export function Block({ loading, error, empty, children }: { loading: boolean; error: string; empty?: boolean; children: ReactNode }) {
  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><Spin /></div>
  if (error) return <Alert type="error" message={error} />
  if (empty) return <Empty description="还没有数据（用户同意收集使用数据后才开始记录）" />
  return <>{children}</>
}

