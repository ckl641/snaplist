import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY || '' });
}

export async function POST(req: NextRequest) {
  try {
    const { images } = await req.json(); // array of base64 strings
    if (!images || !Array.isArray(images) || images.length === 0) {
      return NextResponse.json({ error: 'Images array required' }, { status: 400 });
    }

    // Process all images in parallel with concurrency limit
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
              {
                role: 'system',
                content: `You are an expert product identification AI for resellers. Analyze the photo and return a JSON object with:
- brand: string
- model: string
- category: string
- subcategory: string
- size: string (or "N/A")
- color: string
- condition: string (one of: "New with Tags", "New without Tags", "Like New", "Good", "Fair", "Poor")
- conditionNotes: string
- estimatedWeight: string
- estimatedDimensions: string
- keywords: string[] (5-8 search keywords)
- confidence: number (0-100)
- suggestedTitle: string (max 80 chars, eBay SEO optimized)
- suggestedPrice: number (your best estimate in USD)
- suggestedDescription: string (150-300 words, compelling eBay description)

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
            max_tokens: 1500,
          });

          const content = response.choices[0]?.message?.content || '{}';
          return { index: idx, identification: JSON.parse(content) };
        })
      );

      for (const result of batchResults) {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          results.push({ index: i, error: result.reason?.message || 'Failed' });
        }
      }
    }

    return NextResponse.json({ results: results.sort((a, b) => a.index - b.index) });
  } catch (error: unknown) {
    console.error('Bulk identify error:', error);
    return NextResponse.json({ error: 'Failed to process images' }, { status: 500 });
  }
}
