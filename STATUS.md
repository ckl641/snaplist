# SnapList — Status

## Phase 1 MVP — COMPLETE ✅ (2026-02-12)

### What Was Built

1. **Project Scaffold** ✅
   - Next.js 14 (App Router) + Tailwind CSS v4 + TypeScript
   - Inter font via `next/font/google`
   - Dark theme (zinc-950/900 backgrounds, emerald-500 accents)

2. **Landing Page (`/`)** ✅
   - Hero: "Snap. Price. List. Everywhere."
   - How It Works: 4-step flow (Snap → Identify → Price → List)
   - Pricing section: Pro $59.99 / Business $99.99 / Enterprise $199.99
   - Mobile-first responsive, dark theme
   - Nav with login/signup CTAs

3. **Auth System** ✅
   - `/login` — email/password login page
   - `/signup` — signup with free trial messaging
   - `POST /api/auth/login` — validates credentials, returns JWT
   - `POST /api/auth/signup` — creates user, hashes password (bcrypt), returns JWT
   - JWT token stored in localStorage
   - PostgreSQL schema: users, listings, comps_cache tables
   - Uses `pg` package directly (no ORM)

4. **Photo Scan Page (`/app/scan`)** ✅
   - Camera capture (rear-facing) with live preview
   - File upload fallback
   - Progress bar showing scan flow steps

5. **API: `/api/identify`** ✅
   - Accepts base64 image
   - Sends to GPT-4o vision
   - Returns: brand, model, category, subcategory, size, color, condition, conditionNotes, estimatedWeight, estimatedDimensions, keywords, confidence

6. **API: `/api/comps`** ✅
   - Takes keywords array
   - Searches eBay Browse API (OAuth client credentials flow)
   - Returns: avgPrice, minPrice, maxPrice, soldItems list

7. **API: `/api/generate-listing`** ✅
   - Takes identification + comps data
   - Uses GPT-4o to generate: title (80 char max), HTML description, itemSpecifics, suggestedPrice, pricingStrategy, shippingWeight, packageDimensions, category

8. **Scan Flow UI** ✅
   - Full flow: capture → identifying (spinner) → identified (results) → comps (pricing grid) → generating (spinner) → review (editable form)
   - Editable title, price, description on review screen
   - Item specifics display
   - Weight & dimensions display
   - "List on eBay" placeholder button
   - "Scan Another" reset button
   - Fixed bottom action bar

### Environment Variables Needed
```
DATABASE_URL=postgresql://...
OPENAI_API_KEY=sk-...
EBAY_APP_ID=...
EBAY_CERT_ID=...
JWT_SECRET=...
```

### Not Yet Built (Phase 2)
- [ ] Actual eBay listing creation (Sell API)
- [ ] Stripe billing integration
- [ ] Usage tracking & plan limits
- [ ] Dashboard / listing history
- [ ] High Value mode (multi-photo, auth guidance)
- [ ] Deployment to Render
- [ ] PWA manifest

### Build Verified
- `next build` passes cleanly
- All routes compile: 5 API routes, 4 pages
