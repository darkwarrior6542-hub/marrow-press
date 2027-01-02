import { useState } from 'react';
import { Menu, MessageCircle, Search, ShoppingBag, X, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_WEBSITE_SETTINGS,
  WebsiteSettings,
  WHATSAPP_DISPLAY,
  WHATSAPP_NUMBER,
} from '../types';

export type ActiveSection =
  | 'home'
  | 'shop'
  | 'explore'
  | 'collections'
  | 'custom-studio'
  | 'help-centre'
  | 'track'
  | 'account'
  | 'policies'
  | 'contact'
  | 'seller';

interface NavbarProps {
  activeView: ActiveSection;
  cartCount: number;
  wishlistCount?: number;
  settings?: WebsiteSettings;
  isAdminLoggedIn?: boolean;
  onNavigate: (target: ActiveSection) => void;
  onOpenCart: () => void;
  onOpenSearch?: () => void;
}

const VALID_TARGETS = new Set<string>([
  'home',
  'shop',
  'explore',
  'collections',
  'custom-studio',
  'help-centre',
  'track',
  'account',
  'policies',
]);

export function Navbar({
  activeView,
  cartCount,
  wishlistCount = 0,
  settings = DEFAULT_WEBSITE_SETTINGS,
  isAdminLoggedIn = false,
  onNavigate,
  onOpenCart,
  onOpenSearch,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [...(settings.navigationItems || DEFAULT_WEBSITE_SETTINGS.navigationItems)]
    .filter((item) => item.visible && VALID_TARGETS.has(item.target))
    .sort((a, b) => a.order - b.order);

  const siteName = settings.siteName || DEFAULT_WEBSITE_SETTINGS.siteName;
  const tagline = settings.tagline ?? DEFAULT_WEBSITE_SETTINGS.tagline;
  const whatsappNumber = settings.whatsappNumber || WHATSAPP_NUMBER;
  const whatsappDisplay = settings.whatsappDisplay || WHATSAPP_DISPLAY;
  const showAnnouncement =
    settings.ordersPaused ||
    (settings.homepageLayout.announcementBannerActive &&
      Boolean(settings.homepageLayout.announcementBannerText?.trim()));
  const announcementText = settings.ordersPaused
    ? settings.ordersPausedMessage ||
      'Ordering is temporarily paused by the studio. Browse freely — checkout will reopen soon.'
    : settings.homepageLayout.announcementBannerText;
  const announcementTarget = settings.homepageLayout.announcementBannerTarget;
  const isSticky = settings.headerStyle !== 'static-minimal';

  const handleNav = (id: ActiveSection) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const handleSearchClick = () => {
    setMobileOpen(false);
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      onNavigate('shop');
      setTimeout(() => {
        document.getElementById('shop-search-input')?.focus();
      }, 120);
    }
  };

  return (
    <header
      className={`${
        isSticky ? 'sticky top-0' : 'relative'
      } z-40 bg-[#F4F0E8]/95 backdrop-blur-md border-b border-[#24241F]/10 transition-colors`}
    >
      {/* Live Top Announcement Ribbon */}
      {showAnnouncement && (
        <div
          className={`px-4 py-1.5 text-center text-[11px] font-medium tracking-wide ${
            settings.ordersPaused
              ? 'bg-[#8C5E2A] text-white'
              : 'bg-[#173D32] text-[#FAF8F5]'
          }`}
        >
          {!settings.ordersPaused &&
          announcementTarget &&
          announcementTarget !== 'none' &&
          VALID_TARGETS.has(announcementTarget) ? (
            <button
              type="button"
              onClick={() => handleNav(announcementTarget as ActiveSection)}
              className="hover:underline underline-offset-4 cursor-pointer"
            >
              {announcementText}
            </button>
          ) : (
            <span>{announcementText}</span>
          )}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4 sm:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('home')}
            aria-label={`${siteName} homepage`}
            className="group flex items-center gap-2.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173D32]"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-[2px] border border-[#173D32]/30 bg-[#173D32] text-[#F4F0E8] font-editorial text-xs font-semibold tracking-tight shrink-0 transition-transform duration-200 group-hover:scale-105">
              V
            </span>
            <span className="flex flex-col items-start leading-none">
              <span className="font-editorial text-[18px] sm:text-[21px] font-semibold tracking-[0.04em] text-[#1A1A17] group-hover:text-[#173D32] transition-colors">
                {siteName}
              </span>
              {settings.showHeaderTagline !== false && tagline && (
                <span className="hidden sm:inline-block mt-0.5 text-[8.5px] font-mono tracking-[0.18em] uppercase text-[#736F66]">
                  {tagline}
                </span>
              )}
            </span>
          </button>
        </div>

        {/* Zone 2: Dynamic Primary Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-[#524F47]"
        >
          {navItems.map((item) => {
            const target = item.target as ActiveSection;
            const isActive = activeView === target;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(target)}
                className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#173D32] ${
                  isActive
                    ? 'text-[#173D32] font-semibold'
                    : 'hover:text-[#24241F]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#173D32] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Search, Admin shortcut, Bag & Mobile menu button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {settings.showHeaderSearch !== false && (
            <button
              type="button"
              onClick={handleSearchClick}
              aria-label="Search artworks"
              title="Search artworks"
              className="w-9 h-9 sm:w-10 sm:h-10 inline-flex items-center justify-center text-[#24241F] hover:text-[#173D32] hover:bg-[#EAE6DC]/60 rounded-full transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
            >
              <Search className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}

          {isAdminLoggedIn && (
            <button
              type="button"
              onClick={() => handleNav('seller')}
              aria-label="Open Admin Control Center"
              title="Admin Control Center"
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32] ${
                activeView === 'seller'
                  ? 'bg-[#173D32] text-white border-[#173D32]'
                  : 'bg-[#EAE6DC]/50 text-[#524F47] hover:text-[#24241F] border-[#24241F]/10 hover:border-[#24241F]/30'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#A58A61]" strokeWidth={1.75} />
              <span>Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="inline-flex items-center gap-1.5 px-2.5 h-8 text-[11px] font-medium bg-[#173D32] text-[#FAF8F5] rounded-full hover:bg-[#112E25] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173D32]"
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span className="min-w-[16px] text-center text-[10.5px] font-mono font-semibold tabular-nums leading-none">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#24241F] rounded-md hover:bg-[#EAE6DC]/80 transition-colors cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-menu"
          className="md:hidden border-t border-[#24241F]/10 bg-[#F4F0E8] px-4 py-3 space-y-1 shadow-lg"
        >
          {settings.showHeaderSearch !== false && (
            <div className="pb-2 mb-2 border-b border-[#24241F]/10">
              <button
                type="button"
                onClick={handleSearchClick}
                className="flex items-center gap-2.5 w-full text-left px-3 py-2 bg-white/70 border border-[#24241F]/15 rounded-sm text-xs text-[#524F47] hover:text-[#24241F]"
              >
                <Search className="w-4 h-4 text-[#A58A61]" />
                <span>Search art prints, styles, or collections...</span>
              </button>
            </div>
          )}

          {navItems.map((item) => {
            const target = item.target as ActiveSection;
            const isActive = activeView === target;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(target)}
                className={`flex items-center justify-between w-full text-left px-3 min-h-[44px] text-sm font-medium rounded-sm transition-colors ${
                  isActive
                    ? 'bg-[#EAE6DC] text-[#173D32] font-semibold'
                    : 'text-[#45433E] hover:bg-black/5'
                }`}
              >
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[#24241F]/10 space-y-1">
            <button
              type="button"
              onClick={() => handleNav('account')}
              className={`flex items-center justify-between w-full text-left px-3 min-h-[44px] text-sm font-medium rounded-sm transition-colors ${
                activeView === 'account'
                  ? 'bg-[#EAE6DC] text-[#173D32]'
                  : 'text-[#45433E] hover:bg-black/5'
              }`}
            >
              <span>My Account</span>
              {wishlistCount > 0 && (
                <span className="text-xs text-[#A58A61] font-mono">
                  {wishlistCount} saved
                </span>
              )}
            </button>

            {isAdminLoggedIn && (
              <button
                type="button"
                onClick={() => handleNav('seller')}
                className={`flex items-center gap-2 w-full text-left px-3 min-h-[44px] text-sm font-medium rounded-sm transition-colors ${
                  activeView === 'seller'
                    ? 'bg-[#173D32] text-white'
                    : 'text-[#173D32] bg-[#EAE6DC]/60 hover:bg-[#EAE6DC]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4 text-[#A58A61]" />
                <span>Admin Control Center</span>
              </button>
            )}

            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                `Hello ${siteName}, I need help choosing or ordering posters.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 w-full px-3 min-h-[44px] text-sm font-medium text-[#173D32] rounded-sm hover:bg-black/5"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp Concierge ({whatsappDisplay})</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
