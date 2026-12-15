# XADIK — Portfolio & Digital Product Store

Personal portfolio and digital product store built with React, Vite, Tailwind CSS, Framer Motion, Firebase Firestore + Authentication, and PayVerify BD auto-delivery.

## 1. Publishing Firestore Security Rules (`firestore.rules`)

The project includes a production-hardened `firestore.rules` file at the repository root. Publish it to your Firebase project before going live:

### Option A — Firebase Console (No CLI needed)
1. Open [Firebase Console](https://console.firebase.google.com/) and select your project.
2. Go to **Build → Firestore Database → Rules**.
3. Copy the entire contents of `firestore.rules` from this repository and paste it into the Rules editor.
4. Click **Publish**.

### Option B — Firebase CLI
```bash
firebase deploy --only firestore:rules
```

## 2. Admin Panel (`/admin`)

- The Admin panel lives at `/admin` and is **never linked** from any public page, navbar, or footer. It is code-split via `React.lazy` and marked `noindex, nofollow`.
- Authentication uses **Google Sign-In only** (`signInWithPopup`).
- Authorized owner emails are stored in Firestore at `settings/admin`:
  ```json
  {
    "ownerEmails": ["sadikrtx3060@gmail.com"]
  }
  ```
- Any signed-in Google account whose email is not in `settings/admin.ownerEmails` sees only an access-denied message + Logout button, and no Admin collections are queried.
- To add another owner email later, add it to `ownerEmails` in Firestore Console under `settings/admin`.

## 3. PayVerify Delivery Worker (`worker/xadik-delivery-worker.js`)

- Store Key (`PAYVERIFY_STORE_KEY`) and Webhook Secret (`PAYVERIFY_WEBHOOK_SECRET`) are **never** stored in the frontend or Firestore.
- Deploy (or re-deploy after updates) `worker/xadik-delivery-worker.js` to Cloudflare Workers following `worker/README.md`.
- **Server-side coupon recomputation**: `/create-session` always reads the product price and optional `couponCode` directly from Firestore, validates coupon rules (active, expiry, minAmount, maxUses), recomputes the exact discount and `amountPaisa` server-side (ignoring any client-supplied amount/discount), and `/webhook` atomically increments `coupons/{code}.usedCount` once on confirmed payment. If **Admin → অ্যালার্ট** has `newOrder` enabled with a webhook URL, `/webhook` also sends a fire-and-forget JSON POST `{ type, orderId, productName, amount, buyerPhone }`.
- Once deployed, paste the Worker URL into **Admin → PayVerify সেটিংস**, copy the read-only Webhook URL (`{deliveryWorkerUrl}/webhook`) into your PayVerify merchant dashboard, and toggle **PayVerify পেমেন্ট চালু** on.

## 4. Documented Small-Store Security Trade-Offs

Re-publish `firestore.rules` whenever collections change (`coupons`, `media`, and `settings/alerts` are included). Because buyers purchase digital products without creating accounts, `firestore.rules` makes deliberate, tightly scoped trade-offs for small-store usability:

1. **Order lookup by exact `orderId` (`allow get`)**: Anyone holding an exact `XD-######` order ID can read that single order document (needed for `/order-success/:orderId` and live status updates). Full collection listing (`allow list`) is strictly owner-only, and `allow delete` is disabled (`false`) permanently.
2. **Coupons single-doc lookup (`allow get` only)**: Buyers can validate a coupon code they type at checkout via single-document `get` (`coupons/{CODE}`), while listing all coupons (`allow list`) and all creates/deletes are strictly owner-only. Order creation verifies coupon discount math inside `firestore.rules`, and the Cloudflare Worker re-verifies it before creating a PayVerify session.
3. **Client-assisted checkout & delivery fallback transitions**: While the Cloudflare Delivery Worker handles verified PayVerify webhooks server-side, `firestore.rules` allows strictly validated `pending -> pending` (session attachment) and `pending -> paid/delivered` transitions with immutable core fields (`amount`, `couponCode`, `discountAmount`, `productId`, `buyerPhone`, `createdAt`) so checkout still completes smoothly before or alongside Worker webhook delivery.
4. **Atomic license key claim, `salesCount`, and coupon `usedCount` increment**: During client-side fallback delivery, a Firestore transaction can increment a product's `salesCount` or a coupon's `usedCount` by exactly `+1` and claim a single unused license key only when bound in the same transaction to an order transitioning to `delivered` with `deliveryInfo == key`. For high-volume or stricter high-value stores, move all `orders`/`licenseKeys`/`coupons` writes exclusively to your Worker using a Firebase Admin service account and tighten client `update` rules to `isAdmin()` only.

## 5. Development & Build

```bash
npm install
npm run dev
npm run build
```
