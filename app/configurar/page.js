'use client';

import React, { useEffect, useState, useRef } from 'react';
import {
  Palette,
  Upload,
  RotateCcw,
  Download,
  Copy,
  Tv,
  Smartphone,
  Sliders,
  Check,
  Sparkles,
} from 'lucide-react';

const DEFAULT_BRAND = {
  brandName: 'VARIETÉ',
  gameTitle: '¿QUIÉN ES?',
  logoUrl: '',
  logoOutline: false,
  backgroundUrl: '/variete-bg.jpg',
  tvBackgroundUrl: '',
  tvBgFit: 'STAGE', // 'STAGE' | 'COVER' | 'CONTAIN'
  primaryColor: '#d4af37',
  secondaryColor: '#5c060c',
  accentColor: '#ff9900',
  fontFamily: 'Cinzel',
};

const FONT_OPTIONS = [
  { value: 'Cinzel', label: 'Cinzel (Teatro / Varieté Clásico)' },
  { value: 'Barlow Condensed', label: 'Barlow Condensed (TV Broadcast)' },
  { value: 'Bebas Neue', label: 'Bebas Neue (Show Impacto)' },
  { value: 'Anton', label: 'Anton (Titular Gigante)' },
  { value: 'Luckiest Guy', label: 'Luckiest Guy (Juego / Circo)' },
  { value: 'Montserrat', label: 'Montserrat (Moderno)' },
];

async function compressUploadedImage(file, maxDim = 1400, isJpeg = true) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = isJpeg
          ? canvas.toDataURL('image/jpeg', 0.82)
          : canvas.toDataURL('image/png');
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ConfigurarBrandPage() {
  const [cfg, setCfg] = useState(DEFAULT_BRAND);
  const [activeTab, setActiveTab] = useState('play'); // 'play' | 'tv'
  const [statusMsg, setStatusMsg] = useState(null);
  const [saving, setSaving] = useState(false);
  const [previewKey, setPreviewKey] = useState(1);

  const iframeRef = useRef(null);

  useEffect(() => {
    async function loadCurrentBrand() {
      try {
        const saved = localStorage.getItem('whitelabel_brand_config_v1');
        if (saved) {
          setCfg((prev) => ({ ...prev, ...JSON.parse(saved) }));
        }
      } catch (e) {}

      try {
        const res = await fetch(`/api/brand?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.config) {
            setCfg({ ...DEFAULT_BRAND, ...data.config });
          }
        }
      } catch (e) {}
    }
    loadCurrentBrand();
  }, []);

  function updateField(key, value) {
    setCfg((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem('whitelabel_brand_config_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }

  async function handleSaveAndPublish() {
    setSaving(true);
    try {
      try {
        localStorage.setItem('whitelabel_brand_config_v1', JSON.stringify(cfg));
      } catch (e) {}

      const res = await fetch('/api/brand', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config: cfg }),
      });
      if (res.ok) {
        setPreviewKey((k) => k + 1);
        setStatusMsg({
          text: '¡Marca guardada y publicada en vivo para TV, Jugadores y Admin!',
          warn: false,
        });
      } else {
        setStatusMsg({
          text: 'Guardado localmente, pero hubo un problema al sincronizar con el servidor.',
          warn: true,
        });
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefault() {
    if (!confirm('¿Restaurar el tema oficial VARIETÉ por defecto para todos?')) return;
    setSaving(true);
    try {
      try {
        localStorage.removeItem('whitelabel_brand_config_v1');
      } catch (e) {}
      setCfg(DEFAULT_BRAND);
      await fetch('/api/brand', { method: 'DELETE' });
      setPreviewKey((k) => k + 1);
      setStatusMsg({
        text: 'Tema VARIETÉ restaurado por defecto en la nube y en este navegador.',
        warn: false,
      });
    } finally {
      setSaving(false);
    }
  }

  function handleDownloadConfigJs() {
    const content = `// Configuración White-Label generada desde /configurar\nwindow.BRAND_CONFIG = ${JSON.stringify(
      cfg,
      null,
      2
    )};\n`;
    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'brand.config.js';
    a.click();
    URL.revokeObjectURL(a.href);
    setStatusMsg({
      text: 'Archivo brand.config.js descargado correctamente.',
      warn: false,
    });
  }

  async function handleCopyLink(targetPath) {
    const url = `${window.location.origin}${targetPath}`;
    await navigator.clipboard.writeText(url);
    setStatusMsg({
      text: `Enlace de ${targetPath} copiado al portapapeles.`,
      warn: false,
    });
  }

  return (
    <div className="min-h-screen bg-[#0d0f14] text-[#eef1f6] font-sans">
      {/* Header matching loteria-jungle.vercel.app/configurar.html */}
      <header className="px-7 py-4 bg-[#141821] border-b border-[#242a38] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Palette className="w-5 h-5 text-[#d4af37]" />
            Configurador White-Label — ¿Quién Es?
          </h1>
          <p className="text-xs text-[#9ba3b4] mt-0.5">
            Personaliza logo, telón de fondo (Móvil y TV), colores y tipografía sin tocar código.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/play"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#232a3a] border border-[#353f55] hover:bg-[#2d364a] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Smartphone className="w-4 h-4 text-[#d4af37]" />
            Abrir Pantalla Jugador
          </a>
          <a
            href="/tv"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#232a3a] border border-[#353f55] hover:bg-[#2d364a] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Tv className="w-4 h-4 text-[#d4af37]" />
            Abrir Pantalla TV
          </a>
          <a
            href="/admin"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-[#232a3a] border border-[#353f55] hover:bg-[#2d364a] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Sliders className="w-4 h-4 text-[#d4af37]" />
            Abrir Director Admin
          </a>
          <button
            type="button"
            onClick={handleResetDefault}
            className="px-3.5 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restaurar VARIETÉ
          </button>
        </div>
      </header>

      {/* Main 2-column Layout */}
      <main className="max-w-[1440px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Control Panel */}
        <section className="lg:col-span-5 bg-[#141821] border border-[#242a38] rounded-2xl p-5 space-y-5 h-fit">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#8b95a8] pb-1.5 border-b border-[#242a38] mb-3">
              1. Identidad de Marca
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Nombre del Show / Marca
                </label>
                <input
                  type="text"
                  value={cfg.brandName || ''}
                  onChange={(e) => updateField('brandName', e.target.value)}
                  placeholder="Ej: VARIETÉ"
                  className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Título del Juego
                </label>
                <input
                  type="text"
                  value={cfg.gameTitle || ''}
                  onChange={(e) => updateField('gameTitle', e.target.value)}
                  placeholder="Ej: ¿QUIÉN ES?"
                  className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            {/* Optional Floating Logo */}
            <div className="mb-3">
              <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                Logo Adicional (Opcional — URL o sube PNG/SVG transparente)
              </label>
              <input
                type="text"
                value={cfg.logoUrl || ''}
                onChange={(e) => updateField('logoUrl', e.target.value)}
                placeholder="Dejar vacío si el logo ya viene en el telón de fondo"
                className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-sm text-white mb-1.5"
              />
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const dataUrl = await compressUploadedImage(file, 700, false);
                  updateField('logoUrl', dataUrl);
                }}
                className="w-full text-xs text-[#9ba3b4] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#232a3a] file:text-white hover:file:bg-[#2d364a]"
              />
              <label className="flex items-center gap-2 text-xs text-[#c7d0e0] mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.logoOutline)}
                  onChange={(e) => updateField('logoOutline', e.target.checked)}
                />
                <span>Agregar resplandor del color principal alrededor del logo</span>
              </label>
            </div>

            {/* Background Image (Mobile / Default) */}
            <div className="mb-3">
              <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                Imagen de Fondo / Key Visual (Móvil 9:16 o General)
              </label>
              <input
                type="text"
                value={cfg.backgroundUrl || ''}
                onChange={(e) => updateField('backgroundUrl', e.target.value)}
                placeholder="/variete-bg.jpg o https://..."
                className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-sm text-white mb-1.5"
              />
              <input
                type="file"
                accept="image/*"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const dataUrl = await compressUploadedImage(file, 1400, true);
                  updateField('backgroundUrl', dataUrl);
                }}
                className="w-full text-xs text-[#9ba3b4] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#232a3a] file:text-white hover:file:bg-[#2d364a]"
              />
            </div>

            {/* TV Background 16:9 or Smart Stage Framing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Fondo Pantalla TV (Opcional 16:9)
                </label>
                <input
                  type="text"
                  value={cfg.tvBackgroundUrl || ''}
                  onChange={(e) => updateField('tvBackgroundUrl', e.target.value)}
                  placeholder="Vacío = Adapta el fondo principal"
                  className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-xs text-white mb-1.5"
                />
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const dataUrl = await compressUploadedImage(file, 1600, true);
                    updateField('tvBackgroundUrl', dataUrl);
                  }}
                  className="w-full text-[11px] text-[#9ba3b4] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-semibold file:bg-[#232a3a] file:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Ajuste de Telón en TV (16:9)
                </label>
                <select
                  value={cfg.tvBgFit || 'STAGE'}
                  onChange={(e) => updateField('tvBgFit', e.target.value)}
                  className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-xs text-white"
                >
                  <option value="STAGE">
                    Escenario Teatral 16:9 (Sin cortar logo superior)
                  </option>
                  <option value="COVER">Cubrir Pantalla Completa (Cover)</option>
                  <option value="CONTAIN">Ajustar Completo (Contain)</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Colors & Typography */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#8b95a8] pb-1.5 border-b border-[#242a38] mb-3">
              2. Colores y Tipografía
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-3">
              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Principal (Oro/Bordes)
                </label>
                <div className="flex items-center gap-2 bg-[#0d1017] border border-[#2c3344] rounded-lg px-2.5 py-1.5">
                  <input
                    type="color"
                    value={cfg.primaryColor || '#d4af37'}
                    onChange={(e) => updateField('primaryColor', e.target.value)}
                    className="w-7 h-7 border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-xs font-mono text-[#c7d0e0]">
                    {cfg.primaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Secundario (Fondo/Terciopelo)
                </label>
                <div className="flex items-center gap-2 bg-[#0d1017] border border-[#2c3344] rounded-lg px-2.5 py-1.5">
                  <input
                    type="color"
                    value={cfg.secondaryColor || '#5c060c'}
                    onChange={(e) => updateField('secondaryColor', e.target.value)}
                    className="w-7 h-7 border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-xs font-mono text-[#c7d0e0]">
                    {cfg.secondaryColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                  Acento / Destacado
                </label>
                <div className="flex items-center gap-2 bg-[#0d1017] border border-[#2c3344] rounded-lg px-2.5 py-1.5">
                  <input
                    type="color"
                    value={cfg.accentColor || '#ff9900'}
                    onChange={(e) => updateField('accentColor', e.target.value)}
                    className="w-7 h-7 border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="text-xs font-mono text-[#c7d0e0]">
                    {cfg.accentColor}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#d6dce8] mb-1">
                Tipografía Principal (Google Fonts)
              </label>
              <select
                value={cfg.fontFamily || 'Cinzel'}
                onChange={(e) => updateField('fontFamily', e.target.value)}
                className="w-full bg-[#0d1017] border border-[#2c3344] rounded-lg px-3 py-2 text-sm text-white"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveAndPublish}
              className="py-3 px-4 rounded-xl bg-[#ffd500] hover:bg-[#ffe033] text-[#111111] font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-98 transition"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              {saving ? 'Publicando...' : 'Guardar y Publicar para Todos'}
            </button>

            <button
              type="button"
              onClick={handleDownloadConfigJs}
              className="py-3 px-4 rounded-xl bg-[#25d366] hover:bg-[#32e073] text-[#091d10] font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg active:scale-98 transition"
            >
              <Download className="w-4 h-4" />
              Descargar brand.config.js
            </button>

            <button
              type="button"
              onClick={() => handleCopyLink('/play')}
              className="py-2.5 px-3 rounded-xl bg-[#232a3a] border border-[#353f55] hover:bg-[#2d364a] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar link Jugador (/play)
            </button>

            <button
              type="button"
              onClick={() => handleCopyLink('/tv')}
              className="py-2.5 px-3 rounded-xl bg-[#232a3a] border border-[#353f55] hover:bg-[#2d364a] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
            >
              <Copy className="w-3.5 h-3.5" />
              Copiar link Pantalla TV (/tv)
            </button>
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                statusMsg.warn
                  ? 'bg-amber-400/10 border-amber-400/35 text-amber-200'
                  : 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </section>

        {/* Right Live Preview Panel */}
        <section className="lg:col-span-7 bg-[#141821] border border-[#242a38] rounded-2xl p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('play')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === 'play'
                    ? 'bg-[#ffd500] text-[#111111]'
                    : 'bg-[#232a3a] text-white border border-[#353f55]'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                Vista previa: Pantalla Jugador (/play)
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tv')}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                  activeTab === 'tv'
                    ? 'bg-[#ffd500] text-[#111111]'
                    : 'bg-[#232a3a] text-white border border-[#353f55]'
                }`}
              >
                <Tv className="w-4 h-4" />
                Vista previa: Pantalla TV (/tv)
              </button>
            </div>

            <span className="text-[11px] text-[#9ba3b4] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#ffd500]" />
              Haz clic en &quot;Guardar y Publicar&quot; para refrescar la vista en vivo
            </span>
          </div>

          <div className="relative w-full h-[700px] rounded-xl overflow-hidden border border-[#2c3344] bg-black flex items-center justify-center">
            <iframe
              key={`${activeTab}-${previewKey}`}
              ref={iframeRef}
              src={activeTab === 'play' ? '/play' : '/tv'}
              title="Vista Previa White-Label"
              className="w-full h-full border-0"
            />
          </div>
        </section>
      </main>
    </div>
  );
}
