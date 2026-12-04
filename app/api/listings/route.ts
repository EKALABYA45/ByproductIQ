import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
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
  const body = await request.json().catch(() => ({}));
  const token = extractBearerToken(request.headers);
  const result = await createListingController(body, token);
  return NextResponse.json(result.payload, { status: result.status });
}
