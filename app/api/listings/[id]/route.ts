import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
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
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const result = await updateListingController(id, body, auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function DELETE(request: Request, context: RouteContext) {
  const token = extractBearerToken(request.headers);
  const auth = await verifySessionToken(token);
  if (!auth.ok) {
    return NextResponse.json(auth.payload, { status: auth.status });
  }

  const { id } = await context.params;
  const result = await deleteListingController(id, auth.accessToken);
  return NextResponse.json(result.payload, { status: result.status });
}
