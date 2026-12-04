import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
import { verifySessionToken } from '@/api/middleware/authMiddleware';
import {
  loginController,
  logoutController,
  registerController,
  sessionController,
  updateProfileController,
} from '@/api/controller/authController';

type RouteContext = { params: Promise<{ action: string }> };

export async function GET(request: Request, context: RouteContext) {
  const { action } = await context.params;
  const token = extractBearerToken(request.headers);

  if (action === 'session') {
    const auth = await verifySessionToken(token);
    if (!auth.ok) {
      return NextResponse.json(auth.payload, { status: auth.status });
    }
    const result = await sessionController(auth.accessToken);
    return NextResponse.json(result.payload, { status: result.status });
  }

  return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
}

export async function POST(request: Request, context: RouteContext) {
  const { action } = await context.params;
  const body = await request.json().catch(() => ({}));
  const token = extractBearerToken(request.headers);

  if (action === 'login') {
    const result = await loginController(body);
    return NextResponse.json(result.payload, { status: result.status });
  }
  if (action === 'register') {
    const result = await registerController(body);
    return NextResponse.json(result.payload, { status: result.status });
  }
  if (action === 'logout') {
    const result = await logoutController(token);
    return NextResponse.json(result.payload, { status: result.status });
  }

  return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
}

export async function PATCH(request: Request, context: RouteContext) {
  const { action } = await context.params;
  const body = await request.json().catch(() => ({}));
  const token = extractBearerToken(request.headers);

  if (action === 'profile') {
    const auth = await verifySessionToken(token);
    if (!auth.ok) {
      return NextResponse.json(auth.payload, { status: auth.status });
    }
    const result = await updateProfileController(auth.accessToken, body);
    return NextResponse.json(result.payload, { status: result.status });
  }

  return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
}
