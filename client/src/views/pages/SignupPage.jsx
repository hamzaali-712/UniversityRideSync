import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, GraduationCap, ShieldCheck, ArrowRight, Check } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useAuth } from '../../controllers/useAuth';

export default function SignupPage() {
  const { register, verifyOtp, resendOtp, loading, error, setError } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    university: '',
    department: '',
    password: '',
    agreeTerms: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [infoMessage, setInfoMessage] = useState('');
  const otpRefs = useRef([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const update = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const passwordChecks = {
    length: form.password.length >= 8,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /\d/.test(form.password),
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLocalError('');
    setError(null);

    const emailLower = form.email.trim().toLowerCase();
    if (!/\.edu(\.[a-z]{2})?$|\.ac\.[a-z]{2}$/i.test(emailLower.split('@')[1] || '')) {
      setLocalError('Please use a valid university email address (.edu or .edu.pk).');
      return;
    }

    if (!Object.values(passwordChecks).every(Boolean)) {
      setLocalError('Password must be 8+ characters with uppercase, lowercase, and a number.');
      return;
    }

    if (!form.agreeTerms) {
      setLocalError('Please accept the Terms of Service and Privacy Policy.');
      return;
    }

    try {
      const res = await register({
        name: form.name.trim(),
        email: emailLower,
        password: form.password,
        phone: form.phone.trim() || undefined,
        university: form.university.trim() || undefined,
        department: form.department.trim() || undefined,
      });
      setInfoMessage(res.message || `We sent a 6-digit code to ${emailLower}`);
      setResendCooldown(60);
      setStep(2);
    } catch {
      // Handled by AuthContext error
    }
  };

  const handleOtpChange = (index, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otpDigits];
    next[index] = val.slice(-1);
    setOtpDigits(next);
    if (val && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
    setOtpDigits(next);
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLocalError('');
    const otp = otpDigits.join('');
    if (otp.length !== 6) {
      setLocalError('Please enter the complete 6-digit verification code.');
      return;
    }

    try {
      await verifyOtp(form.email.trim().toLowerCase(), otp);
      navigate('/dashboard', { replace: true });
    } catch {
      // Handled by AuthContext
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    setLocalError('');
    try {
      const res = await resendOtp(form.email.trim().toLowerCase());
      setInfoMessage(res.message || 'A fresh verification code was sent.');
      setResendCooldown(60);
    } catch {
      // Handled by AuthContext
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-[#F6F6F1] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-lg bg-white rounded-3xl border border-[#DFDFD6] shadow-sm overflow-hidden">
          <div className="bg-[#141413] px-7 py-6 text-white">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#C1F11D] text-[#141413] mb-3">
              <ShieldCheck className="w-3.5 h-3.5" />
              Step {step} of 2 · Students Only
            </span>
            <h1 className="font-display text-2xl font-bold">
              {step === 1 ? 'Create your university account' : 'Verify your university inbox'}
            </h1>
            <p className="text-xs text-white/75 mt-1">
              {step === 1
                ? 'Active .edu or .edu.pk email required to keep campus rides student-exclusive.'
                : `Enter the 6-digit OTP sent to ${form.email}`}
            </p>
          </div>

          <div className="p-7">
            {displayError && (
              <div role="alert" className="mb-5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                {displayError}
              </div>
            )}

            {infoMessage && step === 2 && !displayError && (
              <div className="mb-5 bg-emerald-50 border border-emerald-200 text-[#0E7C5B] px-4 py-3 rounded-xl text-sm">
                {infoMessage}
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label htmlFor="signup-name" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="signup-name"
                      type="text"
                      required
                      value={form.name}
                      onChange={update('name')}
                      placeholder="e.g. Hamza Ali"
                      className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-email" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    University Email (.edu / .edu.pk)
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="signup-email"
                      type="email"
                      required
                      value={form.email}
                      onChange={update('email')}
                      placeholder="student@uet.edu.pk"
                      className="w-full pl-10 pr-4 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="signup-uni" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                      University (optional)
                    </label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                      <input
                        id="signup-uni"
                        type="text"
                        value={form.university}
                        onChange={update('university')}
                        placeholder="e.g. UET Lahore"
                        className="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="signup-phone" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                      Phone (optional)
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                      <input
                        id="signup-phone"
                        type="tel"
                        value={form.phone}
                        onChange={update('phone')}
                        placeholder="+92 300 1234567"
                        className="w-full pl-10 pr-3 py-3 text-sm rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="signup-password" className="block text-xs font-bold uppercase tracking-wider text-[#52524C] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#52524C]" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={form.password}
                      onChange={update('password')}
                      placeholder="Create a strong password"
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
                  <div className="grid grid-cols-2 gap-1.5 mt-2 text-xs">
                    {[
                      ['length', '8+ characters'],
                      ['upper', 'Uppercase letter'],
                      ['lower', 'Lowercase letter'],
                      ['number', 'Number (0-9)'],
                    ].map(([key, label]) => (
                      <span
                        key={key}
                        className={`inline-flex items-center gap-1 ${
                          passwordChecks[key] ? 'text-[#0E7C5B] font-semibold' : 'text-[#52524C]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                        {label}
                      </span>
                    ))}
                  </div>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#52524C] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.agreeTerms}
                    onChange={update('agreeTerms')}
                    className="mt-0.5 rounded border-[#DFDFD6] accent-[#141413]"
                  />
                  <span>
                    I confirm I am an active university student and agree to the{' '}
                    <Link to="/terms" className="font-bold text-[#141413] underline">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="font-bold text-[#141413] underline">
                      Privacy Policy
                    </Link>.
                  </span>
                </label>

                <button
                  id="signup-submit"
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold py-3.5 rounded-xl border border-[#141413]/15 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Creating account...' : (
                    <>
                      Send Verification Code
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-5">
                <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      aria-label={`Verification digit ${idx + 1}`}
                      className="w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-extrabold rounded-xl border border-[#DFDFD6] bg-[#F6F6F1] focus:bg-white focus:border-[#141413] focus:outline-none num-tabular"
                    />
                  ))}
                </div>

                <button
                  id="verify-otp-submit"
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#C1F11D] hover:bg-[#B2E212] text-[#141413] font-bold py-3.5 rounded-xl border border-[#141413]/15 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Verifying...' : 'Verify & Enter UniRideSync'}
                </button>

                <div className="flex items-center justify-between text-xs text-[#52524C]">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="font-semibold hover:text-[#141413] cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={handleResend}
                    className="font-bold text-[#141413] disabled:opacity-50 cursor-pointer num-tabular"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            <p className="text-center text-sm text-[#52524C] mt-6">
              Already verified?{' '}
              <Link to="/login" className="font-bold text-[#141413] hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
