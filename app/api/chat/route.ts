import { NextResponse } from 'next/server';
import { processChatPayload } from '@/api/controller/chatController';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await processChatPayload(body);
    return NextResponse.json(result.payload, { status: result.status });
  } catch {
    return NextResponse.json(
      { error: "I'm resting for a moment, try again in a minute." },
      { status: 400 }
    );
  }
}
