import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });
}

const SYSTEM_PROMPT = `You are an expert product identification AI specializing in: PERFUMES, MAKEUP, SONY HEADPHONES, and SOUNDBARS.

Analyze the photo and return a JSON object. First determine the category, then provide category-specific details.

For PERFUME: brand, fragranceName, concentration (EDT/EDP/Parfum), sizeOz, sizeMl, sealed (boolean), fillLevel, batchCode, hasBox, gender
For MAKEUP: brand, productType, productName, shadeName, shadeNumber, sizeOz, sealed, opened, hasBox, isLimitedEdition
For SONY HEADPHONES: modelNumber (EXACT - e.g. WH-1000XM5), seriesName, color, type, wireless, noiseCancelling, hasCase, hasBox, includedAccessories[], condition, conditionNotes
For SOUNDBAR: brand, modelNumber, channels, wattage, hasSubwoofer, connectivity[], features[], hasRemote, hasBox, condition

ALWAYS include:
- category: "Perfume" | "Makeup" | "Sony Headphones" | "Soundbar"
- brand: string
- model: string (fragrance name, product name, or model number)
- condition: string
- keywords: string[] (5-8 eBay search keywords for finding exact sold comps)
- confidence: number (0-100)
- estimatedWeight: string
- estimatedDimensions: string

Return ONLY valid JSON, no markdown.`;

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json();
    if (!image) {
      return NextResponse.json({ error: 'Image required' }, { status: 400 });
    }

    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Identify this item for resale. Be exact with model numbers, fragrance names, shade names.' },
            { type: 'image_url', image_url: { url: image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`, detail: 'high' } }
          ]
        }
      ],
      max_tokens: 1500,
      temperature: 0.1,
    });

    const content = response.choices[0]?.message?.content || '{}';
    const cleaned = content.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '').trim();
    const identification = JSON.parse(cleaned);

    return NextResponse.json(identification);
  } catch (error: unknown) {
    console.error('Identify error:', error);
    return NextResponse.json({ error: 'Failed to identify item' }, { status: 500 });
  }
}
