'use client';

import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SITE_CONFIG } from '@/config/siteConfig';
import { InstagramIcon, YouTubeIcon, TikTokIcon } from '@/components/SocialIcons';

/**
 * Menu do topo da landing. Em outras páginas, passe hrefBase="/" para os links levarem às seções da landing.
 */
export function SiteHeader({
  hrefBase = '',
  onAccess,
  onSocialClick,
}: {
  hrefBase?: string;
  onAccess: () => void;
  onSocialClick?: (name: string) => void;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Glassmorphism Header Navigation — Dark Glass
  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/10 shadow-[0_8px_32px_-4px_rgba(0,0,0,0.5)] transition-all duration-300"
      style={{ background: 'rgba(14,14,18,0.72)', backdropFilter: 'blur(28px) saturate(180%)', WebkitBackdropFilter: 'blur(28px) saturate(180%)' }}
    >
      {/* Top specular rim */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent pointer-events-none z-20" />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-13 flex items-center justify-between">
        {/* Brand Logo */}
        <a
          href={`${hrefBase}#inicio`}
          className="font-semibold text-sm tracking-tight text-white hover:opacity-75 transition-opacity"
        >
          FLMMKR
        </a>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 text-xs font-medium text-white/60">
          <a href={`${hrefBase}#inicio`} className="px-3 py-1 rounded-full hover:text-white hover:bg-white/10 transition-all">
            Início
          </a>
          <a href={`${hrefBase}#treinamentos`} className="px-3 py-1 rounded-full hover:text-white hover:bg-white/10 transition-all">
            Treinamentos
          </a>
          <a href={`${hrefBase}#sobre`} className="px-3 py-1 rounded-full hover:text-white hover:bg-white/10 transition-all">
            Sobre
          </a>
          <a href={`${hrefBase}#diferenciais`} className="px-3 py-1 rounded-full hover:text-white hover:bg-white/10 transition-all">
            Diferenciais
          </a>
          <a href={`${hrefBase}#faq`} className="px-3 py-1 rounded-full hover:text-white hover:bg-white/10 transition-all">
            FAQ
          </a>
          {/* Páginas de plugins e de conteúdos gratuitos: em destaque, como botão. */}
          <a href="/plugins" className="ml-1 whitespace-nowrap px-3 py-1 rounded-full border border-white/15 bg-white/[0.06] text-white/90 hover:text-white hover:bg-white/15 transition-all">
            Plugins
          </a>
          <a href="/conteudos" className="ml-1 whitespace-nowrap px-3 py-1 rounded-full border border-white/15 bg-white/[0.06] text-white/90 hover:text-white hover:bg-white/15 transition-all">
            Conteúdos grátis
          </a>
        </nav>

        {/* Right Side: Social Icons + Acessar button */}
        <div className="hidden md:flex items-center gap-3">
          {/* Social Icons */}
          <div className="hidden lg:flex items-center gap-1.5 mr-1">
            {SITE_CONFIG.social.map((soc) => (
              <a
                key={soc.name}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onSocialClick?.(soc.name)}
                aria-label={soc.name}
                className="w-7 h-7 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-all"
              >
                {soc.name === 'Instagram' && <InstagramIcon className="w-3.5 h-3.5" />}
                {soc.name === 'YouTube' && <YouTubeIcon className="w-3.5 h-3.5" />}
                {soc.name === 'TikTok' && <TikTokIcon className="w-3.5 h-3.5" />}
              </a>
            ))}
          </div>

          {/* Separator */}
          <div className="hidden lg:block w-px h-4 bg-white/15" />

          {/* Acessar button */}
          <button
            onClick={onAccess}
            className="inline-flex items-center justify-center px-4 py-1.5 rounded-full bg-[#0071e3] hover:bg-[#0077ed] text-white text-xs font-semibold shadow-[0_2px_12px_rgba(0,113,227,0.4),inset_0_1px_1px_rgba(255,255,255,0.3)] transition-all active:scale-95"
          >
            Acessar
          </button>
        </div>

        {/* Mobile Menu Button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-1.5 text-white/60 hover:text-white focus:outline-none"
          aria-label="Menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown — Dark Glass */}
      {mobileMenuOpen && (
        <div
          className="md:hidden border-b border-white/10 px-4 py-4 space-y-3 shadow-[0_8px_32px_rgba(0,0,0,0.4)]"
          style={{ background: 'rgba(14,14,18,0.88)', backdropFilter: 'blur(28px)', WebkitBackdropFilter: 'blur(28px)' }}
        >
          <a href={`${hrefBase}#inicio`} onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium text-white/80 py-1">Início</a>
          <a href={`${hrefBase}#treinamentos`} onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium text-white/80 py-1">Treinamentos</a>
          <a href={`${hrefBase}#sobre`} onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium text-white/80 py-1">Sobre</a>
          <a href={`${hrefBase}#diferenciais`} onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium text-white/80 py-1">Diferenciais</a>
          <a href={`${hrefBase}#faq`} onClick={() => setMobileMenuOpen(false)} className="block text-sm font-medium text-white/80 py-1">FAQ</a>
          <a href="/plugins" onClick={() => setMobileMenuOpen(false)} className="inline-block mt-1 mr-2 px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.06] text-sm font-medium text-white">Plugins</a>
          <a href="/conteudos" onClick={() => setMobileMenuOpen(false)} className="inline-block mt-1 px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.06] text-sm font-medium text-white">Conteúdos grátis</a>
          <div className="pt-3 border-t border-white/10 flex items-center gap-3">
            {/* Social icons on mobile */}
            {SITE_CONFIG.social.map((soc) => (
              <a
                key={soc.name}
                href={soc.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={soc.name}
                className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-white/50 hover:text-white hover:border-white/40 transition-all"
              >
                {soc.name === 'Instagram' && <InstagramIcon className="w-3.5 h-3.5" />}
                {soc.name === 'YouTube' && <YouTubeIcon className="w-3.5 h-3.5" />}
                {soc.name === 'TikTok' && <TikTokIcon className="w-3.5 h-3.5" />}
              </a>
            ))}
            <button
              onClick={() => { setMobileMenuOpen(false); onAccess(); }}
              className="ml-auto px-5 py-2 rounded-full bg-[#0071e3] text-white text-xs font-semibold shadow-[0_2px_12px_rgba(0,113,227,0.35)]"
            >
              Acessar
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
