import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { getUserByIdController } from '@/api/controller/authController';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = extractBearerToken(request.headers);
  const result = await getUserByIdController(id, token);
  return NextResponse.json(result.payload, { status: result.status });
}
