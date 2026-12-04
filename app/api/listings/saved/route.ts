import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
import { getSavedListingsController } from '@/api/controller/listingController';

export async function GET(request: Request) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }
  const result = await getSavedListingsController(auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}
