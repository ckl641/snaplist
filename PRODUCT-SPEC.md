# SnapList — Snap. Price. List. Everywhere.

## What It Is
Mobile-first web app. Take a photo → AI identifies the item → pulls eBay sold comps → generates all listing details → posts to marketplaces.

## MVP Scope (v1 — 2 weeks)
- Mobile web app (responsive, PWA-ready)
- Photo capture (camera or upload)
- AI identification (GPT-4o vision): brand, model, size, color, condition, category
- eBay sold comps via Browse API (last 90 days, avg/min/max price, sell-through rate)
- Auto-generate: title, description, item specifics, suggested price, weight/dimensions estimate
- Two modes: Quick List (default) + High Value (auto-triggers $100+ or manual toggle)
- eBay listing creation via Sell API
- User auth (email + password, JWT)
- Stripe billing (Pro $59.99/mo, Business $99.99/mo, Enterprise $199.99/mo)
- 7-day free trial, no card required to start

## High Value Mode Extras
- Multi-photo guided capture (front, back, label, serial, flaws)
- Authentication guidance for designer/luxury items
- Condition grading with buyer-facing justification
- 30/60/90 day price trend analysis
- Auction vs BIN recommendation
- Cross-platform pricing (different optimal price per marketplace)
- SEO-optimized titles per platform

## Pricing
| Tier | Price | Listings/mo | Features |
|------|-------|-------------|----------|
| Pro | $59.99/mo | 200 | Both modes, eBay posting |
| Business | $99.99/mo | 1,000 | + Cross-platform, bulk scan |
| Enterprise | $199.99/mo | Unlimited | + API access, multi-user, white label |
| Overage | $0.25/listing | Beyond plan limit | |

## Tech Stack
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, mobile-first
- **Backend**: Next.js API routes
- **Database**: PostgreSQL (Render)
- **AI**: OpenAI GPT-4o (vision + text generation)
- **eBay**: Browse API (comps) + Sell API (listing)
- **Payments**: Stripe
- **Hosting**: Render (same as BundleLive)
- **Auth**: JWT + bcrypt

## API Flow
```
1. User snaps photo
2. POST /api/identify → GPT-4o vision analyzes photo
   Returns: { brand, model, category, size, color, condition, keywords }
3. POST /api/comps → eBay Browse API search with keywords
   Returns: { soldItems[], avgPrice, minPrice, maxPrice, sellThroughRate }
4. POST /api/generate-listing → GPT-4o generates listing details
   Returns: { title, description, itemSpecifics, suggestedPrice, weight, dimensions }
5. User reviews/edits → POST /api/list/ebay → creates eBay listing
```

## Database Schema
```sql
-- users
id, email, password_hash, name, plan, stripe_customer_id, trial_ends_at, listings_this_month, created_at

-- listings
id, user_id, photo_urls[], identified_brand, identified_model, identified_category,
comps_data (jsonb), generated_title, generated_description, generated_price,
item_specifics (jsonb), status (draft/listed/sold), marketplace, marketplace_listing_id,
mode (quick/high_value), created_at

-- comps_cache
id, search_key, results (jsonb), fetched_at
```

## Pages
1. `/` — Landing page (hero, demo video placeholder, pricing, CTA)
2. `/login` — Login
3. `/signup` — Signup + plan selection
4. `/app` — Dashboard (listing history, stats, usage)
5. `/app/scan` — Camera/upload → identification → comps → generate → review → list
6. `/app/listing/:id` — View/edit generated listing
7. `/pricing` — Pricing page

## MVP Priority Order
1. Landing page + auth
2. Photo → AI identification
3. eBay comps lookup
4. Listing detail generation
5. Review/edit screen
6. eBay posting integration
7. Stripe billing
8. Usage tracking + limits

## eBay API Setup Needed
- Developer account: developer.ebay.com
- Application keys (sandbox first, then production)
- OAuth consent flow for user's eBay account
- Browse API: findItemsByKeywords (no auth needed for search)
- Sell API: Inventory API or Trading API for listing creation

## Future (v2+)
- Poshmark, Mercari, FB Marketplace posting (browser automation or partnerships)
- Walmart Marketplace API
- Barcode/UPC scanning for faster ID
- Bulk scan mode (conveyor belt style)
- AI-powered photo enhancement
- Shipping label integration (EasyPost)
- Inventory management
- Sales analytics dashboard
- Mobile native app (React Native)
