import { AnalysisResult } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

/**
 * Pings the backend's /health endpoint to wake it up if it's asleep
 * (Render free tier spins down after 15 min idle, takes ~1 min to wake).
 * Call this on page load so the backend is already warm by the time
 * the user hits submit.
 */
export async function warmUpBackend(): Promise<void> {
  try {
    await fetch(`${API_URL}/health`, { method: 'GET' })
  } catch {
    // Silently ignore — this is just a best-effort warm-up ping,
    // the real request will still be attempted regardless.
  }
}

export async function analyzeIdea(idea: string): Promise<AnalysisResult> {
  // Make sure the backend is awake before firing the real request.
  // If it was already warm, this resolves almost instantly.
  await warmUpBackend()

  const response = await fetch(`${API_URL}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idea }),
  })

  const contentType = response.headers.get('content-type')

  // If Render returned its "spinning up" HTML page instead of your
  // FastAPI JSON response, content-type won't be application/json —
  // catch that before it ever reaches JSON.parse.
  if (!contentType || !contentType.includes('application/json')) {
    throw new Error(
      'Backend is still starting up. Please wait a few seconds and try again.'
    )
  }

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`Backend error ${response.status}: ${text}`)
  }

  return response.json()
}