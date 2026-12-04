import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
import {
  createListingController,
  getListingsController,
} from '@/api/controller/listingController';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const filters = Object.fromEntries(url.searchParams.entries());
  const token = extractBearerToken(request.headers);
  const result = await getListingsController(filters, token);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function POST(request: Request) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }

  const body = await request.json().catch(() => ({}));
  const result = await createListingController(body, auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}
