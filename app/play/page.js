'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  CheckCircle2,
  XCircle,
  Sparkles,
  Lightbulb,
} from 'lucide-react';
import DistortedCanvas from '@/components/DistortedCanvas';

const CIRCUS_EMOJIS = ['🎪', '🤡', '🦁', '🎩', '🤹'];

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
    bg: 'bg-gradient-to-r from-[#8b0a14] to-[#5c060c] active:scale-[0.97]',
    badge: 'bg-[#d4af37] text-[#2b0205]',
    border: 'border-[#d4af37]/70',
  },
  {
    label: 'B',
    bg: 'bg-gradient-to-r from-[#9e3b00] to-[#662400] active:scale-[0.97]',
    badge: 'bg-[#ff9900] text-[#2b0205]',
    border: 'border-[#ff9900]/70',
  },
  {
    label: 'C',
    bg: 'bg-gradient-to-r from-[#7a1628] to-[#4a0814] active:scale-[0.97]',
    badge: 'bg-[#f5d77f] text-[#2b0205]',
    border: 'border-[#f5d77f]/70',
  },
  {
    label: 'D',
    bg: 'bg-gradient-to-r from-[#6e0d14] to-[#3d0308] active:scale-[0.97]',
    badge: 'bg-[#d4af37] text-[#2b0205]',
    border: 'border-[#d4af37]/70',
  },
];

const REACTION_EMOJIS = ['🔥', '😂', '🤯', '👏', '❤️', '🎉'];

export default function MobilePlayerPage() {
  const [playerId, setPlayerId] = useState(null);
  const [nickname, setNickname] = useState('');
  const [selectedEmoji, setSelectedEmoji] = useState(CIRCUS_EMOJIS[0]);
  const [isJoined, setIsJoined] = useState(false);
  const [joining, setJoining] = useState(false);

  const [gameState, setGameState] = useState(null);
  const [smoothProgress, setSmoothProgress] = useState(0);
  const [smoothRemainingSec, setSmoothRemainingSec] = useState(0);
  const [drumrollSec, setDrumrollSec] = useState(0);

  const lastTapTimeRef = useRef(0);
  const photoCacheRef = useRef({ photoId: null, imageData: null });

  const syncSnapshotRef = useRef({
    progress: 0,
    remainingMs: 0,
    durationMs: 15000,
    isPaused: false,
    manualProgress: null,
    isDrumrolling: false,
    drumrollRemainingMs: 0,
    syncedAt: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let storedId = null;
    let storedName = null;
    let storedEmoji = null;

    try {
      storedId = localStorage.getItem('quienes_player_id');
      storedName = localStorage.getItem('quienes_player_name');
      storedEmoji = localStorage.getItem('quienes_player_emoji');
    } catch (e) {}

    if (!storedId) {
      storedId = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      try {
        localStorage.setItem('quienes_player_id', storedId);
      } catch (e) {}
    }
    setPlayerId(storedId);
    if (storedName) setNickname(storedName);
    if (storedEmoji && CIRCUS_EMOJIS.includes(storedEmoji)) {
      setSelectedEmoji(storedEmoji);
    }
  }, []);

  useEffect(() => {
    if (!playerId) return;
    let active = true;

    async function poll() {
      try {
        const knownId = photoCacheRef.current.imageData
          ? photoCacheRef.current.photoId || ''
          : '';
        const res = await fetch(
          `/api/game?role=player&playerId=${encodeURIComponent(
            playerId
          )}&knownPhotoId=${encodeURIComponent(knownId)}`,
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
        if (data.me) {
          setIsJoined(true);
        } else {
          setIsJoined(false);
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

    poll();
    const interval = setInterval(() => {
      if (!document.hidden) poll();
    }, 900);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [playerId]);

  useEffect(() => {
    function tick() {
      if (gameState?.phase === 'PLAYING' && gameState?.activeRound) {
        const snap = syncSnapshotRef.current;
        const delta = performance.now() - snap.syncedAt;

        if (snap.isDrumrolling) {
          const dRem = Math.max(0, snap.drumrollRemainingMs - delta);
          setDrumrollSec(Math.ceil(dRem / 1000));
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
          setSmoothProgress(Math.round(prog * 50) / 50);
          setSmoothRemainingSec(Math.ceil(remMs / 1000));
        }
      } else if (gameState?.phase === 'REVEALED') {
        setSmoothProgress(1);
        setSmoothRemainingSec(0);
        setDrumrollSec(0);
      }
    }

    tick();
    const timerId = setInterval(tick, 250);
    return () => clearInterval(timerId);
  }, [gameState?.phase, gameState?.activeRound]);

  async function handleJoin(e) {
    e.preventDefault();
    if (!nickname.trim() || !playerId) return;
    setJoining(true);
    try {
      try {
        localStorage.setItem('quienes_player_name', nickname.trim());
        localStorage.setItem('quienes_player_emoji', selectedEmoji);
      } catch (err) {}

      const res = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'JOIN_PLAYER',
          role: 'player',
          playerId,
          knownPhotoId: photoCacheRef.current.imageData
            ? photoCacheRef.current.photoId
            : null,
          name: nickname.trim(),
          emoji: selectedEmoji,
        }),
      });
      const data = await res.json();
      if (res.ok) {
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
        setIsJoined(true);
      }
    } finally {
      setJoining(false);
    }
  }

  async function handleSelectOption(optionIndex) {
    if (!playerId || !gameState?.activeRound) return;
    const now = Date.now();
    if (now - lastTapTimeRef.current < 180) return;
    lastTapTimeRef.current = now;

    setGameState((prev) => {
      if (!prev || !prev.activeRound) return prev;
      const prevAns =
        prev.me?.lastAnswer?.roundId === prev.activeRound.roundId
          ? prev.me.lastAnswer
          : null;
      return {
        ...prev,
        me: {
          ...(prev.me || { id: playerId, name: nickname }),
          lastAnswer: {
            roundId: prev.activeRound.roundId,
            optionIndex,
            answeredAt: now,
            hasReacted: Boolean(prevAns?.hasReacted),
          },
        },
      };
    });

    try {
      const res = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SUBMIT_ANSWER',
          role: 'player',
          playerId,
          knownPhotoId: photoCacheRef.current.imageData
            ? photoCacheRef.current.photoId
            : null,
          optionIndex,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (
          data.activeRound &&
          !data.activeRound.imageData &&
          photoCacheRef.current.photoId === data.activeRound.photoId
        ) {
          data.activeRound.imageData = photoCacheRef.current.imageData;
        }
        setGameState(data);
      }
    } catch (e) {}
  }

  async function handleSendReaction(emoji) {
    if (!playerId) return;
    setGameState((prev) => {
      if (!prev || !prev.me?.lastAnswer) return prev;
      return {
        ...prev,
        me: {
          ...prev.me,
          lastAnswer: {
            ...prev.me.lastAnswer,
            hasReacted: true,
          },
        },
      };
    });

    try {
      const res = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'SEND_REACTION',
          role: 'player',
          playerId,
          knownPhotoId: photoCacheRef.current.imageData
            ? photoCacheRef.current.photoId
            : null,
          emoji,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (
          data.activeRound &&
          !data.activeRound.imageData &&
          photoCacheRef.current.photoId === data.activeRound.photoId
        ) {
          data.activeRound.imageData = photoCacheRef.current.imageData;
        }
        setGameState(data);
      }
    } catch (e) {}
  }

  const brand = gameState?.brandConfig || {};
  const primaryColor = brand.primaryColor || '#d4af37';
  const secondaryColor = brand.secondaryColor || '#5c060c';
  const accentColor = brand.accentColor || '#ff9900';
  const gameTitle = brand.gameTitle || '¿QUIÉN ES?';
  const bgUrl = brand.backgroundUrl?.trim() || '/variete-bg.jpg';
  const fontCss = FONT_VAR_MAP[brand.fontFamily] || FONT_VAR_MAP.Cinzel;

  // Screen 1: Nickname + 5 Circus Emojis Registration
  if (!isJoined || !gameState?.me) {
    return (
      <main
        className="min-h-screen w-full flex flex-col items-center justify-center p-6 bg-cover bg-center touch-manipulation"
        style={{
          backgroundImage: `url('${bgUrl}')`,
          '--brand-primary': primaryColor,
          '--brand-secondary': secondaryColor,
          '--brand-accent': accentColor,
          '--brand-font': fontCss,
        }}
      >
        <div
          style={{
            backgroundColor: `${secondaryColor}f2`,
            borderColor: primaryColor,
          }}
          className="w-full max-w-sm backdrop-blur-md border-4 rounded-3xl p-7 shadow-[0_20px_60px_rgba(0,0,0,0.85)] mt-20"
        >
          {brand.logoUrl && (
            <img
              src={brand.logoUrl}
              alt={brand.brandName || 'Logo'}
              className="h-14 w-auto object-contain mx-auto mb-3"
            />
          )}

          <div className="text-center mb-5">
            <h1
              style={{ color: primaryColor }}
              className="font-display text-4xl font-black uppercase tracking-wider drop-shadow"
            >
              {gameTitle}
            </h1>
          </div>

          <form onSubmit={handleJoin} className="space-y-5">
            <div>
              <label
                style={{ color: primaryColor }}
                className="block text-xs font-extrabold uppercase tracking-wider mb-1.5"
              >
                Tu Nombre o Apodo
              </label>
              <input
                type="text"
                maxLength={18}
                required
                placeholder="Ej. Camila"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                style={{ borderColor: `${primaryColor}88` }}
                className="w-full px-4 py-3 rounded-2xl bg-black/45 border-2 text-white placeholder-white/40 font-extrabold text-lg focus:outline-none"
              />
            </div>

            <div>
              <label
                style={{ color: primaryColor }}
                className="block text-xs font-extrabold uppercase tracking-wider mb-1.5"
              >
                Elige tu Ícono
              </label>
              <div className="grid grid-cols-5 gap-2.5">
                {CIRCUS_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => setSelectedEmoji(em)}
                    style={
                      selectedEmoji === em
                        ? {
                            backgroundColor: primaryColor,
                            borderColor: '#ffffff',
                          }
                        : {
                            backgroundColor: 'rgba(0,0,0,0.45)',
                            borderColor: `${primaryColor}55`,
                          }
                    }
                    className={`py-2.5 rounded-2xl text-3xl flex items-center justify-center border-2 transition-all touch-manipulation cursor-pointer ${
                      selectedEmoji === em
                        ? 'scale-110 shadow-lg'
                        : 'opacity-75 hover:opacity-100'
                    }`}
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={joining || !nickname.trim()}
              style={{
                background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
                color: '#2b0205',
              }}
              className="w-full py-4 rounded-2xl font-display font-black text-2xl uppercase tracking-wider shadow-xl active:scale-98 disabled:opacity-50 touch-manipulation cursor-pointer"
            >
              {joining ? 'CONECTANDO...' : 'ENTRAR A JUGAR'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const me = gameState.me;
  const phase = gameState.phase;
  const round = gameState.activeRound;
  const myCurrentRoundAnswer =
    round && me.lastAnswer?.roundId === round.roundId ? me.lastAnswer : null;
  const isTimeUp = phase === 'PLAYING' && smoothRemainingSec <= 0;
  const isDrumrolling = phase === 'PLAYING' && round?.isDrumrolling && drumrollSec > 0;
  const multiplier = round?.pointsMultiplier || gameState.settings?.pointsMultiplier || 1;
  const canSendSingleReaction =
    Boolean(myCurrentRoundAnswer) && !myCurrentRoundAnswer.hasReacted;

  return (
    <main
      className="min-h-screen w-full flex flex-col justify-center p-4 pb-8 max-w-md mx-auto select-none touch-manipulation bg-cover bg-center"
      style={{
        backgroundImage: `url('${bgUrl}')`,
        WebkitTapHighlightColor: 'transparent',
        '--brand-primary': primaryColor,
        '--brand-secondary': secondaryColor,
        '--brand-accent': accentColor,
        '--brand-font': fontCss,
      }}
    >
      {/* ================= LOBBY OR RANKING STATE ON MOBILE ================= */}
      {(phase === 'LOBBY' || phase === 'RANKING') && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-2 my-4 gap-4 mt-20">
          <div
            style={{
              backgroundColor: `${secondaryColor}f2`,
              borderColor: primaryColor,
            }}
            className="border-4 rounded-3xl p-7 shadow-2xl w-full"
          >
            <div
              style={{ backgroundColor: `${primaryColor}25` }}
              className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-3 animate-pulse"
            >
              <Sparkles className="w-9 h-9" style={{ color: primaryColor }} />
            </div>
            <h2
              style={{ color: primaryColor }}
              className="font-display text-3xl font-black uppercase mb-1"
            >
              ¡ATENTO A LA PANTALLA!
            </h2>
            <p className="text-amber-100/85 font-bold text-sm">
              Mira la pantalla gigante para seguir la partida y la próxima foto.
            </p>
          </div>
        </div>
      )}

      {/* ================= PLAYING OR REVEALED STATE ================= */}
      {(phase === 'PLAYING' || phase === 'REVEALED') && round && (
        <div className="flex-1 flex flex-col items-center justify-center gap-2.5 my-2 mt-16">
          {/* Top Header Pill SEPARATED above the face frame */}
          <div className="w-full flex flex-wrap items-center justify-center gap-2">
            {multiplier > 1 && (
              <div
                style={{
                  background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
                  color: '#2b0205',
                }}
                className="px-4 py-1 rounded-full border-2 border-white font-display font-black text-lg uppercase shadow"
              >
                ¡PUNTOS x{multiplier}!
              </div>
            )}

            {phase === 'PLAYING' && !isDrumrolling && (
              <div
                style={{
                  backgroundColor:
                    !isTimeUp && smoothRemainingSec <= 5
                      ? accentColor
                      : secondaryColor,
                  borderColor: primaryColor,
                  color:
                    !isTimeUp && smoothRemainingSec <= 5 ? '#2b0205' : primaryColor,
                }}
                className={`px-6 py-1 rounded-full font-display font-black text-2xl uppercase tracking-wider border-2 shadow-lg ${
                  !isTimeUp && smoothRemainingSec <= 5 ? 'animate-bounce' : ''
                }`}
              >
                {isTimeUp ? gameTitle : `${gameTitle} • ${smoothRemainingSec}s`}
              </div>
            )}

            {isDrumrolling && (
              <div
                style={{
                  backgroundColor: secondaryColor,
                  borderColor: primaryColor,
                  color: primaryColor,
                }}
                className="px-6 py-1 rounded-full border-2 font-display font-black text-2xl uppercase tracking-wider shadow-lg animate-drumroll"
              >
                {gameTitle} {drumrollSec}...
              </div>
            )}

            {phase === 'REVEALED' && (
              <div
                style={{
                  backgroundColor: secondaryColor,
                  borderColor: primaryColor,
                  color: primaryColor,
                }}
                className="px-6 py-1 rounded-full border-2 font-display font-black text-2xl uppercase tracking-wider shadow-lg"
              >
                {round.correctName}
              </div>
            )}
          </div>

          {/* Synchronized Distorted Face on Mobile */}
          <div
            style={{
              backgroundColor: secondaryColor,
              borderColor: primaryColor,
            }}
            className={`relative w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-4 p-1.5 shadow-2xl ${
              isDrumrolling ? 'animate-drumroll' : ''
            }`}
          >
            <div className="relative w-full h-full rounded-2xl overflow-hidden bg-[#1a0103]">
              <DistortedCanvas
                imageSrc={round.imageData}
                progress={smoothProgress}
                effectType={round.effectType}
                isRevealed={phase === 'REVEALED'}
                className="w-full h-full object-cover"
              />
              {isDrumrolling && (
                <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                  <span
                    style={{ color: primaryColor }}
                    className="font-display text-7xl font-black animate-ping"
                  >
                    {drumrollSec}
                  </span>
                </div>
              )}
              {phase === 'PLAYING' && !isTimeUp && (
                <div className="absolute bottom-0 left-0 right-0 h-2 bg-black/50">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, (1 - smoothProgress) * 100)}%`,
                      background: `linear-gradient(90deg, ${primaryColor}, ${accentColor})`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Hint Pill on Mobile if Director turned it on */}
          {round.showHintOnTv && round.hintText && (
            <div
              style={{
                backgroundColor: secondaryColor,
                borderColor: primaryColor,
              }}
              className="w-full border-l-4 text-white px-3.5 py-2 rounded-xl shadow flex items-center gap-2 text-xs"
            >
              <Lightbulb
                className="w-4 h-4 shrink-0"
                style={{ color: primaryColor }}
              />
              <span className="font-bold truncate">{round.hintText}</span>
            </div>
          )}

          {/* 1) PLAYING & Timer Running -> 4 Option Buttons with clear highlight on the selected option */}
          {phase === 'PLAYING' && !isTimeUp && (
            <div className="grid grid-cols-1 gap-2.5 w-full mt-1 relative z-30">
              {round.options?.map((optionText, idx) => {
                const style = OPTION_STYLES[idx % 4];
                const isSelected = myCurrentRoundAnswer?.optionIndex === idx;
                const hasSelection =
                  typeof myCurrentRoundAnswer?.optionIndex === 'number';
                return (
                  <button
                    key={idx}
                    type="button"
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      handleSelectOption(idx);
                    }}
                    onClick={() => handleSelectOption(idx)}
                    style={
                      isSelected
                        ? {
                            backgroundColor: secondaryColor,
                            borderColor: primaryColor,
                            boxShadow: `0 0 25px ${primaryColor}99`,
                          }
                        : undefined
                    }
                    className={`w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl ${style.bg} text-left transition-all touch-manipulation cursor-pointer select-none ${
                      isSelected
                        ? 'ring-4 ring-white border-4 scale-[1.03] z-10'
                        : hasSelection
                        ? `border-2 ${style.border} opacity-65 scale-[0.98]`
                        : `border-2 ${style.border} shadow-lg`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 pointer-events-none">
                      <span
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-display font-black text-xl shrink-0 ${
                          isSelected
                            ? 'bg-white text-[#2b0205]'
                            : style.badge
                        }`}
                      >
                        {style.label}
                      </span>
                      <span className="font-display font-black text-white text-xl sm:text-2xl uppercase tracking-wide leading-tight truncate">
                        {optionText}
                      </span>
                    </div>

                    {isSelected && (
                      <CheckCircle2 className="w-7 h-7 text-white shrink-0 pointer-events-none" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 2) PLAYING & Timer Reached 0 -> Waiting for Admin reveal */}
          {phase === 'PLAYING' && isTimeUp && (
            <div
              style={{
                backgroundColor: `${secondaryColor}f2`,
                borderColor: primaryColor,
              }}
              className="w-full border-4 rounded-3xl p-5 text-center shadow-2xl"
            >
              <div
                style={{ color: primaryColor }}
                className="font-display font-black text-2xl uppercase"
              >
                ¡MIRA LA PANTALLA GIGANTE!
              </div>
              <div className="text-amber-100/80 text-xs font-bold mt-1">
                En instantes se revelará quién es el personaje...
              </div>
            </div>
          )}

          {/* 3) REVEALED: Must say strictly "CORRECTO" or "INCORRECTO" */}
          {phase === 'REVEALED' && (
            <div
              style={{
                backgroundColor: `${secondaryColor}f5`,
                borderColor: myCurrentRoundAnswer?.isCorrect
                  ? primaryColor
                  : '#ef4444',
              }}
              className="w-full rounded-3xl p-5 text-center border-4 shadow-2xl text-white"
            >
              {myCurrentRoundAnswer?.isCorrect ? (
                <>
                  <CheckCircle2
                    className="w-11 h-11 mx-auto mb-1"
                    style={{ color: primaryColor }}
                  />
                  <div
                    style={{ color: primaryColor }}
                    className="font-display font-black text-3xl uppercase"
                  >
                    CORRECTO
                  </div>
                  <div className="text-white text-lg font-extrabold mt-0.5 uppercase">
                    {round.correctName}
                  </div>
                </>
              ) : (
                <>
                  <XCircle className="w-11 h-11 text-rose-400 mx-auto mb-1" />
                  <div className="font-display font-black text-3xl uppercase text-rose-400">
                    INCORRECTO
                  </div>
                  <div className="text-amber-100 text-base font-extrabold mt-0.5">
                    Era:{' '}
                    <span style={{ color: primaryColor }} className="uppercase">
                      {round.correctName}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Strictly 1 Emoji Reaction allowed per question AFTER the player has answered */}
          {canSendSingleReaction && (
            <div
              style={{
                backgroundColor: `${secondaryColor}f2`,
                borderColor: primaryColor,
              }}
              className="w-full border-2 rounded-2xl p-2.5 text-center shadow-xl mt-1 relative z-30"
            >
              <div
                style={{ color: primaryColor }}
                className="text-[10px] font-extrabold uppercase tracking-wider mb-1"
              >
                ENVÍA 1 REACCIÓN A LA PANTALLA
              </div>
              <div className="flex items-center justify-around">
                {REACTION_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onTouchEnd={(e) => {
                      e.preventDefault();
                      handleSendReaction(em);
                    }}
                    onClick={() => handleSendReaction(em)}
                    className="text-2xl p-1.5 rounded-xl bg-black/40 active:scale-125 transition-transform touch-manipulation cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
