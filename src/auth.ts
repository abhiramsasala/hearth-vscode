type User = {
  identifier: string
  type: 'email' | 'phone'
  password: string
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function getPhoneDigits(value: string) {
  return value.replace(/\D/g, '')
}

export function isValidPhone(value: string) {
  const digits = getPhoneDigits(value)
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'))
}

export function normalizeIdentifier(value: string) {
  const trimmed = value.trim()
  if (isValidEmail(trimmed)) {
    return trimmed.toLowerCase()
  }

  const phoneDigits = getPhoneDigits(trimmed)
  if (phoneDigits.length === 12 && phoneDigits.startsWith('91')) {
    return phoneDigits.slice(2)
  }
  if (phoneDigits.length === 10) {
    return phoneDigits
  }

  return trimmed.toLowerCase()
}

export function getActiveUser() {
  return localStorage.getItem('hearth-user') ?? ''
}

export function setActiveUser(identifier: string) {
  localStorage.setItem('hearth-user', identifier)
}

export function signOut() {
  localStorage.removeItem('hearth-user')
}

async function postJson(path: string, body: unknown) {
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!response.ok) {
      const contentType = response.headers.get('content-type') ?? ''
      if (contentType.includes('application/json')) {
        const payload = await response.json() as { error?: string }
        return { success: false, error: payload.error ?? 'Server error' }
      }

      return { success: false, error: 'Server error. Please try again.' }
    }

    return (await response.json()) as any
  } catch (error) {
    return { success: false, error: 'Unable to reach auth server.' }
  }
}

export async function authenticateUser(identifier: string, password: string, isSignUp: boolean) {
  const path = isSignUp ? '/api/auth/signup' : '/api/auth/login'
  return await postJson(path, { identifier, password })
}

export async function requestOtp(identifier: string) {
  return await postJson('/api/auth/request-otp', { identifier })
}

export async function verifyOtp(identifier: string, code: string) {
  return await postJson('/api/auth/verify-otp', { identifier, code })
}
