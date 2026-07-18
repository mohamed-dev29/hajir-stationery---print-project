import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
// Accept either VITE_SUPABASE_ANON_KEY or older/mismatched VITE_SUPABASE_PUBLISHABLE_KEY
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''

const MISSING_MSG = `Supabase environment variables are missing. Copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY).`

function makeMissingProxy(msg: string) {
	return new Proxy({}, {
		get() {
			return () => { throw new Error(msg) }
		}
	})
}

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
	console.error('VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY not set')
}

export const supabase: any = (SUPABASE_URL && SUPABASE_ANON_KEY)
	? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { realtime: { params: { eventsPerSecond: 10 } } })
	: makeMissingProxy(MISSING_MSG)
