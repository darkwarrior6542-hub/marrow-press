import { FormEvent, useState } from 'react';
import { Heart, LogOut, Package, User } from 'lucide-react';
import {
  CustomerUserPublic,
  formatPrice,
  Poster,
  TrackedOrderView,
} from '../types';
import { PosterCard } from './PosterCard';

interface AccountViewProps {
  posters: Poster[];
  wishlistIds: string[];
  customerUser: CustomerUserPublic | null;
  customerOrders: TrackedOrderView[];
  onAuthSuccess: (token: string, user: CustomerUserPublic) => void;
  onSignOut: () => void;
  onToggleWishlist: (posterId: string) => void;
  onViewPoster: (poster: Poster) => void;
  onAddPosterToBag: (poster: Poster) => void;
  onTrackOrder: (orderNumber: string, contact: string) => void;
}

export function AccountView({
  posters,
  wishlistIds,
  customerUser,
  customerOrders,
  onAuthSuccess,
  onSignOut,
  onToggleWishlist,
  onViewPoster,
  onAddPosterToBag,
  onTrackOrder,
}: AccountViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const wishlistedPosters = posters.filter((p) => wishlistIds.includes(p.id));

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint =
        mode === 'register' ? '/api/account/register' : '/api/account/login';
      const payload =
        mode === 'register'
          ? { name, email, phone, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        token?: string;
        user?: CustomerUserPublic;
        error?: string;
      };
      if (!res.ok || !data.token || !data.user) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      setPassword('');
    } catch {
      setError('Unable to reach account service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-[#F4F0E8] atelier-paper-texture min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Auth / Profile Box */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-10 border-b border-[#141413]/10">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium uppercase tracking-wider text-[#8C5E2A]">
              Collector Space
            </p>
            <h1 className="mt-1.5 font-editorial text-3xl sm:text-4xl font-medium text-[#141413]">
              {customerUser ? `Welcome, ${customerUser.name}` : 'Account & Wishlist'}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#57554F]">
              {customerUser
                ? 'View your past print orders, jump straight to live tracking, and manage your saved artworks.'
                : 'Sign in or create an account to view your order history across visits and sync your saved wishlist.'}
            </p>
          </div>

          <div className="lg:col-span-7">
            {customerUser ? (
              <div className="bg-white border border-[#141413]/10 rounded-lg p-6 flex flex-wrap items-center justify-between gap-4 shadow-xs">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#1C3D34] text-white flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#141413]">
                      {customerUser.name}
                    </p>
                    <p className="text-xs text-[#57554F]">
                      {customerUser.email} · {customerUser.phone}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#141413]/15 rounded-md text-[#57554F] hover:text-[#141413] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#141413]/10 rounded-lg p-6 shadow-xs">
                <div className="inline-flex p-1 bg-[#ECE9E2] rounded-md mb-5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError('');
                    }}
                    className={`px-4 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      mode === 'login'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#57554F]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError('');
                    }}
                    className={`px-4 py-1.5 text-xs font-medium rounded cursor-pointer ${
                      mode === 'register'
                        ? 'bg-white text-[#141413] shadow-xs'
                        : 'text-[#57554F]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {error && (
                  <div className="mb-4 p-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded">
                    {error}
                  </div>
                )}

                <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                  {mode === 'register' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Bilal Siddiqui"
                          className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#57554F] mb-1">
                          Phone Number
                        </label>
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+92 329 4428773"
                          className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#57554F] mb-1">
                        Password
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="6+ characters"
                        className="w-full px-3 py-2 text-sm border border-[#141413]/15 rounded-md"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 text-xs font-medium bg-[#1C3D34] text-white rounded-md hover:bg-[#142D26] disabled:opacity-50 cursor-pointer"
                  >
                    {submitting
                      ? 'Please wait…'
                      : mode === 'register'
                        ? 'Create Collector Account'
                        : 'Sign In'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Order History (when signed in) */}
        {customerUser && (
          <div>
            <div className="flex items-center gap-2 mb-5">
              <Package className="w-4 h-4 text-[#1C3D34]" />
              <h2 className="font-editorial text-2xl font-medium text-[#141413]">
                Order History ({customerOrders.length})
              </h2>
            </div>

            {customerOrders.length === 0 ? (
              <div className="bg-white border border-[#141413]/10 rounded-lg p-8 text-sm text-[#57554F]">
                No orders matched your account email or phone number yet.
              </div>
            ) : (
              <div className="space-y-3">
                {customerOrders.map((ord) => (
                  <div
                    key={ord.orderNumber}
                    className="bg-white border border-[#141413]/10 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#141413]">
                        {ord.orderNumber}
                      </p>
                      <p className="text-xs text-[#57554F] mt-0.5">
                        {ord.items.map((i) => `${i.quantity}× ${i.title}`).join(', ')}
                      </p>
                      <p className="text-[11px] text-[#78756E] mt-1 uppercase tracking-wider">
                        Status: {ord.status} · {ord.paymentMethod}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-semibold text-[#141413] tabular-nums">
                        {formatPrice(ord.totalPkr)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onTrackOrder(
                            ord.orderNumber,
                            customerUser.phone || customerUser.email
                          )
                        }
                        className="px-3.5 py-2 text-xs font-medium border border-[#1C3D34] text-[#1C3D34] rounded-md hover:bg-[#1C3D34] hover:text-white transition-colors cursor-pointer"
                      >
                        Track Order
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Saved Wishlist */}
        <div>
          <div className="flex items-center gap-2 mb-6">
            <Heart className="w-4 h-4 text-[#1C3D34]" />
            <h2 className="font-editorial text-2xl font-medium text-[#141413]">
              Saved Wishlist ({wishlistedPosters.length})
            </h2>
          </div>

          {wishlistedPosters.length === 0 ? (
            <div className="bg-white border border-[#141413]/10 rounded-lg p-10 text-center">
              <p className="font-editorial text-lg text-[#141413]">
                No saved artworks yet
              </p>
              <p className="mt-1.5 text-sm text-[#57554F]">
                Tap the heart icon on any print in the Shop to save favorites for later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-7">
              {wishlistedPosters.map((poster) => (
                <PosterCard
                  key={poster.id}
                  poster={poster}
                  isWishlisted={true}
                  onToggleWishlist={onToggleWishlist}
                  onViewDetails={onViewPoster}
                  onAddToBag={onAddPosterToBag}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
