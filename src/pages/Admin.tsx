import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface OrderFile {
  id: string
  file_name: string
  file_url: string
  file_type: string
  paper_size?: string
  color_type?: string
  copies?: number
  double_side?: boolean
  binding?: boolean
  lamination?: boolean
}

interface Order {
  id: string
  order_number: string
  customer_name: string
  phone: string
  notes: string
  status: string
  created_at: string
  files?: OrderFile[]
}

export default function Admin() {
  const [orders, setOrders] = useState<Order[]>([])
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    fetchOrders()
    const subscription = supabase.channel('public:orders').on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
      fetchOrders()
    }).subscribe()

    return () => { subscription.unsubscribe() }
  }, [])

  async function fetchOrders() {
    const { data: ordersData } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(50)
    
    if (ordersData) {
      // fetch files for each order
      const ordersWithFiles = await Promise.all(
        ordersData.map(async (order) => {
          const { data: filesData } = await supabase.from('order_files').select('*').eq('order_id', order.id)
          return { ...order, files: filesData || [] }
        })
      )
      setOrders(ordersWithFiles)
    }
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('orders').update({ status }).eq('id', id)
    fetchOrders()
  }

  function isImage(url: string) {
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(url)
  }

  function isPdf(url: string) {
    return /\.pdf$/i.test(url)
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold">Admin Dashboard</h2>
        <div className="text-sm text-gray-600">Total Orders: {orders.length}</div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        {['received', 'printing', 'ready', 'completed'].map((s) => (
          <div key={s} className="p-4 bg-white border rounded">
            <div className="text-sm text-gray-600">{s}</div>
            <div className="text-2xl font-bold">{orders.filter(o => o.status === s).length}</div>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {orders.map(o => (
          <div key={o.id} className="border bg-white rounded p-4">
            <div 
              className="flex justify-between items-center cursor-pointer hover:bg-gray-50 p-2 -m-2"
              onClick={() => setExpandedId(expandedId === o.id ? null : o.id)}
            >
              <div>
                <div className="font-bold text-lg">{o.order_number}</div>
                <div className="text-sm text-gray-600">{o.customer_name} • {o.phone}</div>
                <div className="text-xs text-gray-500">{new Date(o.created_at).toLocaleString()}</div>
              </div>
              <select 
                value={o.status} 
                onChange={(e) => { e.stopPropagation(); updateStatus(o.id, e.target.value) }}
                className="border p-2 rounded text-sm"
              >
                <option value="received">Received</option>
                <option value="printing">Printing</option>
                <option value="ready">Ready for Pickup</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            {expandedId === o.id && (
              <div className="mt-4 pt-4 border-t space-y-4">
                {o.notes && (
                  <div>
                    <div className="text-sm font-semibold text-gray-700">Notes</div>
                    <div className="text-sm text-gray-600">{o.notes}</div>
                  </div>
                )}

                {o.files && o.files.length > 0 && (
                  <div>
                    <div className="text-sm font-semibold text-gray-700 mb-2">Files ({o.files.length})</div>
                    <div className="space-y-2">
                      {o.files.map(f => (
                        <div key={f.id} className="p-3 bg-gray-50 rounded border">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-mono text-sm break-all">{f.file_name}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                {f.paper_size && <span>📄 {f.paper_size} • </span>}
                                {f.color_type && <span>{f.color_type} • </span>}
                                {f.copies && <span>{f.copies}x • </span>}
                                {f.double_side && <span>2-sided • </span>}
                                {f.binding && <span>Binding • </span>}
                                {f.lamination && <span>Lamination</span>}
                              </div>
                            </div>
                            <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 text-sm ml-2 whitespace-nowrap">
                              {isImage(f.file_url) || isPdf(f.file_url) ? 'Preview' : 'Download'}
                            </a>
                          </div>
                          
                          {isImage(f.file_url) && (
                            <img src={f.file_url} alt={f.file_name} className="mt-2 max-h-48 max-w-xs rounded border" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
