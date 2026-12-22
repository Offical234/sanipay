# SaniPay Production Deployment Checklist

## 1. Environment Variables (`.env`)
Copy `.env.example` to `.env` (never commit `.env`) and configure:

- **Runtime & DB**:
  - `NODE_ENV=production` (disables in-memory DB fallback and enforces strict CORS)
  - `DATABASE_URL=postgresql://<user>:<password>@<host>:5432/<db>?schema=public`
  - `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD`
- **Security**:
  - `JWT_ACCESS_SECRET` (32+ random characters)
  - `JWT_REFRESH_SECRET` (32+ random characters)
  - `ENCRYPTION_KEY` (32-byte hex string)
  - `CORS_ORIGINS=https://<your-vercel-admin-domain>` (comma-separated)
- **Payments**:
  - `DEFAULT_PAYMENT_GATEWAY=paystack` (or `flutterwave`)
  - `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_SECRET_KEY`
  - `FLUTTERWAVE_PUBLIC_KEY`, `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_ENCRYPTION_KEY`, `FLUTTERWAVE_WEBHOOK_SECRET`
  - Optional (live Kuda virtual accounts): `KUDA_BASE_URL`, `KUDA_EMAIL`, `KUDA_API_KEY`
- **VTU Providers**:
  - `DEFAULT_VTU_PROVIDER=vtpass` (or `clubkonnect`)
  - `VTPASS_API_KEY`, `VTPASS_SECRET_KEY`, `VTPASS_PUBLIC_KEY` (or `CLUBKONNECT_USER_ID`, `CLUBKONNECT_API_KEY`)

## 2. Database & Backend
With Docker Compose:
```bash
npm run docker:up
```
`backend/docker-entrypoint.sh` automatically applies the Prisma schema (`prisma db push`), seeds initial networks/plans/accounts, and starts the API on port `3000`.

Without Docker:
```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:migrate
npm --prefix backend run prisma:seed
npm --prefix backend run build
npm --prefix backend run start:prod
```

## 3. Webhook URLs
Register these endpoints in your payment provider dashboards:
- **Paystack**: `https://<your-backend-domain>/api/v1/payments/webhooks/paystack`
- **Flutterwave**: `https://<your-backend-domain>/api/v1/payments/webhooks/flutterwave`

## 4. Admin Dashboard (Vercel)
- Set `NEXT_PUBLIC_API_URL=https://<your-backend-domain>/api/v1` in Vercel.
- Ensure the Vercel domain is included in the backend's `CORS_ORIGINS`.
- Sign in at `/login` and **immediately rotate the default seeded `admin@sanipay.ng` password**.

## 5. Mobile App (Expo / EAS)
- Update `EXPO_PUBLIC_API_URL` in `mobile/eas.json` (`preview` and `production` profiles) to `https://<your-backend-domain>/api/v1`.
- Build release binaries:
  ```bash
  cd mobile
  npx eas build --platform android --profile preview      # Internal APK
  npx eas build --platform android --profile production   # Play Store AAB
  npx eas build --platform ios --profile production       # App Store IPA
  ```

## 6. Post-Deploy Smoke Check
1. `GET https://<your-backend-domain>/api/v1/health` returns `status: "ok"`.
2. Log in to Admin Dashboard `/login` and confirm `/overview` loads.
3. Log in on Mobile, confirm Dedicated Virtual Account (Wema / Paystack-Titan / Kuda) displays, and test one small funding/VTU transaction.
