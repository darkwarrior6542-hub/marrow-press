import { motion } from 'motion/react';
import { DEFAULT_WEBSITE_SETTINGS, Poster, WebsiteSettings } from '../types';
import { PosterArtwork } from './PosterArtwork';

interface HeroSectionProps {
  posters: Poster[];
  heroPosters?: Poster[];
  settings?: WebsiteSettings;
  loading?: boolean;
  onExplore?: () => void;
  onViewAll?: () => void;
  onSelectPoster: (poster: Poster) => void;
}

export function HeroSection({
  posters,
  heroPosters,
  settings = DEFAULT_WEBSITE_SETTINGS,
  onSelectPoster,
}: HeroSectionProps) {
  const siteName =
    settings.siteName?.trim() || DEFAULT_WEBSITE_SETTINGS.siteName;

  const customDesc = settings.homepageLayout?.heroDescription?.trim();
  const customSub = settings.homepageLayout?.heroHeading?.trim();
  const descriptionLine =
    customDesc && customSub && customSub !== 'Curated Art for Living Spaces.'
      ? `${customSub} ${customDesc}`
      : customDesc ||
        settings.description?.trim() ||
        'Archival gallery prints, original drawings, and signature framed wall editions.';

  const accentFrames = (
    heroPosters && heroPosters.length >= 2 ? heroPosters : posters
  ).slice(0, 2);
  const leftAccent = accentFrames[0];
  const rightAccent = accentFrames[1];

  return (
    <section className="relative overflow-hidden bg-[#F4F0E8] atelier-paper-texture border-b border-[#24241F]/10">
      {/* Soft Studio Spotlight & Ambient Light Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 gallery-wall-spotlight"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#A58A61]/14 blur-[95px] atelier-orb-slow"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 w-[24rem] h-[24rem] rounded-full bg-[#173D32]/8 blur-[95px] atelier-orb-reverse"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 lg:py-11">
        <div className="relative flex items-center justify-center gap-6 lg:gap-12">
          {/* Subtle Left Framed Artwork Accent (Desktop only, keeps height compact) */}
          {leftAccent && (
            <motion.button
              type="button"
              initial={{ opacity: 0, x: -12, rotate: -2 }}
              animate={{ opacity: 1, x: 0, rotate: -2 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onSelectPoster(leftAccent)}
              aria-label={`Inspect featured artwork: ${leftAccent.title}`}
              className="hidden lg:block w-24 xl:w-28 shrink-0 group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173D32]"
            >
              <div className="bg-[#1C1C1A] p-1.5 shadow-[0_18px_36px_-14px_rgba(20,20,19,0.32)] transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:rotate-0">
                <div className="bg-[#FAF8F5] p-1.5">
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                    <PosterArtwork
                      imageUrl={leftAccent.imageUrl}
                      title={leftAccent.title}
                      fit="contain"
                      priority
                    />
                  </div>
                </div>
              </div>
            </motion.button>
          )}

          {/* Centered Typographic Hero Emblem with Architectural Brass Framing */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative max-w-2xl mx-auto text-center px-4 sm:px-10 py-3 sm:py-4"
          >
            {/* Architectural Hairline Corner Brackets around Website Name */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t border-l border-[#A58A61]/55"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t border-r border-[#A58A61]/55"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b border-l border-[#A58A61]/55"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b border-r border-[#A58A61]/55"
            />

            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.75rem] font-bold tracking-tight leading-[1.04] text-[#141413] text-balance drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
              {siteName}
            </h1>

            {/* Fine Brass Divider Flourish */}
            <div
              aria-hidden="true"
              className="mt-3 mb-2.5 flex items-center justify-center gap-2.5"
            >
              <span className="h-px w-10 sm:w-14 bg-[#A58A61]/50" />
              <span className="w-1.5 h-1.5 rotate-45 border border-[#8C5E2A]/60" />
              <span className="h-px w-10 sm:w-14 bg-[#A58A61]/50" />
            </div>

            <p className="text-xs sm:text-sm text-[#4A4740] leading-relaxed max-w-lg mx-auto line-clamp-3">
              {descriptionLine}
            </p>
          </motion.div>

          {/* Subtle Right Framed Artwork Accent (Desktop only) */}
          {rightAccent && (
            <motion.button
              type="button"
              initial={{ opacity: 0, x: 12, rotate: 2 }}
              animate={{ opacity: 1, x: 0, rotate: 2 }}
              transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
              onClick={() => onSelectPoster(rightAccent)}
              aria-label={`Inspect featured artwork: ${rightAccent.title}`}
              className="hidden lg:block w-24 xl:w-28 shrink-0 group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173D32]"
            >
              <div className="bg-[#1C1C1A] p-1.5 shadow-[0_18px_36px_-14px_rgba(20,20,19,0.32)] transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:rotate-0">
                <div className="bg-[#FAF8F5] p-1.5">
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFECE5]">
                    <PosterArtwork
                      imageUrl={rightAccent.imageUrl}
                      title={rightAccent.title}
                      fit="contain"
                      priority
                    />
                  </div>
                </div>
              </div>
            </motion.button>
          )}
        </div>
      </div>
    </section>
  );
}
