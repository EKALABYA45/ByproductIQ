import { NextResponse } from 'next/server';
import { extractBearerToken } from '@/api/controller/supabaseClient';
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
    const result = await sessionController(token);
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
    const result = await updateProfileController(token, body);
    return NextResponse.json(result.payload, { status: result.status });
  }

  return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 });
}
