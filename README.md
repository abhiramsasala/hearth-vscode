# Hearth – VS Code Version

This is a completely independent React + TypeScript + Vite project. It does not connect to Lovable.

## Run on Mac / VS Code

1. Install Node.js 20 or newer.
2. Open this folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

```bash
npm install
npm run dev:all
```

5. Open the local URL shown in the terminal, normally http://localhost:5173

> `npm run dev:all` starts both:
> - frontend app on `http://localhost:5173`
> - auth backend on `http://localhost:5174`

If you want to run only one service separately:

```bash
npm run dev:server   # auth backend only
npm run dev:client   # frontend only
```

## Always-on local service

This Mac is configured to serve the production build at http://localhost:5173 using the `com.hearth.local` LaunchAgent. It starts automatically at login and restarts if the server exits.

After changing the source, deploy the updated version with:

```bash
npm run service:deploy
launchctl kickstart -k gui/$(id -u)/com.hearth.local
```

## Auth and login

- Sign up with an email address or a 10-digit phone number.
- Log in with email/password or phone number OTP.
- The auth backend is a local development stub at `/api/auth`.

## Included features

- Responsive Hearth home page
- Café, restaurant and pub categories
- Search and category filters
- Place cards and favourites
- Place details modal
- Table reservation form
- Booking confirmation
- Simple Hearth Assistant
- My Bookings panel

Data is currently local demo data. No Supabase or external backend is required.

## Booking payments and venue notifications

Copy `.env.example` to `.env` and add Razorpay Test Mode credentials to enable optional online booking payments. The server creates Razorpay orders and verifies checkout signatures; secrets are never sent to the browser. Customers can also send a booking request without online payment and pay at the venue.

Set `VENUE_WEBHOOK_URLS` to a JSON object keyed by venue ID to forward confirmed bookings to each venue. If no URL is configured, the development server logs the notification. Use authenticated HTTPS endpoints before production deployment.

After payment verification, the booking is marked `awaiting_venue` and the matching venue webhook receives a `booking.requested` event. The venue accepts or declines it with `PATCH /api/venue-bookings/:bookingId`, an `Authorization: Bearer <venue token>` header, and `{ "status": "confirmed" }` or `{ "status": "declined" }`. Configure per-venue secrets in `VENUE_TOKENS`. Customers see the latest owner decision in **My bookings**.

MSG91 SMS notifications use the server-only `MSG91_AUTH_KEY` and `MSG91_BOOKING_TEMPLATE_ID`. The approved flow must define `VAR1` through `VAR5` as venue, date, time, guests and status. Booking requests are sent to the venue phone; confirmations or declines are sent to customers who signed in with a phone number. Indian SMS delivery requires an approved DLT template.

## Public deployment

The repository includes `render.yaml` for a full-stack Render deployment. Render builds with `npm ci --include=dev && npm run build` so TypeScript and React types are available, then starts the Express server on its assigned `PORT`. Demo payment mode is enabled by default; configure Razorpay and MSG91 secrets in the Render dashboard before switching to real payments and messaging.

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/abhiramsasala/hearth-diner)

After the first successful deployment, the public website is available at https://hearth-dinner.onrender.com.
