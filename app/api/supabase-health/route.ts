import { NextResponse } from 'next/server';
import { getSupabaseHealthController } from '@/api/controller/healthController';

export async function GET() {
  const result = await getSupabaseHealthController();
  return NextResponse.json(result.payload, { status: result.status });
}
