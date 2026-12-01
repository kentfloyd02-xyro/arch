

In the project folder, open a second PowerShell terminal and run:

```powershell
Copy-Item .env.example .env
```

Add your Gemini API key to `.env` as `GEMINI_API_KEY=your_key_here`, then start the server:

```powershell
npm.cmd run ai:server
```

## SmartChain Core integration

Products and customer orders use the SmartChain Core API through the
same-origin `/api/core` proxy. Set `SMARTCHAIN_CORE_TOKEN` in the Vercel
environment (and `.env` for local Vite development). Never use a `VITE_`
variable for this token: the partner credential must remain server-side.

Before production, put the `/api/core` function behind the application's
existing authenticated-session middleware and derive the stable account ID
for `external_customer_id` from that session. The Core proxy now verifies the gateway bearer token with
`/auth/me` and injects that stable account ID for order reads and creates;
it discards an owner ID supplied by the browser. This prevents one account's
dashboard from showing another account's orders.

Core supports the publishable catalog, submitting and reading a customer's
orders, early cancellation requests, and line-level return requests.
Catalog/inventory administration, order-status changes, and return approval
remain in SmartChain and are intentionally not sent by this app.

## OTP email delivery

Set `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `OTP_SIGNING_SECRET` in the
Vercel environment. The Resend key and signing secret are server-side only.
`RESEND_FROM_EMAIL` must use a Resend-verified sending domain. Use either
`Archon Nell <noreply@updates.archonnellincorporated.com>` or the bare verified
domain `updates.archonnellincorporated.com` (which is converted to that sender).
Login and new
account flows use `/api/otp-send` and `/api/otp-verify`; the verification
challenge is stored in a signed HTTP-only cookie and expires after 10 minutes.
If `/api/otp-send` returns 502, the response now includes Resend's reason;
the usual causes are an invalid API key or a sender address whose domain has
not been verified in the Resend dashboard.

