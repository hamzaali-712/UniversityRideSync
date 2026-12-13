import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ArrowRight, CheckCircle2 } from 'lucide-react';
import { submitRating } from '../../services/rideService';
import { useAuth } from '../../controllers/useAuth';

const CURRENCY = import.meta.env.VITE_CURRENCY_LABEL || 'PKR';

export default function RideHistoryItem({ ride, onRated }) {
  const { user } = useAuth();
  const isDriver = user?.id && ride.driver?.id === user.id;
  const existingRating = (ride.mySubmittedRatings || [])[0] || null;

  const [showRateForm, setShowRateForm] = useState(false);
  const [selectedScore, setSelectedScore] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submittedRating, setSubmittedRating] = useState(existingRating);

  const canRateDriver =
    !isDriver &&
    ride.status === 'completed' &&
    ride.driver?.id &&
    !submittedRating;

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!ride.driver?.id || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await submitRating(ride.id, ride.driver.id, selectedScore, reviewText);
      setSubmittedRating(res.data || { score: selectedScore, comment: reviewText });
      setShowRateForm(false);
      if (onRated) onRated();
    } catch (err) {
      setSubmitError(err.message || 'Could not submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  const formattedDate = new Date(ride.departureTime).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="bg-white rounded-2xl border border-[#DFDFD6] p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-[#141413] text-base">
              {ride.origin} → {ride.destination}
            </h3>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#ECECE4] text-[#141413] capitalize">
              {ride.status}
            </span>
          </div>
          <p className="text-xs text-[#52524C] num-tabular">
            {formattedDate} · {isDriver ? 'You drove' : `Driver: ${ride.driver?.name}`} ·{' '}
            {ride.costShare > 0 ? `${CURRENCY} ${ride.costShare}` : 'Free Split'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {submittedRating && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0E7C5B] bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl num-tabular">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Rated {submittedRating.score}/5
            </span>
          )}
          {canRateDriver && !showRateForm && (
            <button
              type="button"
              onClick={() => setShowRateForm(true)}
              className="text-xs font-bold bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
            >
              Rate Driver
            </button>
          )}
          <Link
            to={`/rides/${ride.id}`}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#141413] border border-[#DFDFD6] hover:bg-[#F6F6F1] px-3.5 py-2 rounded-xl transition-colors"
          >
            Open
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {showRateForm && (
        <form onSubmit={handleReviewSubmit} className="mt-4 pt-4 border-t border-[#ECECE4] space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#52524C]">Your rating:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setSelectedScore(star)}
                aria-label={`Rate ${star} stars`}
                className="p-1 cursor-pointer"
              >
                <Star
                  className={`w-5 h-5 ${
                    star <= selectedScore ? 'fill-[#141413] text-[#141413]' : 'text-[#CFCFC5]'
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder="Share punctual pickup or ride feedback (optional)"
            maxLength={300}
            className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
          />

          {submitError && <p className="text-xs text-red-600 font-medium">{submitError}</p>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowRateForm(false)}
              className="text-xs font-semibold text-[#52524C] px-3 py-2 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="text-xs font-bold bg-[#141413] text-white px-4 py-2 rounded-xl hover:bg-[#2A2A27] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
