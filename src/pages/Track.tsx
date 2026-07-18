import React, { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Track() {
  const [orderNumber, setOrderNumber] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault()
    const { data, error } = await supabase.from('orders').select('status').eq('order_number', orderNumber).maybeSingle()
    if (error) {
      setStatus('Error')
    } else if (!data) {
      setStatus('Not found')
    } else {
      setStatus(data.status)
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Track Order</h2>
      <form onSubmit={handleCheck} className="space-y-2">
        <input value={orderNumber} onChange={e => setOrderNumber(e.target.value)} className="border p-2 w-full" placeholder="PRT-2026-00001" />
        <button className="bg-blue-600 text-white px-4 py-2 rounded">Check Status</button>
      </form>
      {status && <div className="mt-4">Order Status: <strong>{status}</strong></div>}
    </div>
  )
}
