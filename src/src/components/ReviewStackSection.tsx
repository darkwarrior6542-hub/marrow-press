import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  MessageSquarePlus,
  Quote,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, PanInfo } from 'motion/react';
import { CustomerReview, Poster } from '../types';

interface ReviewStackItem {
  id: string;
  author: string;
  city?: string;
  artwork?: string;
  rating: number;
  title?: string;
  comment: string;
  verified: boolean;
  createdAt?: string;
}

const CURATED_REVIEWS: ReviewStackItem[] = [
  {
    id: 'curated-1',
    author: 'Ali R.',
    city: 'Karachi · Clifton',
    rating: 5,
    title: 'Flawless Framing & Paper Texture',
    comment:
      'Best quality framing I have found in Pakistan. The vellum paper has genuine weight and depth, and the matte black solid frame looks like it belongs in an international gallery.',
    artwork: 'Demon Slayer Ensemble',
    verified: true,
  },
  {
    id: 'curated-2',
    author: 'Zainab M.',
    city: 'Lahore · Gulberg',
    rating: 5,
    title: 'Arrived in 2 Days Without a Scratch',
    comment:
      'Ordered two large architectural prints for our living room. The multi-layer packaging was exceptionally secure and the natural oak finish is warm and authentic.',
    artwork: 'Bergmodernismus Zürich',
    verified: true,
  },
  {
    id: 'curated-3',
    author: 'Bilal K.',
    city: 'Islamabad · F-7',
    rating: 5,
    title: 'Calligraphy Depth is Stunning',
    comment:
      'The Islamic calligraphy print has exquisite ink fidelity. Having custom framing done directly by the studio saved me multiple trips to local framers.',
    artwork: 'Dhikr Calligraphy Trio',
    verified: true,
  },
];

const AUTO_ADVANCE_MS = 7000;

interface ReviewStackSectionProps {
  posters: Poster[];
}

export function ReviewStackSection({ posters }: ReviewStackSectionProps) {
  const [liveReviews, setLiveReviews] = useState<ReviewStackItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exitDirection, setExitDirection] = useState<number>(1);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  // Submission form state
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [posterId, setPosterId] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : { reviews: [] }))
      .then((data: { reviews?: CustomerReview[] }) => {
        if (cancelled || !Array.isArray(data.reviews)) return;
        const mapped: ReviewStackItem[] = data.reviews.map((r) => ({
          id: r.id,
          author: r.customerName,
          city: r.city,
          artwork: r.artworkTitle,
          rating: Math.max(1, Math.min(5, r.rating)),
          comment: r.comment,
          verified: Boolean(r.verifiedPurchase),
          createdAt: r.createdAt,
        }));
        setLiveReviews(mapped);
      })
      .catch(() => {
        // Fallback gracefully to curated reviews
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const reviews = useMemo<ReviewStackItem[]>(() => {
    const merged = [...liveReviews, ...CURATED_REVIEWS];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [liveReviews]);

  const total = reviews.length;

  const clearAutoTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const goNext = useCallback(
    (dir = 1) => {
      if (total <= 1) return;
      clearAutoTimer();
      setExitDirection(dir >= 0 ? 1 : -1);
      setActiveIndex((prev) => (prev + 1) % total);
    },
    [total, clearAutoTimer]
  );

  const goPrev = useCallback(() => {
    if (total <= 1) return;
    clearAutoTimer();
    setExitDirection(-1);
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total, clearAutoTimer]);

  // Auto-advance every 7 seconds, cleanly resetting on every change or pause
  useEffect(() => {
    clearAutoTimer();
    if (total <= 1 || isDragging || isPaused || modalOpen) return;
    timerRef.current = window.setTimeout(() => {
      setExitDirection(1);
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTO_ADVANCE_MS);
    return clearAutoTimer;
  }, [activeIndex, total, isDragging, isPaused, modalOpen, clearAutoTimer]);

  // Keyboard Escape for modal
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false);
    const offsetThreshold = 75;
    const velocityThreshold = 420;
    if (info.offset.x > offsetThreshold || info.velocity.x > velocityThreshold) {
      goNext(1);
    } else if (info.offset.x < -offsetThreshold || info.velocity.x < -velocityThreshold) {
      goNext(-1);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: name.trim(),
          city: city.trim(),
          customerEmail: email.trim(),
          posterId,
          rating,
          comment: comment.trim(),
        }),
      });
      const data = (await res.json()) as { review?: CustomerReview; error?: string };
      if (!res.ok || !data.review) {
        setSubmitError(data.error || 'Could not submit review. Please check your details.');
        return;
      }
      const newItem: ReviewStackItem = {
        id: data.review.id,
        author: data.review.customerName,
        city: data.review.city,
        artwork: data.review.artworkTitle,
        rating: data.review.rating,
        comment: data.review.comment,
        verified: Boolean(data.review.verifiedPurchase),
        createdAt: data.review.createdAt,
      };
      setLiveReviews((prev) => [newItem, ...prev]);
      setActiveIndex(0);
      setName('');
      setCity('');
      setEmail('');
      setPosterId('');
      setRating(5);
      setComment('');
      setSubmitSuccess('Thank you! Your review is now at the front of the stack.');
      window.setTimeout(() => {
        setModalOpen(false);
        setSubmitSuccess('');
      }, 1300);
    } catch {
      setSubmitError('Network error. Please try again in a moment.');
    } finally {
      setSubmitting(false);
    }
  };

  // Pick 3 visible cards: front (0), middle (1), back (2)
  const visibleStack = useMemo(() => {
    if (total === 0) return [];
    const count = Math.min(3, total);
    return Array.from({ length: count }, (_, layer) => {
      const idx = (activeIndex + layer) % total;
      return {
        item: reviews[idx],
        layer,
        idx,
      };
    });
  }, [reviews, activeIndex, total]);

  // Alternating left/right natural paper stack rotations
  const getLayerTransform = (layer: number, indexParity: number) => {
    const dir = indexParity % 2 === 0 ? 1 : -1;
    if (layer === 0) {
      return { rotate: dir * 0.4, x: 0, y: 0, scale: 1, opacity: 1 };
    }
    if (layer === 1) {
      return { rotate: -dir * 3.2, x: -dir * 10, y: 12, scale: 0.96, opacity: 0.92 };
    }
    return { rotate: dir * 4.4, x: dir * 14, y: 22, scale: 0.92, opacity: 0.78 };
  };

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="w-full"
    >
      {/* Compact Header */}
      <div className="text-center max-w-md mx-auto mb-5">
        <div className="inline-flex items-center justify-center gap-0.5 text-[#C5A47E] mb-1">
          {Array.from({ length: 5 }, (_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-current" />
          ))}
        </div>
        <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#141413] tracking-tight">
          What Collectors Say
        </h2>
        <p className="mt-1 text-xs text-[#736F66]">
          Swipe or drag the top card to browse reviews.
        </p>
      </div>

      {/* Stacked Card Deck */}
      <div className="relative mx-auto max-w-md px-3 sm:px-0">
        <div className="relative min-h-[268px] sm:min-h-[248px] flex items-start justify-center pb-7">
          <AnimatePresence initial={false} mode="popLayout">
            {[...visibleStack].reverse().map(({ item, layer, idx }) => {
              const isFront = layer === 0;
              const t = getLayerTransform(layer, idx);
              return (
                <motion.article
                  key={`${item.id}-${layer === 0 ? 'front' : layer}`}
                  style={{
                    zIndex: 30 - layer * 10,
                    transformOrigin: 'center bottom',
                    touchAction: isFront ? 'pan-y' : 'none',
                  }}
                  initial={
                    isFront
                      ? { scale: 0.96, y: 12, opacity: 0.9, rotate: -t.rotate }
                      : { scale: 0.9, y: 26, opacity: 0 }
                  }
                  animate={{
                    rotate: t.rotate,
                    x: t.x,
                    y: t.y,
                    scale: t.scale,
                    opacity: t.opacity,
                  }}
                  exit={{
                    x: exitDirection * 340,
                    rotate: exitDirection * 18,
                    opacity: 0,
                    scale: 0.92,
                    transition: { duration: 0.28, ease: 'easeIn' },
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 280,
                    damping: 24,
                  }}
                  drag={isFront ? 'x' : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.85}
                  onDragStart={() => {
                    if (isFront) setIsDragging(true);
                  }}
                  onDragEnd={isFront ? handleDragEnd : undefined}
                  whileDrag={{ scale: 1.02, cursor: 'grabbing' }}
                  className={`${
                    isFront
                      ? 'relative cursor-grab shadow-[0_18px_36px_-14px_rgba(20,20,19,0.22)] border-[#24241F]/14'
                      : 'absolute inset-x-0 top-0 pointer-events-none shadow-[0_10px_22px_-12px_rgba(20,20,19,0.14)] border-[#24241F]/10'
                  } w-full rounded-sm border bg-[#FFFEFC] p-5 sm:p-6 select-none`}
                >
                  {/* Top Row: Stars + Subtle Quote Mark */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className="flex items-center gap-0.5 text-[#C5A47E]"
                      aria-label={`${item.rating} out of 5 stars`}
                    >
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < item.rating ? 'fill-current' : 'text-[#D8D3C9]'
                          }`}
                        />
                      ))}
                    </div>
                    <Quote
                      aria-hidden="true"
                      className="w-5 h-5 text-[#1F3D2E]/15 shrink-0"
                    />
                  </div>

                  {/* Optional Review Title */}
                  {item.title && (
                    <h3 className="font-editorial text-base font-medium text-[#141413] leading-snug mb-1.5">
                      {item.title}
                    </h3>
                  )}

                  {/* Full Readable Comment — Never Truncated */}
                  <p className="text-[13px] sm:text-sm text-[#3F3D37] leading-relaxed whitespace-pre-line">
                    “{item.comment}”
                  </p>

                  {/* Footer Metadata */}
                  <div className="mt-4 pt-3 border-t border-[#24241F]/8 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-[#141413]">
                        {item.author}
                      </p>
                      {(item.city || item.artwork) && (
                        <p className="text-[11px] text-[#736F66] mt-0.5 leading-snug">
                          {[item.city, item.artwork].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>

                    {item.verified && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-[#1F3D2E] bg-[#1F3D2E]/8 border border-[#1F3D2E]/15 rounded-xs shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Verified
                      </span>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Deck Controls */}
        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {reviews.slice(0, 8).map((r, i) => (
              <button
                key={`dot-${r.id}`}
                type="button"
                aria-label={`View review ${i + 1}`}
                onClick={() => {
                  clearAutoTimer();
                  setExitDirection(i > activeIndex ? 1 : -1);
                  setActiveIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  i === activeIndex % Math.min(8, total)
                    ? 'w-5 bg-[#1F3D2E]'
                    : 'w-1.5 bg-[#24241F]/20 hover:bg-[#24241F]/40'
                }`}
              />
            ))}
            <span className="ml-1 text-[11px] font-mono text-[#736F66] tabular-nums">
              {activeIndex + 1}/{total}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous review"
              className="w-9 h-9 rounded-full border border-[#24241F]/15 bg-white hover:bg-[#EFECE5] text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goNext(1)}
              aria-label="Next review"
              className="w-9 h-9 rounded-full border border-[#24241F]/15 bg-white hover:bg-[#EFECE5] text-[#141413] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Share Your Experience CTA */}
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setSubmitError('');
              setSubmitSuccess('');
              setModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 py-2 text-xs font-medium text-[#1F3D2E] bg-white border border-[#1F3D2E]/25 hover:bg-[#1F3D2E] hover:text-white rounded-xs transition-colors cursor-pointer shadow-xs"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Share Your Experience</span>
          </button>
        </div>
      </div>

      {/* Leave a Review Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 bg-[#141210]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-review-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FAF8F5] border border-[#24241F]/12 rounded-sm p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-[#8C5E2A]">
                    Collector Notes
                  </p>
                  <h3
                    id="leave-review-title"
                    className="mt-0.5 font-editorial text-xl font-medium text-[#141413]"
                  >
                    Share Your Experience
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close review form"
                  className="w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[#524F47] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {submitSuccess ? (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-[#1F3D2E] mx-auto" />
                  <p className="font-editorial text-lg text-[#141413]">
                    Review Added
                  </p>
                  <p className="text-xs text-[#524F47]">{submitSuccess}</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  {submitError && (
                    <div className="p-2.5 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-xs">
                      {submitError}
                    </div>
                  )}

                  {/* Interactive Star Picker */}
                  <div>
                    <label className="block text-xs font-medium text-[#141413] mb-1.5">
                      Your Rating
                    </label>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                        >
                          <Star
                            className={`w-6 h-6 ${
                              star <= rating
                                ? 'text-[#C5A47E] fill-current'
                                : 'text-[#D8D3C9]'
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 text-xs font-mono text-[#736F66]">
                        {rating}/5
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="review-name-input"
                        className="block text-xs font-medium text-[#141413] mb-1"
                      >
                        Your Name *
                      </label>
                      <input
                        id="review-name-input"
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Ayesha K."
                        className="w-full px-3 py-2 text-xs bg-white border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#1F3D2E]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="review-city-input"
                        className="block text-xs font-medium text-[#141413] mb-1"
                      >
                        City (optional)
                      </label>
                      <input
                        id="review-city-input"
                        type="text"
                        maxLength={60}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g., Karachi"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#1F3D2E]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="review-artwork-select"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Artwork Purchased (optional)
                    </label>
                    <select
                      id="review-artwork-select"
                      value={posterId}
                      onChange={(e) => setPosterId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#1F3D2E]"
                    >
                      <option value="">General Studio Experience</option>
                      {posters.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="review-comment-input"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Your Review *
                    </label>
                    <textarea
                      id="review-comment-input"
                      required
                      minLength={6}
                      maxLength={600}
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Tell others about the print quality, framing, or delivery..."
                      className="w-full px-3 py-2 text-xs bg-white border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#1F3D2E] resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="review-email-input"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Order Email (optional · adds Verified badge)
                    </label>
                    <input
                      id="review-email-input"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#24241F]/15 rounded-xs focus:outline-none focus:border-[#1F3D2E]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[44px] py-2.5 text-xs font-medium bg-[#1F3D2E] text-white hover:bg-[#162D22] rounded-xs transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Submitting…' : 'Post Review'}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
