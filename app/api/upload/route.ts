import { NextResponse } from 'next/server';
import { uploadImageController } from '@/api/controller/uploadController';

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const result = await uploadImageController(body);
  return NextResponse.json(result.payload, { status: result.status });
}
