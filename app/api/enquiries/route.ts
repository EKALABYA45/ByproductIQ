import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
import {
  createEnquiryController,
  getEnquiriesController,
} from '@/api/controller/enquiryController';

export async function GET(request: Request) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }
  const result = await getEnquiriesController(auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function POST(request: Request) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }
  const body = await request.json().catch(() => ({}));
  const result = await createEnquiryController(body, auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}
