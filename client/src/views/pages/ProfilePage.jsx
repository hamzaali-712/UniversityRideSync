import { useState, useEffect } from 'react';
import { ShieldCheck, Star, Save, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import StatsCard from '../components/StatsCard';
import { useProfile } from '../../controllers/useProfile';
import { useAuth } from '../../controllers/useAuth';
import { getUserRatingSummary } from '../../services/userService';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { profile, loading, error, saving, saveProfile } = useProfile(updateUser);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [summary, setSummary] = useState({ recentRatings: [], pastRideCount: 0 });

  useEffect(() => {
    if (!user?.id) return;
    getUserRatingSummary(user.id)
      .then((data) => setSummary(data || { recentRatings: [], pastRideCount: 0 }))
      .catch(() => {});
  }, [user?.id]);

  const current = profile || user;

  const startEdit = () => {
    setSaveSuccess('');
    setForm({
      name: current?.name || '',
      phone: current?.phone || '',
      university: current?.university || '',
      department: current?.department || '',
      graduationYear: current?.graduationYear || '',
      vehicleDescription: current?.vehicleDescription || '',
      bio: current?.bio || '',
    });
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await saveProfile(form);
      setEditing(false);
      setSaveSuccess('Profile updated.');
    } catch {
      // handled by useProfile error
    }
  };

  if (loading && !current) {
    return (
      <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-[#DFDFD6] border-t-[#141413] rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  const initials =
    current?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'ST';

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
        {/* Profile Header Card */}
        <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#141413] text-[#C1F11D] text-xl font-extrabold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display text-2xl font-bold text-[#141413]">{current?.name}</h1>
                <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-[#C1F11D] text-[#141413]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified .edu Student
                </span>
              </div>
              <p className="text-sm text-[#52524C] mt-0.5">{current?.email}</p>
              <p className="text-xs text-[#52524C] mt-1">
                {[current?.university, current?.department, current?.graduationYear].filter(Boolean).join(' · ') ||
                  'Add your university and department below'}
              </p>
            </div>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              className="bg-[#141413] hover:bg-[#2A2A27] text-white font-bold text-xs px-5 py-2.5 rounded-full self-start sm:self-center cursor-pointer"
            >
              Edit Profile
            </button>
          )}
        </section>

        {error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
            {error}
          </div>
        )}

        {saveSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 text-[#0E7C5B] px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {saveSuccess}
          </div>
        )}

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatsCard
            title="Peer Rating"
            value={current?.totalRatings > 0 ? `${current.averageRating.toFixed(1)} ★` : 'New'}
            subtitle={current?.totalRatings > 0 ? `From ${current.totalRatings} reviews` : 'No ratings yet'}
            variant="lime"
          />
          <StatsCard
            title="Completed Trips"
            value={summary.pastRideCount || 0}
            subtitle="As driver & passenger"
            variant="dark"
          />
          <StatsCard
            title="Vehicle"
            value={current?.vehicleDescription ? 'Added' : 'Not set'}
            subtitle={current?.vehicleDescription || 'Optional for drivers'}
            variant="light"
          />
        </div>

        {/* Edit Profile Form */}
        {editing && form && (
          <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#141413] mb-4">Update Student Details</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prof-name" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    Full Name
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    Phone
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-uni" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    University
                  </label>
                  <input
                    id="prof-uni"
                    type="text"
                    value={form.university}
                    onChange={(e) => setForm((p) => ({ ...p, university: e.target.value }))}
                    placeholder="e.g. UET Lahore"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-dept" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    Department
                  </label>
                  <input
                    id="prof-dept"
                    type="text"
                    value={form.department}
                    onChange={(e) => setForm((p) => ({ ...p, department: e.target.value }))}
                    placeholder="e.g. Computer Science"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-grad" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    Batch / Year
                  </label>
                  <input
                    id="prof-grad"
                    type="text"
                    value={form.graduationYear}
                    onChange={(e) => setForm((p) => ({ ...p, graduationYear: e.target.value }))}
                    placeholder="e.g. Class of 2027"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="prof-vehicle" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                    Default Vehicle
                  </label>
                  <input
                    id="prof-vehicle"
                    type="text"
                    value={form.vehicleDescription}
                    onChange={(e) => setForm((p) => ({ ...p, vehicleDescription: e.target.value }))}
                    placeholder="e.g. Silver Honda City"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="prof-bio" className="block text-xs font-bold uppercase text-[#52524C] mb-1">
                  Short Commute Bio
                </label>
                <textarea
                  id="prof-bio"
                  rows={2}
                  maxLength={300}
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Typical campus schedule or preferred pickup gates..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none resize-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 text-xs font-bold text-[#52524C] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Recent Peer Reviews */}
        <section className="bg-white rounded-3xl border border-[#DFDFD6] p-6 sm:p-8">
          <h2 className="text-lg font-bold text-[#141413] mb-4">Recent Peer Reviews</h2>
          {summary.recentRatings?.length > 0 ? (
            <div className="space-y-3">
              {summary.recentRatings.map((r) => (
                <div key={r._id} className="p-4 rounded-2xl bg-[#F6F6F1] border border-[#DFDFD6]">
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-sm font-bold text-[#141413]">
                      {r.raterId?.name || 'Verified Student'}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-bold num-tabular">
                      <Star className="w-3.5 h-3.5 fill-[#141413] text-[#141413]" />
                      {r.score}/5
                    </span>
                  </div>
                  {r.rideId && (
                    <p className="text-xs text-[#52524C] mb-1">
                      {r.rideId.origin} → {r.rideId.destination}
                    </p>
                  )}
                  {r.comment && <p className="text-sm text-[#141413]">{r.comment}</p>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#52524C]">No reviews received yet. Complete a campus trip to earn peer ratings.</p>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
