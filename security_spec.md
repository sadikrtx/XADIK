# Security Specification — Sadik Portfolio (`settings/site`, `projects`, `messages`)

## 1. Data Invariants
1. **Singleton Site Settings**: Only `/settings/site` may be read or written under `/settings/{docId}`. Arbitrary document IDs are denied.
2. **Seed-Once & Non-Destructive Backfill Protection**: Existing `/settings/site` and `/projects/{slug}` documents can NEVER be overwritten by unauthenticated clients. First-run seeding is strictly locked to exact seed records on `create` only.
3. **Portfolio Projects Visibility & Integrity**:
   - `list` on `/projects` is restricted to `resource.data.active == true || isBootstrappedAdmin()`, preventing public scraping of hidden/draft projects.
   - `get` on `/projects/{projectId}` validates `isValidId(projectId)` so seed existence checks never fail when a seeded project is marked `active: false`.
   - `update` and `delete` on `/projects/{projectId}` require `isAdmin()`, preserve immutable `slug`, and enforce strict key allowlists and bounded array/string limits.
4. **Contact Messages PII Isolation**: `/messages/{messageId}` is create-only for public visitors (strict schema, BD phone regex, `status == 'unread'`, `createdAt == request.time`) and readable/manageable exclusively by verified admins.
5. **Admin Registry Isolation**: `/admins/{userId}` is never writable by unauthenticated or non-admin clients.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on Project Create**: Valid `PortfolioProject` + extra key `featuredHack: true`. -> `PERMISSION_DENIED`
2. **Shadow Field Injection on Contact Message Create**: Valid `ContactMessage` + extra key `priority: "vip"`. -> `PERMISSION_DENIED`
3. **Unauthenticated Overwrite of Existing Project**: Unauthenticated client attempts `update` on `/projects/payverify-bd`. -> `PERMISSION_DENIED`
4. **Unauthenticated Arbitrary Project Creation**: Unauthenticated client attempts `create` on `/projects/fake-spam-project`. -> `PERMISSION_DENIED`
5. **Unauthenticated Seed Poisoning on Project Create**: Unauthenticated client attempts `create` on `/projects/payverify-bd` with a phishing `liveUrl`. -> `PERMISSION_DENIED`
6. **Public Scraping of Inactive Projects**: Unauthenticated client attempts `list` on `/projects` without filtering `active == true`. -> `PERMISSION_DENIED`
7. **Slug Mutation on Admin Update**: Admin attempts to change `slug` on `/projects/payverify-bd`. -> `PERMISSION_DENIED`
8. **Invalid Project Status Value**: Write with `status: "archived"` (not in `live | coming-soon | android`). -> `PERMISSION_DENIED`
9. **Unbounded Tech Array**: Project with 25 tech tags (`size() > 12`). -> `PERMISSION_DENIED`
10. **Public Read of Contact Messages (PII Leak)**: Unauthenticated user attempts `list` or `get` on `/messages`. -> `PERMISSION_DENIED`
11. **Email Spoofing (Unverified Admin Email)**: Token has `email: "muktasadik8@gmail.com"` with `email_verified: false`. -> `PERMISSION_DENIED`
12. **Privilege Escalation**: Signed-in non-admin user attempts `create` on `/admins/{uid}`. -> `PERMISSION_DENIED`
