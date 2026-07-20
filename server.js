import express from 'express'
import bodyParser from 'body-parser'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/)
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2]
  }
}

const app = express()
const port = Number(process.env.PORT || 5174)
const rootDir = path.dirname(fileURLToPath(import.meta.url))

app.use(bodyParser.json())

const usersKey = 'hearth-users'
const otpPrefix = 'hearth-otp-'
const bookings = []
const depositAmount = Number(process.env.BOOKING_DEPOSIT_PAISE || 25000)

function getVenueWebhook(placeId) {
  try {
    return JSON.parse(process.env.VENUE_WEBHOOK_URLS || '{}')[String(placeId)]
  } catch {
    return undefined
  }
}

function getVenueToken(placeId) {
  try {
    return JSON.parse(process.env.VENUE_TOKENS || '{}')[String(placeId)]
  } catch {
    return undefined
  }
}

function normalizeIndianMobile(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return digits
  return ''
}

async function sendBookingSms(mobile, booking) {
  const authKey = process.env.MSG91_AUTH_KEY
  const templateId = process.env.MSG91_BOOKING_TEMPLATE_ID
  const mobiles = normalizeIndianMobile(mobile)
  if (!authKey || !templateId || !mobiles) return { sent: false, reason: 'not_configured_or_no_mobile' }
  const response = await fetch('https://control.msg91.com/api/v5/flow', {
    method: 'POST',
    headers: { accept: 'application/json', authkey: authKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      template_id: templateId,
      short_url: '0',
      recipients: [{
        mobiles,
        VAR1: booking.placeName,
        VAR2: booking.date,
        VAR3: booking.time,
        VAR4: String(booking.guests),
        VAR5: booking.status === 'awaiting_venue' ? 'Awaiting confirmation' : booking.status,
      }],
    }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok || result.type === 'error') throw new Error(result.message || 'MSG91 rejected the message.')
  return { sent: true }
}

async function notifyVenue(booking) {
  if (booking.status === 'awaiting_venue') {
    try { await sendBookingSms(booking.ownerPhone, booking) } catch (error) { console.error('Unable to SMS venue:', error.message) }
  } else if (booking.status === 'confirmed' || booking.status === 'declined') {
    try { await sendBookingSms(booking.customer, booking) } catch (error) { console.error('Unable to SMS customer:', error.message) }
  }
  const url = getVenueWebhook(booking.placeId)
  if (!url) {
    console.log(`Venue notification: ${booking.placeName}, ${booking.date} ${booking.time}, ${booking.guests} guests`)
    return
  }
  try {
    await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      event: booking.status === 'awaiting_venue' ? 'booking.requested' : `booking.${booking.status}`,
      booking,
      ownerAction: { method: 'PATCH', path: `/api/venue-bookings/${booking.id}`, allowedStatuses: ['confirmed', 'declined'] },
    }) })
  } catch (error) {
    console.error('Unable to notify venue:', error.message)
  }
}

function bookingFrom(body, status, paymentStatus) {
  return {
    id: crypto.randomUUID(),
    placeId: Number(body.placeId),
    placeName: String(body.placeName || ''),
    date: String(body.date || ''),
    time: String(body.time || ''),
    guests: Number(body.guests),
    customer: String(body.customer || ''),
    ownerPhone: String(body.ownerPhone || ''),
    paymentMethod: body.paymentMethod,
    depositAmount: body.paymentMethod === 'online' ? depositAmount : 0,
    status,
    paymentStatus,
    createdAt: new Date().toISOString(),
  }
}

function validBooking(body) {
  return body && Number(body.placeId) > 0 && body.placeName && /^\d{4}-\d{2}-\d{2}$/.test(body.date) && /^\d{2}:\d{2}$/.test(body.time) && Number(body.guests) >= 1
}

function getStoredUsers(req) {
  const raw = req.app.locals[usersKey] || '[]'
  try {
    return JSON.parse(raw)
  } catch {
    return []
  }
}

function saveStoredUsers(req, users) {
  req.app.locals[usersKey] = JSON.stringify(users)
}

function normalizeIdentifier(value) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (emailRe.test(trimmed)) {
    return trimmed.toLowerCase()
  }
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  if (digits.length === 10) {
    return digits
  }
  return trimmed.toLowerCase()
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

function isValidPhone(value) {
  const digits = value.replace(/\D/g, '')
  return digits.length === 10 || (digits.length === 12 && digits.startsWith('91'))
}

app.post('/api/auth/signup', (req, res) => {
  const { identifier, password } = req.body
  const normalizedIdentifier = normalizeIdentifier(identifier)
  const users = getStoredUsers(req)

  if (!identifier || !password || password.length < 6) {
    return res.status(400).json({ success: false, error: 'Invalid signup details.' })
  }

  const isEmail = isValidEmail(identifier)
  const isPhone = isValidPhone(identifier)
  if (!isEmail && !isPhone) {
    return res.status(400).json({ success: false, error: 'Enter a valid email or phone number.' })
  }

  const existing = users.find((u) => u.identifier === normalizedIdentifier)
  if (existing) {
    return res.status(409).json({ success: false, error: 'Account already exists.' })
  }

  users.push({ identifier: normalizedIdentifier, type: isEmail ? 'email' : 'phone', password })
  saveStoredUsers(req, users)
  return res.json({ success: true, email: normalizedIdentifier })
})

app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body
  const normalizedIdentifier = normalizeIdentifier(identifier)
  const users = getStoredUsers(req)
  const existing = users.find((u) => u.identifier === normalizedIdentifier)

  if (!existing || existing.password !== password) {
    return res.status(401).json({ success: false, error: 'Invalid credentials.' })
  }

  return res.json({ success: true, email: normalizedIdentifier })
})

app.post('/api/auth/request-otp', (req, res) => {
  const { identifier } = req.body
  if (!identifier || !isValidPhone(identifier)) {
    return res.status(400).json({ success: false, error: 'Enter a valid phone number.' })
  }

  const normalizedIdentifier = normalizeIdentifier(identifier)
  const users = getStoredUsers(req)
  const existing = users.find((u) => u.identifier === normalizedIdentifier)
  if (!existing) {
    return res.status(404).json({ success: false, error: 'No account found for this phone number.' })
  }

  const code = String(Math.floor(100000 + Math.random() * 900000))
  req.app.locals[`${otpPrefix}${normalizedIdentifier}`] = code
  console.log(`OTP for ${normalizedIdentifier}: ${code}`)
  return res.json({ success: true, message: `OTP sent to +91 ${normalizedIdentifier.slice(-10)}` })
})

app.post('/api/auth/verify-otp', (req, res) => {
  const { identifier, code } = req.body
  const normalizedIdentifier = normalizeIdentifier(identifier)
  const storedCode = req.app.locals[`${otpPrefix}${normalizedIdentifier}`]

  if (!storedCode || storedCode !== code) {
    return res.status(401).json({ success: false, error: 'Incorrect OTP.' })
  }

  delete req.app.locals[`${otpPrefix}${normalizedIdentifier}`]
  return res.json({ success: true, identifier: normalizedIdentifier })
})

app.post('/api/bookings', async (req, res) => {
  if (!validBooking(req.body)) {
    return res.status(400).json({ success: false, error: 'Invalid booking details.' })
  }
  const booking = bookingFrom({ ...req.body, paymentMethod: 'venue' }, 'awaiting_venue', 'pay_at_venue')
  bookings.push(booking)
  await notifyVenue(booking)
  return res.status(201).json({ success: true, booking })
})

app.post('/api/payments/order', async (req, res) => {
  if (!validBooking(req.body)) {
    return res.status(400).json({ success: false, error: 'Invalid booking details.' })
  }
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) {
    if (process.env.PAYMENT_DEMO_MODE !== 'true') {
      return res.status(503).json({ success: false, error: 'Online payments are not configured yet. Add Razorpay keys or enable PAYMENT_DEMO_MODE.' })
    }
    const booking = bookingFrom({ ...req.body, paymentMethod: 'online' }, 'pending_payment', 'pending')
    booking.demoPayment = true
    bookings.push(booking)
    return res.status(201).json({ success: true, demo: true, bookingId: booking.id, amount: depositAmount, currency: 'INR' })
  }

  const booking = bookingFrom({ ...req.body, paymentMethod: 'online' }, 'pending_payment', 'pending')
  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: depositAmount,
        currency: 'INR',
        receipt: booking.id.slice(0, 40),
        notes: { bookingId: booking.id, placeId: String(booking.placeId), placeName: booking.placeName },
      }),
    })
    const order = await response.json()
    if (!response.ok) throw new Error(order?.error?.description || 'Unable to create payment order.')
    booking.razorpayOrderId = order.id
    bookings.push(booking)
    return res.status(201).json({ success: true, bookingId: booking.id, keyId, orderId: order.id, amount: order.amount, currency: order.currency })
  } catch (error) {
    return res.status(502).json({ success: false, error: error.message })
  }
})

app.post('/api/payments/demo-complete', async (req, res) => {
  if (process.env.PAYMENT_DEMO_MODE !== 'true') {
    return res.status(403).json({ success: false, error: 'Demo payments are disabled.' })
  }
  const booking = bookings.find((item) => item.id === req.body?.bookingId && item.demoPayment && item.status === 'pending_payment')
  if (!booking) return res.status(404).json({ success: false, error: 'Demo booking not found.' })
  booking.status = 'awaiting_venue'
  booking.paymentStatus = 'demo_paid'
  await notifyVenue(booking)
  return res.json({ success: true, demo: true, booking })
})

app.post('/api/payments/verify', async (req, res) => {
  const { bookingId, razorpay_payment_id: paymentId, razorpay_order_id: orderId, razorpay_signature: signature } = req.body || {}
  const booking = bookings.find((item) => item.id === bookingId && item.razorpayOrderId === orderId)
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!booking || !secret || !paymentId || !signature) {
    return res.status(400).json({ success: false, error: 'Invalid payment verification request.' })
  }
  const expected = crypto.createHmac('sha256', secret).update(`${booking.razorpayOrderId}|${paymentId}`).digest('hex')
  const valid = expected.length === signature.length && crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  if (!valid) {
    return res.status(400).json({ success: false, error: 'Payment verification failed.' })
  }
  booking.status = 'awaiting_venue'
  booking.paymentStatus = 'paid'
  booking.razorpayPaymentId = paymentId
  await notifyVenue(booking)
  return res.json({ success: true, booking })
})

app.get('/api/bookings/:id/status', (req, res) => {
  const booking = bookings.find((item) => item.id === req.params.id)
  if (!booking) return res.status(404).json({ success: false, error: 'Booking not found.' })
  return res.json({ success: true, status: booking.status, paymentStatus: booking.paymentStatus })
})

app.patch('/api/venue-bookings/:id', async (req, res) => {
  const booking = bookings.find((item) => item.id === req.params.id)
  if (!booking) return res.status(404).json({ success: false, error: 'Booking not found.' })
  const expectedToken = getVenueToken(booking.placeId)
  const suppliedToken = req.headers.authorization?.replace(/^Bearer\s+/i, '')
  if (!expectedToken || suppliedToken !== expectedToken) {
    return res.status(401).json({ success: false, error: 'Venue authentication failed.' })
  }
  if (!['confirmed', 'declined'].includes(req.body?.status)) {
    return res.status(400).json({ success: false, error: 'Status must be confirmed or declined.' })
  }
  if (req.body.status === 'declined' && booking.paymentStatus === 'paid') {
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET
    try {
      const refundResponse = await fetch(`https://api.razorpay.com/v1/payments/${booking.razorpayPaymentId}/refund`, {
        method: 'POST',
        headers: { Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: booking.depositAmount, notes: { bookingId: booking.id, reason: 'Venue declined table request' } }),
      })
      const refund = await refundResponse.json()
      if (!refundResponse.ok) throw new Error(refund?.error?.description || 'Refund request failed.')
      booking.paymentStatus = 'refunded'
      booking.razorpayRefundId = refund.id
    } catch (error) {
      return res.status(502).json({ success: false, error: `Could not decline until the payment is refunded: ${error.message}` })
    }
  }
  booking.status = req.body.status
  booking.venueUpdatedAt = new Date().toISOString()
  await notifyVenue(booking)
  return res.json({ success: true, booking })
})

app.get('/api/health', (_req, res) => res.json({ success: true, service: 'hearth' }))

app.use(express.static(path.join(rootDir, 'dist')))
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/')) return next()
  return res.sendFile(path.join(rootDir, 'dist', 'index.html'))
})

app.listen(port, '0.0.0.0', () => {
  console.log(`Hearth server running on port ${port}`)
})
