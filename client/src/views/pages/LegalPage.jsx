import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function LegalPage({ type = 'terms' }) {
  const isTerms = type === 'terms';

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="bg-white rounded-3xl border border-[#DFDFD6] p-8 sm:p-10 space-y-6">
          <h1 className="font-display text-3xl font-bold text-[#141413]">
            {isTerms ? 'Terms of Service & Campus Guidelines' : 'Privacy Policy'}
          </h1>

          {isTerms ? (
            <div className="space-y-4 text-sm text-[#52524C] leading-relaxed">
              <p>
                UniRideSync is a student-exclusive peer ride coordination network. Access is restricted to verified holders of active university email addresses (`.edu` / `.edu.pk`).
              </p>
              <p>
                <strong>1. Cost-Sharing Only:</strong> Drivers may request a transparent fuel and parking cost split per seat. Commercial taxi operation without required local licensing is prohibited.
              </p>
              <p>
                <strong>2. Respect & Punctuality:</strong> Both drivers and riders agree to honor confirmed pickup times, communicate schedule changes promptly via ride chat, and withdraw requests early if plans change.
              </p>
              <p>
                <strong>3. Community Accountability:</strong> Mutual ratings reflect verified completed rides. Abusive behavior or misrepresentation of university affiliation results in immediate account removal.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-sm text-[#52524C] leading-relaxed">
              <p>
                We collect only the information needed to verify university membership and coordinate student rides safely: your name, university email, optional department/vehicle details, and ride activity.
              </p>
              <p>
                <strong>Email Protection:</strong> Your university email address is never exposed on public ride listings. Only confirmed ride participants can coordinate via ride-scoped chat threads.
              </p>
              <p>
                <strong>Security:</strong> Passwords are hashed using bcrypt, refresh tokens are stored as SHA-256 hashes, and AI Assistant chat history is strictly isolated per authenticated student account.
              </p>
            </div>
          )}

          <div className="pt-4 border-t border-[#ECECE4]">
            <Link to="/" className="text-sm font-bold text-[#141413] hover:underline">
              ← Return to Home
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
