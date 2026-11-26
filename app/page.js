import Link from 'next/link';
import { Tv, Smartphone, Sliders, Palette } from 'lucide-react';

export default function HomePage() {
  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center p-6 bg-cover bg-center relative"
      style={{ backgroundImage: "url('/variete-bg.jpg')" }}
    >
      <div className="pointer-events-none fixed inset-0 bg-black/35" />

      <div className="relative z-10 max-w-5xl w-full text-center my-auto pt-24">
        <h1 className="font-display text-5xl md:text-7xl font-black text-[#f5d77f] uppercase tracking-wider mb-10 drop-shadow-[0_6px_25px_rgba(0,0,0,0.85)]">
          ¿QUIÉN ES EL PERSONAJE?
        </h1>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <Link
            href="/tv"
            className="group p-6 rounded-3xl bg-[#3d0308]/90 backdrop-blur-md border-2 border-[#d4af37] hover:scale-[1.03] transition flex flex-col items-center text-center shadow-[0_15px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#d4af37] to-[#aa7c11] flex items-center justify-center mb-4 group-hover:scale-110 transition shadow-md">
              <Tv className="w-7 h-7 text-[#2b0205]" />
            </div>
            <h2 className="font-display text-2xl font-black text-[#f5d77f] uppercase mb-1">
              Pantalla TV
            </h2>
            <p className="text-xs text-amber-100/80 font-medium">
              Vista escénica para proyectar en la pantalla gigante.
            </p>
          </Link>

          <Link
            href="/play"
            className="group p-6 rounded-3xl bg-[#3d0308]/90 backdrop-blur-md border-2 border-[#d4af37] hover:scale-[1.03] transition flex flex-col items-center text-center shadow-[0_15px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff9900] to-[#cc5500] flex items-center justify-center mb-4 group-hover:scale-110 transition shadow-md">
              <Smartphone className="w-7 h-7 text-white" />
            </div>
            <h2 className="font-display text-2xl font-black text-[#f5d77f] uppercase mb-1">
              Pantalla Jugador
            </h2>
            <p className="text-xs text-amber-100/80 font-medium">
              Vista móvil para quienes escanean el código QR.
            </p>
          </Link>

          <Link
            href="/admin"
            className="group p-6 rounded-3xl bg-[#3d0308]/90 backdrop-blur-md border-2 border-[#d4af37] hover:scale-[1.03] transition flex flex-col items-center text-center shadow-[0_15px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#b8141e] to-[#7a060d] border border-[#d4af37]/50 flex items-center justify-center mb-4 group-hover:scale-110 transition shadow-md">
              <Sliders className="w-7 h-7 text-[#f5d77f]" />
            </div>
            <h2 className="font-display text-2xl font-black text-[#f5d77f] uppercase mb-1">
              Panel Director
            </h2>
            <p className="text-xs text-amber-100/80 font-medium">
              Carga fotos en lote, revela manualmente y controla la partida.
            </p>
          </Link>

          <Link
            href="/configurar"
            className="group p-6 rounded-3xl bg-[#3d0308]/90 backdrop-blur-md border-2 border-[#d4af37] hover:scale-[1.03] transition flex flex-col items-center text-center shadow-[0_15px_40px_rgba(0,0,0,0.65)]"
          >
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ffd500] to-[#e59a24] flex items-center justify-center mb-4 group-hover:scale-110 transition shadow-md">
              <Palette className="w-7 h-7 text-[#2b0205]" />
            </div>
            <h2 className="font-display text-2xl font-black text-[#f5d77f] uppercase mb-1">
              White-Label
            </h2>
            <p className="text-xs text-amber-100/80 font-medium">
              Personaliza logo, telón de fondo, colores y tipografía.
            </p>
          </Link>
        </div>
      </div>
    </main>
  );
}
