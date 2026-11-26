import { NextResponse } from 'next/server';
import { getGameState, saveGameState, DEFAULT_BRAND_CONFIG } from '@/lib/gameStore';

export const dynamic = 'force-dynamic';

export async function GET() {
  const state = await getGameState();
  return NextResponse.json({
    config: state.brandConfig || DEFAULT_BRAND_CONFIG,
  });
}

export async function POST(request) {
  try {
    const body = await request.json();
    const incoming = body.config || body;
    const state = await getGameState();
    state.brandConfig = {
      ...DEFAULT_BRAND_CONFIG,
      ...(state.brandConfig || {}),
      ...incoming,
    };
    await saveGameState(state);
    return NextResponse.json({
      ok: true,
      config: state.brandConfig,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE() {
  const state = await getGameState();
  state.brandConfig = { ...DEFAULT_BRAND_CONFIG };
  await saveGameState(state);
  return NextResponse.json({
    ok: true,
    config: state.brandConfig,
  });
}
