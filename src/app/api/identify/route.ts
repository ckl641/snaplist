import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });
}

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json(); // base64 string
    if (!image) {
      return NextResponse.json({ error: 'Image required' }, { status: 400 });
    }

    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      messages: [
        {
          role: 'system',
          content: `You are an expert product identification AI for resellers. Analyze the photo and return a JSON object with these fields:
- brand: string (brand name, or "Unknown" if not identifiable)
- model: string (model name/number if visible)
- category: string (e.g., "Shoes", "Electronics", "Clothing", "Handbag", etc.)
- subcategory: string (e.g., "Running Shoes", "Smartphone", "T-Shirt")
- size: string (if applicable/visible, otherwise "N/A")
- color: string (primary color)
- condition: string (one of: "New with Tags", "New without Tags", "Like New", "Good", "Fair", "Poor")
- conditionNotes: string (brief description of visible wear/flaws)
- estimatedWeight: string (e.g., "1.2 lbs")
- estimatedDimensions: string (e.g., "12 x 8 x 4 inches")
- keywords: string[] (5-8 search keywords for finding comps)
- confidence: number (0-100, how confident you are in the identification)

Return ONLY valid JSON, no markdown.`
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Identify this item for resale:' },
            { type: 'image_url', image_url: { url: image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}` } }
          ]
        }
      ],
      max_tokens: 1000,
    });

    const content = response.choices[0]?.message?.content || '{}';
    const identification = JSON.parse(content);

    return NextResponse.json(identification);
  } catch (error: unknown) {
    console.error('Identify error:', error);
    return NextResponse.json({ error: 'Failed to identify item' }, { status: 500 });
  }
}
