import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { keywords } = await req.json();
    if (!keywords || !Array.isArray(keywords)) {
      return NextResponse.json({ error: 'Keywords array required' }, { status: 400 });
    }

    const appId = process.env.EBAY_APP_ID;
    if (!appId) {
      return NextResponse.json({ error: 'eBay API not configured' }, { status: 500 });
    }

    // Get OAuth token
    const tokenRes = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${appId}:${process.env.EBAY_CERT_ID || ''}`).toString('base64')}`,
      },
      body: 'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
    });

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    const query = keywords.slice(0, 5).join(' ');
    const searchRes = await fetch(
      `https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(query)}&filter=buyingOptions:{FIXED_PRICE}&sort=price&limit=20`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'X-EBAY-C-MARKETPLACE-ID': 'EBAY_US',
        },
      }
    );

    const searchData = await searchRes.json();
    const items = searchData.itemSummaries || [];

    const prices = items
      .map((item: { price?: { value?: string } }) => parseFloat(item.price?.value || '0'))
      .filter((p: number) => p > 0);

    const avgPrice = prices.length > 0 ? prices.reduce((a: number, b: number) => a + b, 0) / prices.length : 0;
    const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
    const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

    const soldItems = items.slice(0, 10).map((item: { title?: string; price?: { value?: string; currency?: string }; itemWebUrl?: string; image?: { imageUrl?: string }; condition?: string }) => ({
      title: item.title,
      price: item.price?.value,
      currency: item.price?.currency,
      url: item.itemWebUrl,
      image: item.image?.imageUrl,
      condition: item.condition,
    }));

    return NextResponse.json({
      query,
      totalResults: searchData.total || 0,
      avgPrice: Math.round(avgPrice * 100) / 100,
      minPrice: Math.round(minPrice * 100) / 100,
      maxPrice: Math.round(maxPrice * 100) / 100,
      soldItems,
    });
  } catch (error: unknown) {
    console.error('Comps error:', error);
    return NextResponse.json({ error: 'Failed to fetch comps' }, { status: 500 });
  }
}
