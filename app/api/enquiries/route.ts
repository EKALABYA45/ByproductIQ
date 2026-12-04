import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import {
  createEnquiryController,
  getEnquiriesController,
} from '@/api/controller/enquiryController';

export async function GET(request: Request) {
  const token = extractBearerToken(request.headers);
  const result = await getEnquiriesController(token);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const token = extractBearerToken(request.headers);
  const result = await createEnquiryController(body, token);
  return NextResponse.json(result.payload, { status: result.status });
}
