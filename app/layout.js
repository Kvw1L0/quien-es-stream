import './globals.css';
import {
  Cinzel,
  Barlow_Condensed,
  Bebas_Neue,
  Anton,
  Luckiest_Guy,
  Montserrat,
  Plus_Jakarta_Sans,
} from 'next/font/google';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-cinzel',
});

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['600', '700', '800', '900'],
  variable: '--font-barlow',
});

const bebasNeue = Bebas_Neue({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-bebas',
});

const anton = Anton({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-anton',
});

const luckiestGuy = Luckiest_Guy({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-luckiest',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['700', '800', '900'],
  variable: '--font-montserrat',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
});

export const metadata = {
  title: 'VARIETÉ — ¿Quién Es?',
  description: 'Juego televisivo interactivo con código QR y configuración White-Label',
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="es"
      className={`${cinzel.variable} ${barlowCondensed.variable} ${bebasNeue.variable} ${anton.variable} ${luckiestGuy.variable} ${montserrat.variable} ${jakarta.variable}`}
    >
      <body className="antialiased selection:bg-[#d4af37] selection:text-[#3a0004]">
        {children}
      </body>
    </html>
  );
}
