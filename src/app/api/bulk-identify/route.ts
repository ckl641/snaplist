import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });
}

const SYSTEM_PROMPT = `You are an expert product identification AI specializing in 4 categories: PERFUMES, MAKEUP, SONY HEADPHONES, and SOUNDBARS. You help resellers list items on eBay.

Analyze the photo and determine which category it belongs to, then return detailed identification.

CATEGORY-SPECIFIC FIELDS:

**PERFUME:**
- brand: string (e.g., "Chanel", "Dior", "Tom Ford", "YSL", "Versace")
- fragranceName: string (e.g., "Bleu de Chanel", "Sauvage", "Black Opium")
- concentration: string (EDT, EDP, Parfum, Cologne, Extrait)
- sizeOz: string (e.g., "3.4 oz")
- sizeMl: string (e.g., "100ml")
- sealed: boolean (is it factory sealed/cellophane wrapped?)
- fillLevel: string (if opened: "Full", "95%", "75%", "50%", "25%" — if sealed: "Full")
- batchCode: string (visible batch/lot code if readable, otherwise "Not visible")
- hasBox: boolean
- gender: string ("Men", "Women", "Unisex")

**MAKEUP:**
- brand: string (e.g., "MAC", "Charlotte Tilbury", "NARS", "Urban Decay", "Too Faced")
- productType: string (e.g., "Lipstick", "Foundation", "Eyeshadow Palette", "Mascara", "Blush", "Concealer", "Setting Spray", "Primer")
- productName: string (specific product line name)
- shadeName: string (shade/color name if visible)
- shadeNumber: string (shade number if visible)
- sizeOz: string
- sealed: boolean (factory sealed?)
- opened: boolean (has it been used/swatched?)
- hasBox: boolean
- isLimitedEdition: boolean

**SONY HEADPHONES:**
- brand: "Sony"
- modelNumber: string (e.g., "WH-1000XM5", "WF-1000XM5", "WH-CH720N" — be EXACT)
- seriesName: string (e.g., "1000X", "CH Series", "INZONE")
- color: string (exact color name: "Black", "Silver", "Midnight Blue", "Smoky Pink")
- type: string ("Over-ear", "On-ear", "In-ear/TWS")
- wireless: boolean
- noiseCancelling: boolean
- hasCase: boolean (charging case visible for TWS?)
- hasBox: boolean
- includedAccessories: string[] (e.g., ["USB-C cable", "3.5mm cable", "carrying case", "airplane adapter"])
- condition: string ("New Sealed", "New Open Box", "Like New", "Good", "Fair")
- conditionNotes: string

**SOUNDBAR:**
- brand: string (Sony, Samsung, Bose, JBL, LG, Sonos, etc.)
- modelNumber: string (exact model)
- channels: string (e.g., "2.1", "3.1", "5.1", "7.1.2")
- wattage: string (e.g., "300W", "720W" if visible/known)
- hasSubwoofer: boolean (subwoofer visible in photo?)
- connectivity: string[] (e.g., ["HDMI eARC", "Bluetooth", "WiFi", "Optical"])
- features: string[] (e.g., ["Dolby Atmos", "DTS:X", "Alexa Built-in", "AirPlay 2"])
- hasRemote: boolean
- hasBox: boolean
- condition: string ("New Sealed", "New Open Box", "Like New", "Good", "Fair")

ALWAYS RETURN (for all categories):
- category: string ("Perfume", "Makeup", "Sony Headphones", "Soundbar")
- condition: string
- confidence: number (0-100)
- ebaySearchKeywords: string[] (5-8 keywords optimized for finding SOLD eBay listings of this exact item)
- suggestedTitle: string (max 80 chars, eBay SEO optimized — include brand, model/name, size, key details)
- suggestedPrice: number (realistic eBay sold price estimate in USD)
- suggestedDescription: string (150-250 words, eBay listing description with HTML formatting)
- itemSpecifics: object (eBay item specifics key-value pairs)
- shippingWeight: string
- packageDimensions: string

Return ONLY valid JSON, no markdown fences.`;

export async function POST(req: NextRequest) {
  try {
    const { images } = await req.json();
    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'Images array required' }, { status: 400 });
    }

    const CONCURRENCY = 10;
    const results: { index: number; identification?: unknown; error?: string }[] = [];

    for (let i = 0; i < images.length; i += CONCURRENCY) {
      const batch = images.slice(i, i + CONCURRENCY);
      const batchResults = await Promise.allSettled(
        batch.map(async (image: string, batchIdx: number) => {
          const idx = i + batchIdx;
          const response = await getOpenAI().chat.completions.create({
            model: 'gpt-4o',
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              {
                role: 'user',
                content: [
                  { type: 'text', text: 'Identify this item for resale. Be as specific as possible with model numbers, sizes, and shade names.' },
                  { type: 'image_url', image_url: { url: image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`, detail: 'high' } }
                ]
              }
            ],
            max_tokens: 2000,
            temperature: 0.1, // low temp for consistent, accurate identification
          });

          const content = response.choices[0]?.message?.content || '{}';
          // Strip markdown fences if present
          const cleaned = content.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '').trim();
          return { index: idx, identification: JSON.parse(cleaned) };
        })
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({ index: i + results.length % batch.length, error: result.reason?.message || 'Failed' });
        }
      }
    }

    return NextResponse.json({ results: results.sort((a, b) => a.index - b.index) });
  } catch (error: unknown) {
    console.error('Bulk identify error:', error);
    return NextResponse.json({ error: 'Failed to process images' }, { status: 500 });
  }
}
