import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Lock, LogOut, ShieldCheck, User, X } from 'lucide-react';
import { COMPANY_CONTACT } from '../data/chhattisgarhData';
import { AppNotification, BuyerInterestRecord, Language, UiRole, UserProfile } from '../types/morghar';

interface AuthAccountModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  currentUser: UserProfile | null;
  onLoginSuccess: (user: UserProfile) => void;
  onLogout: () => void;
  onSwitchUiRole: (role: UiRole) => void;
  onEnableStaffAccess: (passcode: string) => boolean;
  onDisableStaffAccess: () => void;
  notifications: AppNotification[];
  onMarkNotificationsRead: () => void;
  userInterests: BuyerInterestRecord[];
  onResetDemoData: () => void;
}

export const AuthAccountModal: React.FC<AuthAccountModalProps> = ({
  open,
  onClose,
  lang,
  onChangeLang,
  currentUser,
  onLoginSuccess,
  onLogout,
  onSwitchUiRole,
  onEnableStaffAccess,
  onDisableStaffAccess,
  notifications,
  onMarkNotificationsRead,
  userInterests,
  onResetDemoData,
}) => {
  // Login state
  const [name, setName] = useState('Ravi Kumar Panoure');
  const [mobile, setMobile] = useState('9826100742');
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  // Logged-in account tabs
  const [panelTab, setPanelTab] = useState<'profile' | 'notifications' | 'saved'>('profile');
  const [staffCode, setStaffCode] = useState('');
  const [staffError, setStaffError] = useState('');

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  if (!open) return null;

  const isValidIndianMobile = (digits: string) => /^[6-9]\d{9}$/.test(digits);
  const isValidEmail = (val: string) => !val.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSendOtp = () => {
    setErrorMsg('');
    const cleanMobile = mobile.replace(/\D/g, '');
    if (name.trim().length < 2) {
      setErrorMsg(lang === 'hi' ? 'कृपया अपना पूरा नाम दर्ज करें।' : 'Please enter your full name.');
      return;
    }
    if (!isValidIndianMobile(cleanMobile)) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (6-9 से शुरू)।'
          : 'Enter a valid 10-digit Indian mobile number starting with 6-9.'
      );
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg(lang === 'hi' ? 'ईमेल का प्रारूप सही नहीं है।' : 'Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setErrorMsg(
        lang === 'hi'
          ? 'आगे बढ़ने के लिए नियमों और गोपनीयता सहमति आवश्यक है।'
          : 'You must accept MorGharCG terms and privacy consent to continue.'
      );
      return;
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setOtpInput(otp);
    setOtpSent(true);
    setResendCooldown(30);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (otpInput.trim() !== generatedOtp) {
      setErrorMsg(lang === 'hi' ? 'OTP मेल नहीं खाया। कृपया पुनः जाँचें।' : 'OTP does not match. Please try again.');
      return;
    }

    const cleanMobile = mobile.replace(/\D/g, '');
    const uid = cleanMobile === '9826100742' ? 'usr-demo-user' : `usr-${cleanMobile}`;
    onLoginSuccess({
      uid,
      name: name.trim(),
      mobile: cleanMobile,
      mobileVerified: true,
      email: email.trim() || undefined,
      emailVerified: Boolean(email.trim()),
      consentAcceptedAt: new Date().toISOString(),
      activeUiRole: 'buyer',
      isStaff: false,
    });
    setOtpSent(false);
    setOtpInput('');
  };

  const handleStaffUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError('');
    const ok = onEnableStaffAccess(staffCode.trim());
    if (!ok) {
      setStaffError(
        lang === 'hi'
          ? `अमान्य स्टाफ पासकोड। डेमो कोड: ${COMPANY_CONTACT.staffPasscodeHint}`
          : `Invalid staff passcode. Demo passcode: ${COMPANY_CONTACT.staffPasscodeHint}`
      );
    } else {
      setStaffCode('');
    }
  };

  const relevantNotifications = notifications.filter((n) => {
    if (!currentUser) return false;
    if (n.recipientRole === 'staff') return currentUser.isStaff;
    if (n.recipientUid) return n.recipientUid === currentUser.uid;
    return true;
  });

  const interestedOnly = userInterests.filter(
    (i) => currentUser && i.buyerUid === currentUser.uid && i.state === 'interested'
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-950/45 backdrop-blur-[1px]">
      <div className="relative w-full max-w-md h-full bg-white border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {currentUser
              ? lang === 'hi'
                ? 'मेरा खाता एवं सेटिंग्स'
                : 'Account & Preferences'
              : lang === 'hi'
              ? 'मोबाइल OTP लॉगिन'
              : 'Mobile OTP Sign In'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Preference Strip */}
        <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <span className="text-xs font-medium text-slate-600">
            {lang === 'hi' ? 'भाषा चुनें' : 'Display Language'}
          </span>
          <div className="flex items-center gap-1 p-0.5 bg-slate-200/80 rounded-md">
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                lang === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              हिंदी
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                lang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!currentUser ? (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? 'MorGharCG पर खरीदार और विक्रेता दोनों भूमिकाओं के लिए एक ही सत्यापित मोबाइल खाता उपयोग होता है। अनावश्यक पहचान पत्र नहीं माँगा जाता।'
                  : 'One verified Indian mobile account works for both Buyer and Seller views on MorGharCG. No unnecessary ID documents required at signup.'}
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  {lang === 'hi' ? 'पूरा नाम *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={otpSent}
                  placeholder={lang === 'hi' ? 'अपना पूरा नाम लिखें' : 'Enter your full name'}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B] disabled:bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  {lang === 'hi' ? 'सत्यापित भारतीय मोबाइल नंबर *' : 'Verified Indian Mobile *'}
                </label>
                <div className="flex items-stretch gap-2">
                  <div className="px-3.5 py-2.5 text-sm font-mono font-medium bg-slate-100 border border-slate-300 rounded-lg text-slate-700 shrink-0">
                    +91
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    disabled={otpSent}
                    placeholder="9826100742"
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B] disabled:bg-slate-50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-800 mb-1.5">
                  {lang === 'hi' ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={otpSent}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B] disabled:bg-slate-50"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  disabled={otpSent}
                  className="mt-0.5 rounded border-slate-300 accent-[#8B5A2B]"
                />
                <span>
                  {lang === 'hi'
                    ? 'मैं MorGharCG की गोपनीयता नीति और सत्यापन प्रक्रिया से सहमत हूँ। मेरा मोबाइल नंबर सार्वजनिक लिस्टिंग पर नहीं दिखाया जाएगा।'
                    : 'I consent to MorGharCG privacy and verification terms. My mobile number will never be exposed on public listings.'}
                </span>
              </label>

              {errorMsg && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                  {errorMsg}
                </div>
              )}

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'OTP भेजें' : 'Send Mobile OTP'}
                </button>
              ) : (
                <div className="space-y-4 pt-3 border-t border-slate-200">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    {lang === 'hi' ? 'सत्यापन OTP भेजा गया (डेमो OTP): ' : 'Verification OTP issued (Demo OTP): '}
                    <span className="font-mono font-bold text-[#8B5A2B]">{generatedOtp}</span>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-800 mb-1.5">
                      {lang === 'hi' ? '6 अंकों का OTP दर्ज करें' : 'Enter 6-Digit OTP'}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="w-full px-3.5 py-2.5 text-sm font-mono tracking-widest border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <button
                      type="button"
                      onClick={() => setOtpSent(false)}
                      className="underline hover:text-slate-800 cursor-pointer"
                    >
                      {lang === 'hi' ? 'नंबर बदलें' : 'Change number'}
                    </button>
                    <button
                      type="button"
                      disabled={resendCooldown > 0}
                      onClick={handleSendOtp}
                      className="font-medium text-[#8B5A2B] disabled:text-slate-400 cursor-pointer"
                    >
                      {resendCooldown > 0
                        ? lang === 'hi'
                          ? `${resendCooldown}s में पुनः भेजें`
                          : `Resend in ${resendCooldown}s`
                        : lang === 'hi'
                        ? 'OTP पुनः भेजें'
                        : 'Resend OTP'}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg transition-colors cursor-pointer"
                  >
                    {lang === 'hi' ? 'सत्यापित करें और लॉगिन करें' : 'Verify & Sign In'}
                  </button>
                </div>
              )}
            </form>
          ) : (
            <div className="space-y-6">
              {/* Sub-tabs inside account drawer */}
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPanelTab('profile')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    panelTab === 'profile' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {lang === 'hi' ? 'प्रोफ़ाइल' : 'Profile'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPanelTab('notifications');
                    onMarkNotificationsRead();
                  }}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    panelTab === 'notifications' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {lang === 'hi' ? `सूचनाएँ (${relevantNotifications.length})` : `Alerts (${relevantNotifications.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelTab('saved')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    panelTab === 'saved' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {lang === 'hi' ? `रुचि (${interestedOnly.length})` : `Interested (${interestedOnly.length})`}
                </button>
              </div>

              {panelTab === 'profile' && (
                <div className="space-y-6">
                  {/* Verified Identity Summary */}
                  <div className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2">
                    <div className="flex items-center gap-2 text-slate-900 font-semibold">
                      <User className="w-4 h-4 text-[#8B5A2B]" />
                      <span>{currentUser.name}</span>
                    </div>
                    <div className="text-xs text-slate-600 font-mono">
                      +91 {currentUser.mobile} ·{' '}
                      <span className="text-[#8B5A2B] font-sans font-medium">
                        {lang === 'hi' ? 'OTP सत्यापित' : 'OTP Verified'}
                      </span>
                    </div>
                    {currentUser.email && (
                      <div className="text-xs text-slate-500">{currentUser.email}</div>
                    )}
                  </div>

                  {/* Role Dropdown (UI view only — strictly cannot elevate to staff) */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-800">
                      {lang === 'hi' ? 'इंटरफ़ेस भूमिका चुनें (Buyer / Seller)' : 'Interface View (Buyer / Seller)'}
                    </label>
                    <select
                      value={currentUser.activeUiRole}
                      onChange={(e) => onSwitchUiRole(e.target.value as UiRole)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B]"
                    >
                      <option value="buyer">
                        {lang === 'hi' ? 'खरीदार / किरायेदार व्यू (Buyer)' : 'Buyer / Tenant View'}
                      </option>
                      <option value="seller">
                        {lang === 'hi' ? 'विक्रेता / मालिक व्यू (Seller)' : 'Seller / Owner View'}
                      </option>
                    </select>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {lang === 'hi'
                        ? 'नियम: यह विकल्प केवल आपका इंटरफ़ेस बदलता है। इससे स्टाफ अधिकार या किसी अन्य खाते की पहुँच नहीं मिलती।'
                        : 'Rule: Switching role updates your interface view only. It never grants staff permissions or access to another account.'}
                    </p>
                  </div>

                  {/* Separate Staff Authentication Gate */}
                  <div className="pt-4 border-t border-slate-200 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <Lock className="w-4 h-4 text-slate-700" />
                      <span>
                        {lang === 'hi' ? 'कंपनी स्टाफ सत्यापन (अतिरिक्त लॉगिन)' : 'Company Staff Verification (Separate Gate)'}
                      </span>
                    </div>

                    {currentUser.isStaff ? (
                      <div className="p-3.5 rounded-lg bg-[#8B5A2B]/8 border border-[#8B5A2B]/25 space-y-2.5">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#8B5A2B]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {lang === 'hi'
                              ? `स्टाफ एक्सेस सक्रिय (${currentUser.staffId})`
                              : `Staff Access Active (${currentUser.staffId})`}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={onDisableStaffAccess}
                          className="text-xs font-medium text-slate-700 underline hover:text-slate-900 cursor-pointer"
                        >
                          {lang === 'hi' ? 'स्टाफ सेशन बंद करें' : 'Lock Staff Session'}
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleStaffUnlock} className="space-y-2.5">
                        <p className="text-xs text-slate-600">
                          {lang === 'hi'
                            ? `समीक्षा डैशबोर्ड, लीड फ़ॉलो-अप और शुल्क लेजर के लिए अलग स्टाफ पासकोड दर्ज करें (डेमो: ${COMPANY_CONTACT.staffPasscodeHint})।`
                            : `Enter separate staff passcode for Review Desk, Lead Follow-up, and Fee Ledger (Demo: ${COMPANY_CONTACT.staffPasscodeHint}).`}
                        </p>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={staffCode}
                            onChange={(e) => setStaffCode(e.target.value)}
                            placeholder={COMPANY_CONTACT.staffPasscodeHint}
                            className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
                          />
                          <button
                            type="submit"
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
                          >
                            {lang === 'hi' ? 'अनलॉक' : 'Verify'}
                          </button>
                        </div>
                        {staffError && <p className="text-xs text-red-700">{staffError}</p>}
                      </form>
                    )}
                  </div>

                  {/* Account Footer Actions */}
                  <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={onResetDemoData}
                      className="text-xs text-slate-500 hover:text-slate-800 underline cursor-pointer"
                    >
                      {lang === 'hi' ? 'डेमो डेटा रीसेट करें' : 'Reset Demo Data'}
                    </button>
                    <button
                      type="button"
                      onClick={onLogout}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'लॉग आउट' : 'Sign Out'}</span>
                    </button>
                  </div>
                </div>
              )}

              {panelTab === 'notifications' && (
                <div className="space-y-3">
                  {relevantNotifications.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      {lang === 'hi' ? 'अभी कोई सूचना नहीं है।' : 'No notifications yet.'}
                    </p>
                  ) : (
                    relevantNotifications.map((n) => (
                      <div key={n.id} className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900">
                            {lang === 'hi' ? n.titleHi : n.titleEn}
                          </span>
                          <Bell className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {lang === 'hi' ? n.messageHi : n.messageEn}
                        </p>
                        <div className="text-[11px] font-mono text-slate-400 pt-1">
                          {n.listingPublicId ? `${n.listingPublicId} · ` : ''}
                          {new Date(n.createdAt).toLocaleDateString('en-IN')}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {panelTab === 'saved' && (
                <div className="space-y-3">
                  {interestedOnly.length === 0 ? (
                    <p className="text-sm text-slate-500 py-8 text-center">
                      {lang === 'hi'
                        ? 'आपने अभी किसी प्रॉपर्टी में रुचि दर्ज नहीं की है।'
                        : 'You have not marked any property as Interested yet.'}
                    </p>
                  ) : (
                    interestedOnly.map((item) => (
                      <div key={item.id} className="p-3.5 rounded-lg border border-slate-200 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-slate-500 font-mono">
                          <span>{item.listingPublicId}</span>
                          <span className="inline-flex items-center gap-1 font-sans text-[#8B5A2B] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {item.followUpStatus === 'contacted'
                              ? lang === 'hi'
                                ? 'टीम संपर्क हो चुका'
                                : 'Team Contacted'
                              : lang === 'hi'
                              ? 'टीम फ़ॉलो-अप लंबित'
                              : 'Follow-up Queued'}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-slate-900">{item.listingTitle}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
