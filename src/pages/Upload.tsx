import React, { useState } from 'react'
import { getDeviceId } from '../lib/device'
import { supabase } from '../lib/supabase'

export default function Upload() {
  const [files, setFiles] = useState<File[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [paperSize, setPaperSize] = useState('A4')
  const [color, setColor] = useState('color')
  const [side, setSide] = useState('single')
  const [copies, setCopies] = useState(1)
  const [binding, setBinding] = useState(false)
  const [lamination, setLamination] = useState(false)
  const [status, setStatus] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setStatus('Uploading...')
    const deviceId = getDeviceId()

    // generate order number (client side temporary, server should ensure uniqueness)
    const orderNumber = `PRT-${new Date().getFullYear()}-${Math.floor(Math.random() * 90000) + 10000}`

    try {
      // insert order
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert([{ order_number: orderNumber, device_id: deviceId, customer_name: name, phone, notes }])
        .select('*')
        .single()

      if (orderError || !orderData) throw orderError || new Error('Order creation failed')

      // upload files
      for (const f of files) {
        const path = `${orderNumber}/${f.name}`
        const { error: upErr } = await supabase.storage.from('printing-files').upload(path, f, { cacheControl: '3600' })
        if (upErr) {
          throw new Error(`Storage upload failed: ${upErr.message} (bucket 'printing-files' may not exist)`)
        }
        const { data: pubData } = supabase.storage.from('printing-files').getPublicUrl(path)
        const fileUrl = pubData?.publicUrl || path
        await supabase.from('order_files').insert([{ 
          order_id: orderData.id, 
          file_name: f.name, 
          file_url: fileUrl, 
          file_type: f.type,
          paper_size: paperSize,
          color_type: color,
          double_side: side === 'double',
          copies
        }])
      }

      setStatus(`Order Submitted\nOrder Number:\n${orderNumber}`)
    } catch (err: any) {
      console.error(err)
      // detect missing table error from PostgREST/Supabase
      const code = err?.code || err?.error?.code || (Array.isArray(err) && err[0]?.code)
      const message = err?.message || err?.error?.message || (Array.isArray(err) && err[0]?.message) || String(err)
      if (code === 'PGRST205' || /Could not find the table/.test(message)) {
        setStatus(
          'Database table `public.orders` not found. Run the SQL migration in supabase/migrations/001_init.sql (see README) and create the `printing-files` storage bucket.'
        )
      } else if (/bucket/.test(message) || /Storage upload failed/.test(message)) {
        setStatus(
          'Storage bucket `printing-files` not found or not public.\nSteps:\n1. Supabase Dashboard → Storage\n2. Create bucket: name=printing-files, visibility=PUBLIC\n3. Restart dev server'
        )
      } else if (code === '42501' || /row-level security/.test(message)) {
        setStatus(
          'RLS policy error. Re-run the migration SQL to update policies. See supabase/migrations/001_init.sql and README.'
        )
      } else {
        setStatus(`Error: ${message}`)
      }
    }
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold mb-4">Upload Printing Order</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm">Name</label>
          <input value={name} onChange={e => setName(e.target.value)} className="border p-2 w-full" />
        </div>
        <div>
          <label className="block text-sm">Phone</label>
          <input value={phone} onChange={e => setPhone(e.target.value)} className="border p-2 w-full" />
        </div>
        <div>
          <label className="block text-sm">Files</label>
          <input type="file" multiple onChange={e => setFiles(Array.from(e.target.files || []))} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm">Paper Size</label>
            <select value={paperSize} onChange={e => setPaperSize(e.target.value)} className="border p-2 w-full">
              <option>A4</option>
              <option>A3</option>
              <option>Custom</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Color</label>
            <select value={color} onChange={e => setColor(e.target.value)} className="border p-2 w-full">
              <option value="bw">Black & White</option>
              <option value="color">Color</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm">Side</label>
            <select value={side} onChange={e => setSide(e.target.value)} className="border p-2 w-full">
              <option value="single">Single side</option>
              <option value="double">Double side</option>
            </select>
          </div>
          <div>
            <label className="block text-sm">Copies</label>
            <input type="number" value={copies} onChange={e => setCopies(Number(e.target.value))} className="border p-2 w-full" min={1} />
          </div>
          <div className="flex items-end">
            <label className="inline-flex items-center">
              <input type="checkbox" checked={binding} onChange={e => setBinding(e.target.checked)} className="mr-2" /> Binding
            </label>
            <label className="inline-flex items-center ml-4">
              <input type="checkbox" checked={lamination} onChange={e => setLamination(e.target.checked)} className="mr-2" /> Lamination
            </label>
          </div>
        </div>
        <div>
          <label className="block text-sm">Notes</label>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} className="border p-2 w-full" />
        </div>
        <div>
          <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded">Submit Order</button>
        </div>
      </form>
      {status && <pre className="mt-4 p-4 bg-green-50 border">{status}</pre>}
    </div>
  )
}
