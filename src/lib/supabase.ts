import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey, {
      global: {
        fetch: async (input, init) => {
          const controller = new AbortController()
          const timeoutId = window.setTimeout(() => controller.abort(), 12000)
          const callerSignal = init?.signal
          const abortFromCaller = () => controller.abort(callerSignal?.reason)

          if (callerSignal?.aborted) abortFromCaller()
          else callerSignal?.addEventListener('abort', abortFromCaller, { once: true })

          try {
            return await fetch(input, { ...init, signal: controller.signal })
          } finally {
            window.clearTimeout(timeoutId)
            callerSignal?.removeEventListener('abort', abortFromCaller)
          }
        },
      },
    })
  : null

export const supabaseIsConfigured = supabase !== null
