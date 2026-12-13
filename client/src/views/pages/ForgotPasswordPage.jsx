import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, KeyRound, Eye, EyeOff, ArrowLeft, CheckCircle2 } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { forgotPassword, resetPassword } from '../../services/authService';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await forgotPassword(email.trim());
      setMessage(res.message || 'Check your university inbox for your 6-digit reset code.');
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await resetPassword(email.trim(), otp.trim(), newPassword);
      setMessage(res.message || 'Password updated successfully.');
      setStep(3);
    } catch (err) {
      setError(err.message || 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#DFDFD6] shadow-sm overflow-hidden">
          <div className="bg-[#141413] px-7 py-6 text-white">
            <h1 className="font-display text-2xl font-bold">Reset your password</h1>
            <p className="text-xs text-white/75 mt-1">
              {step === 1 && 'We will send a 6-digit reset code to your verified university email.'}
              {step === 2 && 'Enter the 6-digit code and choose a new password.'}
              {step === 3 && 'Your password has been updated.'}
            </p>
          </div>

          <div className="p-7">
            {error && (
              <div role="alert" className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            {message && step !== 3 && (
              <div className="mb-4 bg-emerald-50 border border-emerald-200 text-[#0E7C5B] px-4 py-3 rounded-xl text-sm">
                {message}
              </div>
            )}

            {step === 1 && (
              <form onSubmit={handleRequestCode} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    University Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu.pk"
                      className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold py-3.5 rounded-xl border border-[#141413]/15 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Sending code...' : 'Send Reset Code'}
                </button>
              </form>
            )}

            {step === 2 && (
              <form onSubmit={handleReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-otp" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    6-Digit Code
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="reset-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reset-new-password" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="reset-new-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8+ chars, upper, lower & number"
                      className="w-full pl-10 pr-11 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((p) => !p)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52524C] hover:text-[#141413] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold py-3.5 rounded-xl border border-[#141413]/15 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Updating password...' : 'Update Password'}
                </button>
              </form>
            )}

            {step === 3 && (
              <div className="text-center space-y-4 py-2">
                <div className="w-12 h-12 rounded-full bg-[#C1F11D] text-[#141413] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-sm text-[#141413] font-medium">{message}</p>
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="w-full bg-[#141413] text-white font-bold py-3 rounded-xl hover:bg-[#2A2A27] cursor-pointer"
                >
                  Go to Sign In
                </button>
              </div>
            )}

            <div className="mt-6 text-center">
              <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#52524C] hover:text-[#141413]">
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
