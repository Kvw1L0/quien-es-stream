'use client';

import React, { useEffect, useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  Users,
  Flame,
  CheckCircle2,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import DistortedCanvas from '@/components/DistortedCanvas';
import { soundFX } from '@/lib/soundEffects';

const FONT_VAR_MAP = {
  Cinzel: 'var(--font-cinzel), serif',
  'Barlow Condensed': 'var(--font-barlow), sans-serif',
  'Bebas Neue': 'var(--font-bebas), sans-serif',
  Anton: 'var(--font-anton), sans-serif',
  'Luckiest Guy': 'var(--font-luckiest), cursive',
  Montserrat: 'var(--font-montserrat), sans-serif',
};

const OPTION_STYLES = [
  {
    label: 'A',
    badgeBg: 'bg-gradient-to-br from-[#d4af37] to-[#9a7209] text-[#2b0205]',
    barFill: 'bg-[#d4af37]',
  },
  {
    label: 'B',
    badgeBg: 'bg-gradient-to-br from-[#ff9900] to-[#b85d00] text-[#2b0205]',
    barFill: 'bg-[#ff9900]',
  },
  {
    label: 'C',
    badgeBg: 'bg-gradient-to-br from-[#e63946] to-[#9e1420] text-white',
    barFill: 'bg-[#e63946]',
  },
  {
    label: 'D',
    badgeBg: 'bg-gradient-to-br from-[#f5d77f] to-[#b8860b] text-[#2b0205]',
    barFill: 'bg-[#f5d77f]',
  },
];

function getResponderPosition(id = '') {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) % 1000;
  }
  const side = hash % 2 === 0 ? 'left' : 'right';
  const offsetPct = 4 + (hash % 14);
  const topPct = 24 + ((hash * 7) % 46);
  return { side, offsetPct, topPct };
}

export default function TvBroadcastPage() {
  const [gameState, setGameState] = useState(null);
  const [joinUrl, setJoinUrl] = useState('');
  const [smoothProgress, setSmoothProgress] = useState(0);
  const [smoothRemainingSec, setSmoothRemainingSec] = useState(0);
  const [drumrollSec, setDrumrollSec] = useState(0);

  const prevPhaseRef = useRef(null);
  const prevSecRef = useRef(null);
  const buzzerPlayedForRoundRef = useRef(null);
  const drumrollPlayedForRoundRef = useRef(null);
  const photoCacheRef = useRef({ photoId: null, imageData: null });

  const syncSnapshotRef = useRef({
    progress: 0,
    remainingMs: 0,
    durationMs: 15000,
    isPaused: false,
    manualProgress: null,
    isDrumrolling: false,
    drumrollRemainingMs: 0,
    syncedAt: Date.now(),
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setJoinUrl(`${window.location.origin}/play`);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchState() {
      try {
        const knownId = photoCacheRef.current.imageData
          ? photoCacheRef.current.photoId || ''
          : '';
        const res = await fetch(
          `/api/game?role=tv&knownPhotoId=${encodeURIComponent(knownId)}`,
          { cache: 'no-store' }
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        if (data.activeRound) {
          if (data.activeRound.imageData) {
            photoCacheRef.current = {
              photoId: data.activeRound.photoId,
              imageData: data.activeRound.imageData,
            };
          } else if (
            photoCacheRef.current.photoId === data.activeRound.photoId &&
            photoCacheRef.current.imageData
          ) {
            data.activeRound.imageData = photoCacheRef.current.imageData;
          }
        }

        setGameState(data);

        if (data.settings?.customJoinUrl?.trim()) {
          setJoinUrl(data.settings.customJoinUrl.trim());
        } else if (typeof window !== 'undefined') {
          setJoinUrl(`${window.location.origin}/play`);
        }

        if (data.activeRound) {
          syncSnapshotRef.current = {
            progress: data.activeRound.progress || 0,
            remainingMs: data.activeRound.remainingMs || 0,
            durationMs: data.activeRound.durationMs || 15000,
            isPaused: Boolean(data.activeRound.isPaused),
            manualProgress: data.activeRound.manualProgress,
            isDrumrolling: Boolean(data.activeRound.isDrumrolling),
            drumrollRemainingMs: data.activeRound.drumrollRemainingMs || 0,
            syncedAt: performance.now(),
          };
        }
      } catch (e) {}
    }

    fetchState();
    const interval = setInterval(() => {
      if (!document.hidden) fetchState();
    }, 650);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    let rafId;
    function updateLoop() {
      if (gameState?.phase === 'PLAYING' && gameState?.activeRound) {
        const snap = syncSnapshotRef.current;
        const delta = performance.now() - snap.syncedAt;

        if (snap.isDrumrolling) {
          const dRem = Math.max(0, snap.drumrollRemainingMs - delta);
          setDrumrollSec(Math.ceil(dRem / 1000));
          if (
            gameState.settings?.soundEnabled &&
            drumrollPlayedForRoundRef.current !== gameState.activeRound.roundId
          ) {
            drumrollPlayedForRoundRef.current = gameState.activeRound.roundId;
            soundFX.playDrumroll();
          }
        } else {
          setDrumrollSec(0);
        }

        if (typeof snap.manualProgress === 'number') {
          setSmoothProgress(snap.manualProgress);
          const remMs = snap.isPaused
            ? snap.remainingMs
            : Math.max(0, snap.remainingMs - delta);
          setSmoothRemainingSec(Math.ceil(remMs / 1000));
        } else if (snap.isPaused) {
          setSmoothProgress(snap.progress);
          setSmoothRemainingSec(Math.ceil(snap.remainingMs / 1000));
        } else {
          const remMs = Math.max(0, snap.remainingMs - delta);
          const prog =
            snap.durationMs > 0 ? Math.min(1, 1 - remMs / snap.durationMs) : 1;
          setSmoothProgress(prog);
          const sec = Math.ceil(remMs / 1000);
          setSmoothRemainingSec(sec);

          if (
            gameState.settings?.soundEnabled &&
            sec > 0 &&
            sec <= 5 &&
            prevSecRef.current !== sec
          ) {
            prevSecRef.current = sec;
            soundFX.playTick(sec <= 2);
          }

          if (
            sec === 0 &&
            gameState.settings?.soundEnabled &&
            buzzerPlayedForRoundRef.current !== gameState.activeRound.roundId
          ) {
            buzzerPlayedForRoundRef.current = gameState.activeRound.roundId;
            soundFX.playTimeUpBuzzer();
          }
        }
      } else if (gameState?.phase === 'REVEALED') {
        setSmoothProgress(1);
        setSmoothRemainingSec(0);
        setDrumrollSec(0);
      }
      rafId = requestAnimationFrame(updateLoop);
    }
    rafId = requestAnimationFrame(updateLoop);
    return () => cancelAnimationFrame(rafId);
  }, [gameState?.phase, gameState?.activeRound, gameState?.settings?.soundEnabled]);

  useEffect(() => {
    if (!gameState) return;
    const prev = prevPhaseRef.current;
    const curr = gameState.phase;
    const brand = gameState.brandConfig || {};
    const c1 = brand.primaryColor || '#d4af37';
    const c2 = brand.secondaryColor || '#5c060c';
    const c3 = brand.accentColor || '#ff9900';

    if (prev && prev !== curr) {
      if (curr === 'REVEALED') {
        if (gameState.settings?.soundEnabled) soundFX.playReveal();
        confetti({
          particleCount: 120,
          spread: 90,
          origin: { y: 0.55 },
          colors: [c1, c2, c3, '#ffffff', '#f5d77f'],
        });
      } else if (curr === 'RANKING') {
        if (gameState.settings?.soundEnabled) soundFX.playPodium();
        confetti({
          particleCount: 150,
          spread: 115,
          origin: { y: 0.5 },
          colors: [c1, c2, c3, '#ffffff', '#f5d77f'],
        });
      }
    }
    prevPhaseRef.current = curr;
  }, [gameState?.phase, gameState?.settings?.soundEnabled, gameState?.brandConfig]);

  if (!gameState) {
    return <div className="min-h-screen w-screen bg-transparent" />;
  }

  const brand = gameState.brandConfig || {};
  const primaryColor = brand.primaryColor || '#d4af37';
  const secondaryColor = brand.secondaryColor || '#5c060c';
  const accentColor = brand.accentColor || '#ff9900';
  const gameTitle = brand.gameTitle || '¿QUIÉN ES?';
  const bgUrl = brand.tvBackgroundUrl?.trim()
    ? brand.tvBackgroundUrl.trim()
    : brand.backgroundUrl?.trim() || '/variete-bg.jpg';
  const tvBgFit = brand.tvBgFit || 'STAGE';
  const fontCss = FONT_VAR_MAP[brand.fontFamily] || FONT_VAR_MAP.Cinzel;

  const chromaMode = gameState.settings?.chromaMode || 'DARK';
  const phase = gameState.phase;
  const round = gameState.activeRound;
  const showQr = gameState.settings?.showQrOnTv !== false;
  const isTimeUp = phase === 'PLAYING' && smoothRemainingSec <= 0;
  const isDrumrolling = phase === 'PLAYING' && round?.isDrumrolling && drumrollSec > 0;
  const multiplier = round?.pointsMultiplier || gameState.settings?.pointsMultiplier || 1;
  const reactions = gameState.reactions || [];
  const showOptionsPanelOnTv = Boolean(round?.showAudienceVotes);

  return (
    <main
      onClick={() => soundFX.init()}
      style={{
        '--brand-primary': primaryColor,
        '--brand-secondary': secondaryColor,
        '--brand-accent': accentColor,
        '--brand-font': fontCss,
      }}
      className={`relative min-h-screen w-screen overflow-hidden flex flex-col items-center justify-center select-none ${
        chromaMode === 'TRANSPARENT'
          ? 'bg-transparent'
          : chromaMode === 'GREEN'
          ? 'bg-[#00ff00]'
          : 'bg-[#210104]'
      }`}
    >
      {/* Key Visual Background Layer for TV:
          - If tvBgFit === 'STAGE', we render a lush 16:9 theatrical stage backdrop using a blurred ambient side fill + top-aligned center curtain so the VARIETÉ marquee & chandelier are never cropped on 16:9 screens! */}
      {chromaMode === 'DARK' && (
        <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          {tvBgFit === 'STAGE' ? (
            <>
              {/* Ambient theatrical side fill */}
              <div
                className="absolute inset-0 bg-cover bg-center scale-110 blur-xl opacity-70"
                style={{ backgroundImage: `url('${bgUrl}')` }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(circle at center, transparent 20%, ${secondaryColor}cc 90%)`,
                }}
              />
              {/* Main stage curtain preserving top VARIETÉ logo and side lights */}
              <div
                className="absolute inset-0 bg-no-repeat bg-top"
                style={{
                  backgroundImage: `url('${bgUrl}')`,
                  backgroundSize: '100% auto',
                }}
              />
            </>
          ) : (
            <div
              className={`absolute inset-0 bg-center bg-no-repeat ${
                tvBgFit === 'CONTAIN' ? 'bg-contain' : 'bg-cover'
              }`}
              style={{ backgroundImage: `url('${bgUrl}')` }}
            />
          )}
        </div>
      )}

      {/* Optional Floating Custom White-Label Logo (if user configured one in /configurar) */}
      {brand.logoUrl && (
        <div className="pointer-events-none fixed top-6 left-8 z-30">
          <img
            src={brand.logoUrl}
            alt={brand.brandName || 'Logo'}
            style={
              brand.logoOutline
                ? { filter: `drop-shadow(0 0 14px ${primaryColor})` }
                : undefined
            }
            className="h-20 md:h-24 w-auto object-contain"
          />
        </div>
      )}

      {/* Floating Responder Names in Open Space (with their Circus Emoji, NO response time!) */}
      {phase === 'PLAYING' && round?.recentResponders?.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {round.recentResponders.slice(0, 6).map((resp) => {
            const pos = getResponderPosition(resp.id);
            return (
              <div
                key={resp.id}
                style={{
                  top: `${pos.topPct}%`,
                  borderColor: primaryColor,
                  backgroundColor: `${secondaryColor}f2`,
                  ...(pos.side === 'left'
                    ? { left: `${pos.offsetPct}%` }
                    : { right: `${pos.offsetPct}%` }),
                }}
                className="absolute flex items-center gap-2.5 px-5 py-2.5 rounded-full border-2 text-white shadow-[0_12px_30px_rgba(0,0,0,0.65)] animate-float"
              >
                <span className="text-2xl">{resp.emoji || '🎪'}</span>
                <span
                  className="font-display font-black text-2xl md:text-3xl uppercase tracking-wide"
                  style={{ color: primaryColor }}
                >
                  {resp.name}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Emoji Reactions Lane */}
      <div className="pointer-events-none fixed bottom-24 left-8 z-50 w-64 h-96 overflow-visible">
        {reactions.map((rx) => (
          <div
            key={rx.id}
            style={{ left: `${rx.offsetLeft || 30}%` }}
            className="absolute bottom-0 flex flex-col items-center animate-emoji-float"
          >
            <span className="text-6xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]">
              {rx.emoji}
            </span>
            <span
              className="mt-1 px-3 py-0.5 rounded-full text-xs font-extrabold text-white border shadow-md whitespace-nowrap"
              style={{
                backgroundColor: secondaryColor,
                borderColor: primaryColor,
              }}
            >
              {rx.playerEmoji || '🎪'} {rx.playerName}
            </span>
          </div>
        ))}
      </div>

      {/* Floating QR Widget */}
      {showQr && phase !== 'LOBBY' && joinUrl && (
        <div
          style={{
            backgroundColor: `${secondaryColor}f2`,
            borderColor: primaryColor,
          }}
          className="fixed bottom-10 right-8 z-40 flex items-center gap-4 backdrop-blur-md border-2 p-3.5 rounded-3xl shadow-[0_16px_45px_rgba(0,0,0,0.75)]"
        >
          <div className="bg-white p-1.5 rounded-2xl">
            <QRCodeSVG value={joinUrl} size={96} fgColor="#1a0103" level="M" />
          </div>
          <div className="pr-3">
            <div
              className="flex items-center gap-1.5 font-extrabold text-sm uppercase tracking-wider"
              style={{ color: primaryColor }}
            >
              <Users className="w-4 h-4" />
              <span>{gameState.playerCount || 0} JUGANDO</span>
            </div>
            <p className="font-display text-white font-black text-2xl md:text-3xl uppercase tracking-wide leading-none mt-1">
              ESCANEA Y JUEGA
            </p>
          </div>
        </div>
      )}

      {/* ================= PHASE 1: LOBBY ================= */}
      {phase === 'LOBBY' && (
        <div className="z-10 flex flex-col items-center justify-center text-center px-6 max-w-5xl w-full mt-16">
          <div
            style={{
              backgroundColor: secondaryColor,
              borderColor: primaryColor,
            }}
            className="inline-flex items-center gap-3 px-8 py-2.5 rounded-full border-2 text-white font-extrabold text-xl tracking-wider uppercase shadow-2xl mb-5"
          >
            <Users className="w-6 h-6" style={{ color: primaryColor }} />
            <span>{gameState.playerCount || 0} JUGADORES CONECTADOS</span>
          </div>

          <h1
            style={{ color: primaryColor }}
            className="font-display text-7xl md:text-8xl font-black uppercase tracking-wider drop-shadow-[0_6px_25px_rgba(0,0,0,0.9)] mb-7 leading-none"
          >
            {gameTitle}
          </h1>

          {joinUrl && (
            <div
              style={{ borderColor: primaryColor }}
              className="bg-white p-7 rounded-[3rem] shadow-[0_24px_80px_rgba(0,0,0,0.85)] border-4 animate-float"
            >
              <QRCodeSVG value={joinUrl} size={285} fgColor="#1a0103" level="M" />
            </div>
          )}

          {gameState.leaderboard?.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 max-w-4xl">
              {gameState.leaderboard.slice(0, 14).map((p) => (
                <div
                  key={p.id}
                  style={{
                    backgroundColor: `${secondaryColor}f2`,
                    borderColor: primaryColor,
                  }}
                  className="flex items-center gap-2.5 px-5 py-2 rounded-full border-2 shadow-lg"
                >
                  <span className="text-xl">{p.emoji || '🎪'}</span>
                  <span className="font-extrabold text-white text-xl">
                    {p.name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================= PHASE 2 & 3: PLAYING & REVEALED ================= */}
      {(phase === 'PLAYING' || phase === 'REVEALED') && round && (
        <div className="z-10 flex flex-col items-center justify-center w-full max-w-[1600px] px-6 mt-12">
          {phase === 'PLAYING' && (
            <div className="w-full flex flex-wrap items-center justify-center gap-5 mb-5 min-h-[84px]">
              {multiplier > 1 && (
                <div
                  style={{
                    background: `linear-gradient(90deg, ${primaryColor}, ${accentColor}, ${primaryColor})`,
                  }}
                  className="flex items-center gap-2.5 px-7 py-3 rounded-3xl border-4 border-white text-[#2b0205] shadow-2xl animate-bounce"
                >
                  <Sparkles className="w-7 h-7 fill-current" />
                  <span className="font-display text-4xl md:text-5xl font-black uppercase tracking-wider">
                    ¡PUNTOS x{multiplier}!
                  </span>
                </div>
              )}

              {!isDrumrolling && (
                <div
                  style={{
                    backgroundColor: `${secondaryColor}f5`,
                    borderColor: primaryColor,
                  }}
                  className="flex items-center gap-6 px-10 py-3 rounded-3xl border-4 shadow-[0_14px_45px_rgba(0,0,0,0.75)]"
                >
                  <span
                    style={{ color: primaryColor }}
                    className="font-display text-5xl md:text-6xl font-black uppercase tracking-wider"
                  >
                    {gameTitle}
                  </span>
                  {!isTimeUp && (
                    <>
                      <div
                        className="h-10 w-0.5 opacity-40"
                        style={{ backgroundColor: primaryColor }}
                      />
                      <div
                        style={{
                          backgroundColor:
                            smoothRemainingSec <= 5 ? accentColor : primaryColor,
                          color: '#2b0205',
                        }}
                        className={`font-display text-5xl md:text-6xl font-black px-6 py-1 rounded-2xl transition-colors ${
                          smoothRemainingSec <= 5 ? 'animate-bounce' : ''
                        }`}
                      >
                        {smoothRemainingSec}s
                      </div>
                    </>
                  )}
                </div>
              )}

              {isDrumrolling && (
                <div
                  style={{
                    backgroundColor: secondaryColor,
                    borderColor: primaryColor,
                  }}
                  className="flex items-center gap-5 px-12 py-3.5 rounded-3xl border-4 text-white shadow-2xl animate-drumroll"
                >
                  <span
                    style={{ color: primaryColor }}
                    className="font-display text-5xl md:text-6xl font-black uppercase tracking-wider"
                  >
                    {gameTitle} {drumrollSec}...
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="relative flex flex-col lg:flex-row items-center justify-center gap-10 w-full">
            <div className="relative flex flex-col items-center shrink-0">
              <div
                style={{
                  borderColor:
                    phase === 'REVEALED'
                      ? primaryColor
                      : isTimeUp
                      ? accentColor
                      : primaryColor,
                  backgroundColor: secondaryColor,
                }}
                className={`relative w-[480px] h-[480px] md:w-[570px] md:h-[570px] xl:w-[620px] xl:h-[620px] rounded-[2.8rem] overflow-hidden p-3.5 shadow-[0_28px_85px_rgba(0,0,0,0.85)] border-4 ${
                  isDrumrolling
                    ? 'animate-drumroll'
                    : isTimeUp && phase === 'PLAYING'
                    ? 'animate-tension-glow'
                    : ''
                }`}
              >
                <div className="relative w-full h-full rounded-[2rem] overflow-hidden bg-[#1a0103]">
                  <DistortedCanvas
                    imageSrc={round.imageData}
                    progress={smoothProgress}
                    effectType={round.effectType}
                    isRevealed={phase === 'REVEALED'}
                    className="w-full h-full object-cover"
                  />

                  {isDrumrolling && (
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px] flex items-center justify-center">
                      <span
                        style={{ color: primaryColor }}
                        className="font-display text-9xl font-black drop-shadow-[0_10px_25px_rgba(0,0,0,0.9)] animate-ping"
                      >
                        {drumrollSec}
                      </span>
                    </div>
                  )}

                  {phase === 'PLAYING' && !isTimeUp && (
                    <div className="absolute bottom-0 left-0 right-0 h-4 bg-black/60 backdrop-blur-sm">
                      <div
                        className="h-full transition-none"
                        style={{
                          width: `${Math.max(0, (1 - smoothProgress) * 100)}%`,
                          background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Character Name Banner Displayed Directly BELOW the Photo when Revealed */}
              {phase === 'REVEALED' && (
                <div
                  style={{
                    backgroundColor: secondaryColor,
                    borderColor: primaryColor,
                  }}
                  className="mt-5 flex items-center justify-center gap-5 px-12 py-3.5 rounded-3xl border-4 text-white shadow-[0_18px_50px_rgba(0,0,0,0.85)] animate-slide-up"
                >
                  <CheckCircle2
                    className="w-11 h-11 shrink-0 stroke-[2.5]"
                    style={{ color: primaryColor }}
                  />
                  <span
                    style={{ color: primaryColor }}
                    className="font-display text-5xl md:text-7xl font-black uppercase tracking-wide"
                  >
                    {round.correctName}
                  </span>
                </div>
              )}

              {phase === 'PLAYING' && round.showHintOnTv && round.hintText && (
                <div
                  style={{
                    backgroundColor: secondaryColor,
                    borderColor: primaryColor,
                  }}
                  className="mt-4 max-w-[620px] w-full border-l-8 text-white px-6 py-3.5 rounded-2xl shadow-2xl flex items-center gap-4 animate-slide-up"
                >
                  <Lightbulb
                    className="w-8 h-8 shrink-0"
                    style={{ color: primaryColor }}
                  />
                  <div className="text-left">
                    <span
                      style={{ color: primaryColor }}
                      className="block text-xs font-extrabold uppercase tracking-widest"
                    >
                      PISTA EN PANTALLA
                    </span>
                    <span className="font-bold text-lg md:text-xl leading-snug">
                      {round.hintText}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {showOptionsPanelOnTv && (
              <div className="flex flex-col gap-4 w-full max-w-2xl animate-slide-up">
                <div className="flex items-center justify-between px-1">
                  <div
                    style={{
                      backgroundColor: secondaryColor,
                      borderColor: primaryColor,
                    }}
                    className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full border text-white font-extrabold text-sm uppercase tracking-wider shadow-lg"
                  >
                    <Users className="w-5 h-5" style={{ color: primaryColor }} />
                    <span>{round.totalVotes || 0} RESPUESTAS</span>
                  </div>
                </div>

                {round.options?.map((optionText, idx) => {
                  const style = OPTION_STYLES[idx % 4];
                  const isCorrect =
                    phase === 'REVEALED' && round.correctOptionIndex === idx;
                  const isWrong =
                    phase === 'REVEALED' && round.correctOptionIndex !== idx;

                  const votesForOption = round.voteCounts
                    ? round.voteCounts[idx] || 0
                    : 0;
                  const votePercent =
                    round.totalVotes > 0
                      ? Math.round((votesForOption / round.totalVotes) * 100)
                      : 0;

                  return (
                    <div
                      key={idx}
                      style={{
                        backgroundColor: isCorrect
                          ? secondaryColor
                          : `${secondaryColor}e6`,
                        borderColor: isCorrect ? primaryColor : `${primaryColor}66`,
                      }}
                      className={`relative overflow-hidden rounded-3xl p-5 transition-all duration-500 ${
                        isCorrect
                          ? 'border-4 shadow-[0_0_40px_rgba(212,175,55,0.65)] text-white'
                          : isWrong
                          ? 'border-2 opacity-45 text-white/70'
                          : 'border-2 shadow-[0_12px_35px_rgba(0,0,0,0.65)] text-white'
                      }`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 transition-all duration-700 opacity-30"
                        style={{
                          width: `${votePercent}%`,
                          backgroundColor: isCorrect ? primaryColor : accentColor,
                        }}
                      />

                      <div className="relative z-10 flex items-center justify-between gap-5">
                        <div className="flex items-center gap-5 min-w-0">
                          <div
                            className={`w-14 h-14 rounded-2xl ${style.badgeBg} flex items-center justify-center font-display font-black text-4xl shadow-md shrink-0`}
                          >
                            {style.label}
                          </div>
                          <span
                            style={{
                              color: isCorrect ? primaryColor : '#ffffff',
                            }}
                            className="font-display font-extrabold text-4xl md:text-5xl uppercase tracking-wide truncate"
                          >
                            {optionText}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            style={{ color: primaryColor }}
                            className="font-display font-black text-4xl"
                          >
                            {votePercent}%
                          </span>
                          {isCorrect && (
                            <CheckCircle2
                              className="w-10 h-10"
                              style={{ color: primaryColor }}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= PHASE 4: RANKING / PODIUM ================= */}
      {phase === 'RANKING' && (
        <div className="z-10 flex flex-col items-center justify-center w-full max-w-5xl px-6 mt-14">
          <div
            style={{
              backgroundColor: secondaryColor,
              borderColor: primaryColor,
            }}
            className="inline-flex items-center gap-3 px-9 py-3 rounded-full border-2 text-white font-display font-black text-3xl uppercase tracking-wider shadow-2xl mb-6"
          >
            <Trophy className="w-8 h-8" style={{ color: primaryColor }} />
            <span style={{ color: primaryColor }}>TABLA DE POSICIONES</span>
          </div>

          <div className="w-full flex flex-col gap-3.5">
            {(!gameState.leaderboard || gameState.leaderboard.length === 0) && (
              <div
                style={{
                  backgroundColor: `${secondaryColor}e6`,
                  borderColor: primaryColor,
                }}
                className="text-center py-16 rounded-3xl border-2 text-white text-3xl font-bold shadow-2xl"
              >
                Esperando jugadores...
              </div>
            )}

            {gameState.leaderboard?.slice(0, 7).map((player, idx) => {
              const isFirst = idx === 0;

              return (
                <div
                  key={player.id}
                  style={{
                    backgroundColor: isFirst
                      ? secondaryColor
                      : `${secondaryColor}d9`,
                    borderColor: isFirst ? primaryColor : `${primaryColor}55`,
                  }}
                  className={`flex items-center justify-between px-8 py-4 rounded-3xl transition-all shadow-xl ${
                    isFirst
                      ? 'border-4 shadow-[0_14px_45px_rgba(212,175,55,0.45)] scale-[1.02]'
                      : 'border-2'
                  }`}
                >
                  <div className="flex items-center gap-5">
                    <div
                      style={
                        isFirst
                          ? { backgroundColor: primaryColor, color: '#2b0205' }
                          : {
                              backgroundColor: '#2b0205',
                              color: primaryColor,
                              borderColor: primaryColor,
                            }
                      }
                      className="w-14 h-14 rounded-2xl border flex items-center justify-center font-display font-black text-3xl"
                    >
                      {idx + 1}
                    </div>

                    <div className="flex items-center gap-3.5">
                      <span className="text-3xl">{player.emoji || '🎪'}</span>
                      <span className="font-display font-black text-4xl uppercase tracking-wide text-white">
                        {player.name}
                      </span>
                      {player.streak >= 2 && (
                        <span
                          style={{ backgroundColor: accentColor }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[#2b0205] text-sm font-extrabold"
                        >
                          <Flame className="w-4 h-4 fill-current" />x
                          {player.streak}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{ color: primaryColor }}
                    className="font-display font-black text-4xl tracking-wide"
                  >
                    {player.score.toLocaleString()}{' '}
                    <span className="text-lg font-sans font-bold opacity-80">
                      PTS
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </main>
  );
}
