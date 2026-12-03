import { useState, useRef } from 'react';
import { FileText, ArrowUpRight } from 'lucide-react';
import { Reveal } from './Reveal';

export default function AboutSection() {
  const portraitRef = useRef(null);
  const [cursor, setCursor] = useState({ x: 50, y: 50, active: false });

  const handleMouseMove = (e) => {
    const el = portraitRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setCursor({ x, y, active: true });
  };

  const handleMouseLeave = () => {
    setCursor((prev) => ({ ...prev, active: false }));
  };

  const handleTouchMove = (e) => {
    const el = portraitRef.current;
    if (!el || !e.touches?.[0]) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.touches[0].clientX - rect.left) / rect.width) * 100;
    const y = ((e.touches[0].clientY - rect.top) / rect.height) * 100;
    setCursor({ x, y, active: true });
  };

  const maskStyle = cursor.active
    ? {
        maskImage: `radial-gradient(circle 105px at ${cursor.x}% ${cursor.y}%, black 52%, transparent 100%)`,
        WebkitMaskImage: `radial-gradient(circle 105px at ${cursor.x}% ${cursor.y}%, black 52%, transparent 100%)`,
      }
    : {
        maskImage: 'radial-gradient(circle 0px at 50% 50%, black 0%, transparent 0%)',
        WebkitMaskImage: 'radial-gradient(circle 0px at 50% 50%, black 0%, transparent 0%)',
      };

  return (
    <section id="About" className="py-24 sm:py-32 relative border-t border-white/5 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Centered Top Title */}
        <Reveal className="text-center mb-12 sm:mb-16">
          <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            About Me
          </h2>
        </Reveal>

        {/* 3-Column Layout: Left Name+CTA | Center Portrait | Right Bio+CTA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
          
          {/* Left Column (4 cols): Hi, I'm + Name + Hubungi Saya */}
          <Reveal delay={0.08} className="lg:col-span-4 space-y-5 text-center lg:text-left">
            <h3 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold leading-[1.15] tracking-tight">
              <span className="text-blue-500">Hi, I&apos;m</span>
              <br />
              <span className="bg-gradient-to-b from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                Rafid Muzakki
              </span>
              <br />
              <span className="bg-gradient-to-b from-slate-200 to-slate-500 bg-clip-text text-transparent">
                Putra Andryan
              </span>
            </h3>

            <div className="pt-2 flex justify-center lg:justify-start">
              <a
                href="#Contact"
                className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm shadow-[0_0_25px_rgba(37,99,235,0.45)] hover:shadow-[0_0_35px_rgba(59,130,246,0.65)] transition-all hover:-translate-y-0.5"
              >
                <FileText className="w-4 h-4" />
                <span>Hubungi Saya</span>
              </a>
            </div>
          </Reveal>

          {/* Center Column (4 cols): Photorealistic Cutout + Cursor Spider-Man Spotlight Reveal */}
          <Reveal delay={0.16} className="lg:col-span-4 flex justify-center relative">
            <div className="relative w-72 sm:w-80 aspect-[3/4] flex items-center justify-center group">
              
              {/* Subtle Orbit Rings behind portrait */}
              <div className="absolute w-72 h-72 rounded-full border border-blue-400/15 about-orbit-ring pointer-events-none">
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_10px_#3b82f6]"></span>
              </div>
              <div className="absolute w-56 h-56 rounded-full border border-indigo-400/15 about-orbit-ring-reverse pointer-events-none">
                <span className="absolute bottom-2 right-4 w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_10px_#ef4444]"></span>
              </div>

              {/* Ambient Backlight */}
              <div
                className={`absolute inset-8 rounded-full blur-3xl transition-all duration-500 pointer-events-none ${
                  cursor.active ? 'bg-red-600/25' : 'bg-blue-600/15'
                }`}
              ></div>

              {/* 3:4 Portrait Stage */}
              <div
                ref={portraitRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleMouseLeave}
                className="relative w-full h-full overflow-hidden cursor-none"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 86%, transparent 100%)',
                }}
              >
                {/* Layer 1: Base Clean Portrait (Pure #050510 blended seamlessly with mix-blend-lighten) */}
                <img
                  src="/about-frog-normal.jpg"
                  alt="Rafid Muzakki Putra Andryan"
                  className="w-full h-full object-cover mix-blend-lighten select-none pointer-events-none"
                />

                {/* Layer 2: Pixel-Aligned Photorealistic Spider-Man Suit Reveal under Cursor */}
                <img
                  src="/about-frog-spiderman.jpg"
                  alt="Rafid Muzakki Spider-Man Suit Reveal"
                  className="absolute inset-0 w-full h-full object-cover mix-blend-lighten select-none pointer-events-none transition-opacity duration-150"
                  style={{
                    ...maskStyle,
                    opacity: cursor.active ? 1 : 0,
                  }}
                />

                {/* Cyan Cursor Dot Indicator */}
                {cursor.active && (
                  <span
                    className="absolute w-2.5 h-2.5 -ml-1.25 -mt-1.25 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee] pointer-events-none"
                    style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
                  ></span>
                )}
              </div>
            </div>
          </Reveal>

          {/* Right Column (4 cols): 2 Paragraphs Bio + Lihat Projek */}
          <Reveal delay={0.24} className="lg:col-span-4 space-y-5 text-center lg:text-left">
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Saya adalah <strong className="text-white font-semibold">Backend Developer</strong> yang berfokus pada pengembangan arsitektur sistem yang fungsional sekaligus skalabel. Saya senang memadukan logika kode, perancangan database relasional, dan API untuk membangun aplikasi yang andal.
            </p>

            <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
              Dengan <span className="text-slate-200 font-medium">PHP Native, Laravel, MySQL, dan PostgreSQL</span>, saya mengubah kebutuhan sistem kompleks menjadi layanan backend yang rapi, aman, dan berdampak nyata.
            </p>

            <div className="pt-2 flex justify-center lg:justify-start">
              <a
                href="#Portofolio"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 hover:border-blue-400/50 text-slate-200 hover:text-white font-mono text-xs sm:text-sm transition-all hover:-translate-y-0.5"
              >
                <span>Lihat Projek</span>
                <ArrowUpRight className="w-4 h-4 text-slate-400" />
              </a>
            </div>
          </Reveal>

        </div>
      </div>
    </section>
  );
}
