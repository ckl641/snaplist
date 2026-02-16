import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });
}

export async function POST(req: NextRequest) {
  try {
    const { identification, comps } = await req.json();
    if (!identification) {
      return NextResponse.json({ error: 'Identification data required' }, { status: 400 });
    }

    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert eBay listing copywriter for resellers. Generate an optimized listing based on the item identification and comparable sales data. Return a JSON object with:
- title: string (max 80 characters, SEO-optimized for eBay search, include brand/model/key details)
- description: string (HTML formatted, compelling, 150-300 words, highlight key features and condition)
- itemSpecifics: object (key-value pairs like Brand, Model, Size, Color, Material, etc.)
- suggestedPrice: number (based on comps data, positioned competitively)
- pricingStrategy: string (brief explanation of pricing recommendation)
- shippingWeight: string (e.g., "1 lb 4 oz")
- packageDimensions: string (e.g., "14 x 10 x 5 inches")
- category: string (eBay category suggestion)

Return ONLY valid JSON, no markdown.`
        },
        {
          role: 'user',
          content: `Item identification:\n${JSON.stringify(identification, null, 2)}\n\nComparable sales data:\n${JSON.stringify(comps || {}, null, 2)}`
        }
      ],
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content || '{}';
    const listing = JSON.parse(content);

    return NextResponse.json(listing);
  } catch (error: unknown) {
    console.error('Generate listing error:', error);
    return NextResponse.json({ error: 'Failed to generate listing' }, { status: 500 });
  }
}
