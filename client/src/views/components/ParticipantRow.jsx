import { Star, ShieldCheck, Check, X } from 'lucide-react';

export default function ParticipantRow({ participant, onAccept, onDecline, loading }) {
  const { id, user, status } = participant;
  const initials =
    user?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST';

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-4 rounded-xl bg-[#F6F6F1] border border-[#DFDFD6]">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-full bg-[#141413] text-[#C1F11D] flex items-center justify-center font-bold text-xs shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="font-bold text-[#141413] text-sm truncate">{user?.name}</p>
            <ShieldCheck className="w-3.5 h-3.5 text-[#0E7C5B] shrink-0" />
          </div>
          <div className="flex items-center gap-2 text-xs text-[#52524C] mt-0.5">
            {user?.university && <span className="truncate">{user.university}</span>}
            {user?.department && (
              <>
                <span>·</span>
                <span className="truncate">{user.department}</span>
              </>
            )}
            <span>·</span>
            {user?.totalRatings > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold text-[#141413] num-tabular">
                <Star className="w-3 h-3 fill-[#141413] text-[#141413]" />
                {user.rating.toFixed(1)}
              </span>
            ) : (
              <span>New Student</span>
            )}
          </div>
        </div>
      </div>

      {status === 'pending' ? (
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => onDecline(id)}
            className="inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-lg border border-red-200 text-red-700 bg-white hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-3.5 h-3.5" />
            Decline
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onAccept(id)}
            className="inline-flex items-center gap-1 text-xs font-bold px-3.5 py-2 rounded-lg bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            Accept
          </button>
        </div>
      ) : (
        <span className="self-start sm:self-center text-xs font-bold text-[#0E7C5B] bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
          Confirmed Seat
        </span>
      )}
    </div>
  );
}
