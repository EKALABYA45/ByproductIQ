import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import {
  deleteListingController,
  getListingByIdController,
  updateListingController,
} from '@/api/controller/listingController';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = extractBearerToken(request.headers);
  const result = await getListingByIdController(id, token);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const token = extractBearerToken(request.headers);
  const result = await updateListingController(id, body, token);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function DELETE(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const token = extractBearerToken(request.headers);
  const result = await deleteListingController(id, token);
  return NextResponse.json(result.payload, { status: result.status });
}
