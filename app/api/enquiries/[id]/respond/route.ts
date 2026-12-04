import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
import { respondEnquiryController } from '@/api/controller/enquiryController';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const result = await respondEnquiryController(id, body, auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}
