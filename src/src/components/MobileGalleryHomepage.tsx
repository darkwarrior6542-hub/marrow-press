import { ArrowRight, Box, Headphones, Lock, ShieldCheck, ShoppingBag, Search, User } from 'lucide-react';
import { motion } from 'motion/react';
import { formatPrice, Poster, PosterCategory, WebsiteSettings } from '../types';
import { PosterArtwork } from './PosterArtwork';
import { ActiveSection } from './Navbar';

interface MobileGalleryHomepageProps {
  posters: Poster[];
  settings: WebsiteSettings;
  wishlistCount: number;
  cartCount: number;
  onNavigate: (target: ActiveSection) => void;
  onSelectCategory: (category: PosterCategory) => void;
  onSelectPoster: (poster: Poster) => void;
  onOpenCart: () => void;
  onOpenSearch?: () => void;
  onQuickAdd: (poster: Poster) => void;
}

const GALLERY_CATEGORIES: {
  title: string;
  categoryQuery: PosterCategory;
  fallbackImage: string;
}[] = [
  {
    title: 'Scenery',
    categoryQuery: 'Nature & Sceneries',
    fallbackImage: '/src/assets/images/cat_nature_sceneries_1796061565299.jpg',
  },
  {
    title: 'Cars',
    categoryQuery: 'Automotive Art',
    fallbackImage: '/src/assets/images/cat_automotive_art_1796061564098.jpg',
  },
  {
    title: 'Anime',
    categoryQuery: 'Anime',
    fallbackImage: '/assets/aistudio/8c404c236ac042ad7fa5e9243fe5a246_c9325913.jpg',
  },
  {
    title: 'Islamic Art',
    categoryQuery: 'Islamic Calligraphy',
    fallbackImage: '/src/assets/images/cat_islamic_calligraphy_1796061564892.jpg',
  },
  {
    title: 'Minimalist',
    categoryQuery: 'Minimalist & Abstract',
    fallbackImage: '/src/assets/images/poster_bauhaus_geometry_1796053356133.jpg',
  },
  {
    title: 'Portraits',
    categoryQuery: 'Portraits & Sketches',
    fallbackImage: '/src/assets/images/cat_portraits_sketches_1796061565090.jpg',
  },
];

export function MobileGalleryHomepage({
  posters,
  settings,
  cartCount,
  onNavigate,
  onSelectCategory,
  onSelectPoster,
  onOpenCart,
  onOpenSearch,
}: MobileGalleryHomepageProps) {
  const siteName = settings.siteName || 'Vellum & Frame';

  const featuredPosters = posters.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#F5EBDD] text-[#17120F] antialiased selection:bg-[#D6A04D] selection:text-[#17120F]">
      {/* 3. Mobile Header & Navigation (64px, Deep Espresso #17120F) */}
      <header className="sticky top-0 z-40 bg-[#17120F] text-[#F5EBDD] h-16 px-4 flex items-center justify-between border-b border-[#292019]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-editorial text-xl font-medium tracking-tight text-[#F5EBDD] cursor-pointer"
        >
          {siteName}
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#D6A04D] ml-1 align-super" />
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (onOpenSearch) onOpenSearch();
              else onNavigate('shop');
            }}
            aria-label="Search"
            className="w-9 h-9 flex items-center justify-center text-[#F5EBDD] hover:text-[#D6A04D] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('account')}
            aria-label="Account"
            className="w-9 h-9 flex items-center justify-center text-[#F5EBDD] hover:text-[#D6A04D] transition-colors cursor-pointer"
          >
            <User className="w-4 h-4" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Shopping Bag"
            className="relative w-9 h-9 flex items-center justify-center text-[#F5EBDD] hover:text-[#D6A04D] transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.75} />
            {cartCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#D6A04D] text-[#17120F] text-[10px] font-mono font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </header>

      <main>
        {/* 4. Hero Section (Dark Walnut #292019, Playfair Serif, Antique Gold #D6A04D) */}
        <section className="relative bg-[#292019] text-[#F5EBDD] pt-8 pb-10 px-4 overflow-hidden">
          <div className="max-w-md mx-auto text-center space-y-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-2"
            >
              <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#D6A04D]">
                Curated Art Gallery
              </p>
              <h1 className="font-editorial text-3xl sm:text-4xl font-normal tracking-tight text-[#F5EBDD]">
                Vellum &amp; <span className="text-[#D6A04D] italic">Frame</span>
              </h1>
              <p className="font-editorial text-lg sm:text-xl font-normal text-[#F5EBDD]/90">
                Art That Gives Your Space a Story.
              </p>
              <p className="text-xs sm:text-sm text-[#B9A58E] leading-relaxed max-w-xs mx-auto">
                Discover thoughtfully selected art prints designed to bring character, beauty and meaning to your walls.
              </p>
            </motion.div>

            {/* Hero Featured Artwork Showcase Frame */}
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="pt-3"
            >
              <div className="bg-[#17120F] p-2.5 rounded-sm shadow-[0_20px_40px_-16px_rgba(0,0,0,0.6)]">
                <div className="bg-[#F5EBDD] p-2">
                  <div className="aspect-[3/4] w-full overflow-hidden bg-[#EAE0D0]">
                    {posters[0] ? (
                      <button
                        type="button"
                        onClick={() => onSelectPoster(posters[0])}
                        className="w-full h-full block cursor-pointer"
                      >
                        <PosterArtwork
                          imageUrl={posters[0].imageUrl}
                          title={posters[0].title}
                          fit="contain"
                          priority
                        />
                      </button>
                    ) : (
                      <div className="w-full h-full bg-[#EAE0D0]" />
                    )}
                  </div>
                </div>
              </div>
            </motion.div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#D6A04D] text-[#17120F] rounded-xs hover:bg-[#c28e3f] transition-colors cursor-pointer shadow-md"
              >
                <span>Explore Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 5. Service Highlights (Warm Ivory #F5EBDD, 2x2 Grid on Mobile) */}
        <section className="bg-[#F5EBDD] border-b border-[#B9A58E]/25 py-5 px-4">
          <div className="max-w-md mx-auto grid grid-cols-2 gap-4 text-center">
            <div className="flex flex-col items-center p-2.5 bg-white/60 rounded-xs border border-[#B9A58E]/20">
              <ShieldCheck className="w-5 h-5 text-[#17120F] mb-1.5" strokeWidth={1.75} />
              <p className="text-xs font-semibold text-[#17120F]">Fast Delivery</p>
              <p className="text-[10px] text-[#B9A58E] mt-0.5">Insured courier dispatch</p>
            </div>

            <div className="flex flex-col items-center p-2.5 bg-white/60 rounded-xs border border-[#B9A58E]/20">
              <Lock className="w-5 h-5 text-[#17120F] mb-1.5" strokeWidth={1.75} />
              <p className="text-xs font-semibold text-[#17120F]">Secure Payments</p>
              <p className="text-[10px] text-[#B9A58E] mt-0.5">COD, Cards &amp; Bank</p>
            </div>

            <div className="flex flex-col items-center p-2.5 bg-white/60 rounded-xs border border-[#B9A58E]/20">
              <Box className="w-5 h-5 text-[#17120F] mb-1.5" strokeWidth={1.75} />
              <p className="text-xs font-semibold text-[#17120F]">Premium Quality</p>
              <p className="text-[10px] text-[#B9A58E] mt-0.5">310gsm cotton rag</p>
            </div>

            <div className="flex flex-col items-center p-2.5 bg-white/60 rounded-xs border border-[#B9A58E]/20">
              <Headphones className="w-5 h-5 text-[#17120F] mb-1.5" strokeWidth={1.75} />
              <p className="text-xs font-semibold text-[#17120F]">Dedicated Support</p>
              <p className="text-[10px] text-[#B9A58E] mt-0.5">WhatsApp concierge</p>
            </div>
          </div>
        </section>

        {/* 6. Artwork Category Section ("Explore Our Collections", 2 Columns) */}
        <section className="bg-[#F5EBDD] py-8 px-4 border-b border-[#B9A58E]/25">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D6A04D]">
                Gallery Directory
              </p>
              <h2 className="font-editorial text-2xl font-normal text-[#17120F] mt-1">
                Explore Our Collections
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {GALLERY_CATEGORIES.map((cat) => {
                const matchedPoster = posters.find(
                  (p) => p.category.toLowerCase() === cat.categoryQuery.toLowerCase()
                );
                const imageUrl = matchedPoster ? matchedPoster.imageUrl : cat.fallbackImage;

                return (
                  <button
                    key={cat.title}
                    type="button"
                    onClick={() => onSelectCategory(cat.categoryQuery)}
                    className="group bg-white rounded-xs overflow-hidden border border-[#B9A58E]/25 shadow-xs text-left cursor-pointer flex flex-col active:scale-[0.98] transition-transform"
                  >
                    <div className="aspect-[4/3] w-full bg-[#EAE0D0] overflow-hidden relative">
                      <PosterArtwork
                        imageUrl={imageUrl}
                        title={cat.title}
                        fit="cover"
                      />
                    </div>
                    <div className="p-3 text-center bg-white">
                      <h3 className="font-editorial text-sm font-medium text-[#17120F] group-hover:text-[#D6A04D] transition-colors">
                        {cat.title}
                      </h3>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 7. Featured Artwork / Product Showcase ("Featured Art", uncropped contain, strictly Image, Title, Price) */}
        <section className="bg-[#F5EBDD] py-10 px-4 border-b border-[#B9A58E]/25">
          <div className="max-w-md mx-auto">
            <div className="text-center mb-6">
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D6A04D]">
                Curated Masterpieces
              </p>
              <h2 className="font-editorial text-2xl font-normal text-[#17120F] mt-1">
                Featured Art
              </h2>
            </div>

            <div className="space-y-8">
              {featuredPosters.map((poster) => (
                <article
                  key={`feat-${poster.id}`}
                  className="bg-white rounded-xs border border-[#B9A58E]/30 p-4 shadow-sm flex flex-col gap-3"
                >
                  <button
                    type="button"
                    onClick={() => onSelectPoster(poster)}
                    aria-label={`View ${poster.title}`}
                    className="w-full aspect-[4/5] bg-[#EAE0D0] p-3 flex items-center justify-center overflow-hidden rounded-xs cursor-pointer focus:outline-none"
                  >
                    <div className="w-full h-full bg-[#17120F] p-2 shadow-md">
                      <div className="w-full h-full bg-[#F5EBDD] p-1.5">
                        <div className="w-full h-full overflow-hidden bg-[#FAF6F0]">
                          <PosterArtwork
                            imageUrl={poster.imageUrl}
                            title={poster.title}
                            fit="contain"
                          />
                        </div>
                      </div>
                    </div>
                  </button>

                  <div className="text-center space-y-1">
                    <button
                      type="button"
                      onClick={() => onSelectPoster(poster)}
                      className="w-full text-center cursor-pointer"
                    >
                      <h3 className="font-editorial text-base font-medium text-[#17120F] leading-snug hover:text-[#D6A04D] transition-colors">
                        {poster.title}
                      </h3>
                    </button>
                    <p className="text-sm font-semibold text-[#D6A04D] tabular-nums">
                      {poster.basePricePkr > 0 ? formatPrice(poster.basePricePkr) : 'Price on Request'}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.14em] bg-[#17120F] text-[#F5EBDD] rounded-xs hover:bg-[#292019] transition-colors cursor-pointer shadow-md"
              >
                <span>View All Artwork</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 8. Lifestyle / Interior Showcase ("Art That Inspires.") */}
        <section className="relative bg-[#292019] text-[#F5EBDD] py-12 px-4 overflow-hidden">
          <div className="max-w-md mx-auto text-center space-y-4">
            <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-[#D6A04D]">
              Interior Styling
            </p>
            <h2 className="font-editorial text-2xl sm:text-3xl font-normal text-[#F5EBDD]">
              Art That Inspires.
            </h2>
            <p className="text-xs sm:text-sm text-[#B9A58E] leading-relaxed max-w-xs mx-auto">
              Transform your walls into a space that reflects your style and personality with our museum-grade archival editions.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('collections')}
                className="inline-flex items-center justify-center gap-2 px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] bg-[#D6A04D] text-[#17120F] rounded-xs hover:bg-[#c28e3f] transition-colors cursor-pointer"
              >
                <span>Discover More</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* 9. Final Collection Banner ("Find Art That Feels Like You.") */}
        <section className="bg-[#17120F] text-[#F5EBDD] py-10 px-4 text-center border-t border-[#292019]">
          <div className="max-w-md mx-auto space-y-3">
            <h2 className="font-editorial text-2xl font-normal text-[#F5EBDD]">
              Find Art That Feels Like You.
            </h2>
            <p className="text-xs text-[#B9A58E]">
              Handcrafted frames and archival cotton prints.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shop')}
                className="inline-flex items-center justify-center gap-2 px-8 py-3 text-xs font-semibold uppercase tracking-[0.14em] bg-[#D6A04D] text-[#17120F] rounded-xs hover:bg-[#c28e3f] transition-colors cursor-pointer"
              >
                <span>Browse Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer (Deep Espresso #17120F, Warm Ivory text, Gold accents) */}
      <footer className="bg-[#17120F] text-[#F5EBDD] border-t border-[#292019] py-10 px-4">
        <div className="max-w-md mx-auto space-y-6 text-center">
          <div className="space-y-1">
            <span className="font-editorial text-xl font-medium tracking-tight text-[#F5EBDD]">
              {siteName}
            </span>
            <p className="text-[11px] text-[#B9A58E]">
              Archival wall art and custom framed poster editions.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#F5EBDD]/80">
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="hover:text-[#D6A04D] transition-colors cursor-pointer"
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => onNavigate('collections')}
              className="hover:text-[#D6A04D] transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help-centre')}
              className="hover:text-[#D6A04D] transition-colors cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => onNavigate('track')}
              className="hover:text-[#D6A04D] transition-colors cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => onNavigate('help-centre')}
              className="hover:text-[#D6A04D] transition-colors cursor-pointer"
            >
              FAQ
            </button>
          </div>

          <div className="pt-4 border-t border-[#292019] text-[10px] text-[#B9A58E]">
            <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
