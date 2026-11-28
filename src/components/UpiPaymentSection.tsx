import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  QrCode,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { COMPANY_CONTACT, formatInr } from '../data/chhattisgarhData';
import {
  Language,
  ListingModule,
  UpiPaymentConfig,
  UpiPaymentSubmission,
  UserProfile,
} from '../types/morghar';

interface UpiPaymentSectionProps {
  lang: Language;
  upiConfig: UpiPaymentConfig;
  currentUser: UserProfile | null;
  prefillAmount?: number;
  prefillModule?: ListingModule;
  onSubmitUtr: (submission: Omit<UpiPaymentSubmission, 'id' | 'submittedAt' | 'status'>) => void;
  onOpenStaffSetup: () => void;
}

export function buildUpiUri(params: {
  upiId: string;
  payeeName: string;
  amountInr?: number;
  note?: string;
}): string {
  const search = new URLSearchParams();
  search.set('pa', params.upiId.trim());
  search.set('pn', params.payeeName.trim() || 'MorGharCG');
  if (params.amountInr && params.amountInr > 0) {
    search.set('am', String(Math.round(params.amountInr)));
  }
  search.set('cu', 'INR');
  if (params.note && params.note.trim()) {
    search.set('tn', params.note.trim().slice(0, 50));
  }
  return `upi://pay?${search.toString()}`;
}

export const UpiPaymentSection: React.FC<UpiPaymentSectionProps> = ({
  lang,
  upiConfig,
  currentUser,
  prefillAmount,
  prefillModule,
  onSubmitUtr,
  onOpenStaffSetup,
}) => {
  const [module, setModule] = useState<ListingModule>(prefillModule || 'sale');
  const [listingPublicId, setListingPublicId] = useState('MGCG-S-1001');
  const [amountInput, setAmountInput] = useState<string>(prefillAmount ? String(prefillAmount) : '5000');
  const [payerRole, setPayerRole] = useState<'buyer' | 'seller' | 'landlord' | 'tenant'>(
    prefillModule === 'rent' ? 'tenant' : 'buyer'
  );
  const [payerName, setPayerName] = useState(currentUser?.name || '');
  const [payerMobile, setPayerMobile] = useState(currentUser?.mobile || '');
  const [utrNumber, setUtrNumber] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (prefillAmount && prefillAmount > 0) {
      setAmountInput(String(Math.round(prefillAmount)));
    }
  }, [prefillAmount]);

  useEffect(() => {
    if (prefillModule) {
      setModule(prefillModule);
      setPayerRole(prefillModule === 'sale' ? 'buyer' : 'tenant');
    }
  }, [prefillModule]);

  useEffect(() => {
    if (currentUser) {
      setPayerName((prev) => prev || currentUser.name);
      setPayerMobile((prev) => prev || currentUser.mobile);
    }
  }, [currentUser]);

  const numericAmount = Math.max(0, Number(amountInput) || 0);
  const hasConfiguredUpi = Boolean(upiConfig.upiId.trim() || upiConfig.customQrDataUrl);
  const upiNote = `MorGharCG ${module === 'sale' ? 'Sale' : 'Rent'} Fee ${listingPublicId.trim() || ''}`.trim();
  const upiUri = upiConfig.upiId.trim()
    ? buildUpiUri({
        upiId: upiConfig.upiId,
        payeeName: upiConfig.payeeName || 'MorGharCG',
        amountInr: numericAmount > 0 ? numericAmount : undefined,
        note: upiNote,
      })
    : '';

  const handleCopyUpi = async () => {
    if (!upiConfig.upiId.trim()) return;
    try {
      await navigator.clipboard.writeText(upiConfig.upiId.trim());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSubmitProof = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmittedRef(null);

    if (!listingPublicId.trim()) {
      setErrorMsg(lang === 'hi' ? 'कृपया प्रॉपर्टी ID दर्ज करें (जैसे MGCG-S-1001)।' : 'Please enter the Property ID.');
      return;
    }
    if (numericAmount <= 0) {
      setErrorMsg(lang === 'hi' ? 'कृपया सही भुगतान राशि दर्ज करें।' : 'Please enter a valid paid amount.');
      return;
    }
    if (payerName.trim().length < 2) {
      setErrorMsg(lang === 'hi' ? 'भुगतानकर्ता का पूरा नाम दर्ज करें।' : 'Please enter payer full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(payerMobile.replace(/\D/g, ''))) {
      setErrorMsg(lang === 'hi' ? '10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें।' : 'Enter a valid 10-digit Indian mobile number.');
      return;
    }
    const cleanUtr = utrNumber.trim().replace(/\s+/g, '');
    if (cleanUtr.length < 8) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया कम से कम 8–12 अंकों का मान्य UPI UTR / ट्रांज़ैक्शन नंबर दर्ज करें।'
          : 'Please enter a valid UPI UTR / Transaction Reference Number (min 8 characters).'
      );
      return;
    }

    onSubmitUtr({
      listingPublicId: listingPublicId.trim().toUpperCase(),
      module,
      payerRole,
      payerName: payerName.trim(),
      payerMobile: payerMobile.replace(/\D/g, ''),
      amountInr: Math.round(numericAmount),
      utrNumber: cleanUtr,
    });

    setSubmittedRef(cleanUtr);
    setUtrNumber('');
  };

  return (
    <section id="upi-payment-desk" className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <QrCode className="w-5 h-5 text-[#8B5A2B]" />
            <h2>
              {lang === 'hi'
                ? '04. सीधा UPI QR भुगतान एवं UTR रसीद सबमिशन'
                : '04. Direct UPI QR Payment & UTR Proof Submission'}
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            {lang === 'hi'
              ? '₹0 पेमेंट गेटवे चार्ज — डील फाइनल होने पर सीधे MorGharCG के UPI QR पर भुगतान करें और UTR नंबर दर्ज करें।'
              : 'Zero gateway surcharge — pay agreed MorGharCG service fee directly via UPI QR upon deal finalization and submit your UTR.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenStaffSetup}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{lang === 'hi' ? 'UPI QR सेट / बदलें (स्टाफ)' : 'Configure UPI QR (Staff)'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Dynamic Scannable UPI QR Display */}
        <div className="lg:col-span-5 space-y-4">
          {!hasConfiguredUpi ? (
            <div className="p-6 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-400">
                <QrCode className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900">
                  {lang === 'hi' ? 'आपका UPI ID / QR कोड अभी सेट नहीं है' : 'Your UPI ID / QR Code Is Not Set Yet'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {lang === 'hi'
                    ? `सही बैंक खाते में भुगतान प्राप्त करने के लिए कंपनी डेस्क → शुल्क लेजर (स्टाफ कोड: ${COMPANY_CONTACT.staffPasscodeHint}) में जाकर अपना UPI ID डालें या अपना UPI QR फोटो अपलोड करें।`
                    : `To ensure payments go directly to your bank, add your UPI ID or upload your UPI QR image inside Review Desk → Fee Ledger (Passcode: ${COMPANY_CONTACT.staffPasscodeHint}).`}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenStaffSetup}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
              >
                {lang === 'hi' ? 'कंपनी डेस्क में UPI QR सेट करें' : 'Set Up UPI QR in Review Desk'}
              </button>
            </div>
          ) : (
            <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col items-center text-center space-y-4">
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-slate-900">{upiConfig.payeeName || 'MorGharCG'}</div>
                <div className="text-xs text-slate-500">
                  {lang === 'hi'
                    ? 'PhonePe · Google Pay · Paytm · BHIM UPI से स्कैन करें'
                    : 'Scan with PhonePe · Google Pay · Paytm · BHIM UPI'}
                </div>
              </div>

              {/* Scannable QR Frame */}
              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs">
                {upiConfig.customQrDataUrl ? (
                  <img
                    src={upiConfig.customQrDataUrl}
                    alt="MorGharCG Official UPI QR Code"
                    className="w-52 h-52 object-contain"
                  />
                ) : (
                  <QRCodeSVG
                    value={upiUri}
                    size={208}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0F172A"
                  />
                )}
              </div>

              {/* Dynamic Amount & UPI ID Copy */}
              {numericAmount > 0 && (
                <div className="text-sm font-mono font-bold text-[#8B5A2B] tabular-nums">
                  {lang === 'hi' ? 'देय राशि:' : 'Payable Amount:'} {formatInr(numericAmount)}
                </div>
              )}

              {upiConfig.upiId.trim() && (
                <div className="w-full space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200">
                    <span className="font-mono text-xs text-slate-800 truncate">{upiConfig.upiId}</span>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B5A2B] hover:text-[#6F451E] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? (lang === 'hi' ? 'कॉपी हुआ' : 'Copied') : lang === 'hi' ? 'कॉपी' : 'Copy'}</span>
                    </button>
                  </div>

                  <a
                    href={upiUri}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg transition-colors"
                  >
                    <span>{lang === 'hi' ? 'मोबाइल UPI ऐप में खोलें' : 'Open in UPI App'}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <div className="text-[11px] text-slate-500 leading-relaxed">
                {lang === 'hi'
                  ? `भुगतान में सहायता के लिए कॉल करें: ${COMPANY_CONTACT.phoneDisplay}`
                  : `Payment support desk: ${COMPANY_CONTACT.phoneDisplay}`}
              </div>
            </div>
          )}
        </div>

        {/* Right: Payment Details + UTR Proof Submission Form */}
        <form onSubmit={handleSubmitProof} className="lg:col-span-7 space-y-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? 'भुगतान विवरण व UTR नंबर दर्ज करें' : 'Payment Details & UTR Reference Submission'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'hi'
                ? 'QR कोड में राशि और प्रॉपर्टी ID अपने-आप जुड़ जाती है। UPI भुगतान पूरा होने के बाद 12 अंकों का UTR / ट्रांज़ैक्शन नंबर यहाँ जमा करें।'
                : 'Amount and Property ID auto-populate the dynamic UPI QR. After paying via UPI, submit your 12-digit UTR / Reference number for ledger verification.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'सौदा प्रकार' : 'Deal Module'}
              </label>
              <select
                value={module}
                onChange={(e) => {
                  const m = e.target.value as ListingModule;
                  setModule(m);
                  setPayerRole(m === 'sale' ? 'buyer' : 'tenant');
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="sale">{lang === 'hi' ? 'बिक्री शुल्क (1% खरीदार · 0.5% विक्रेता)' : 'Sale Fee (1% Buyer · 0.5% Seller)'}</option>
                <option value="rent">{lang === 'hi' ? 'किराया शुल्क (50% मालिक / किरायेदार)' : 'Rent Fee (50% Landlord / Tenant)'}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'भुगतानकर्ता भूमिका' : 'Payer Role'}
              </label>
              <select
                value={payerRole}
                onChange={(e) => setPayerRole(e.target.value as 'buyer' | 'seller' | 'landlord' | 'tenant')}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {module === 'sale' ? (
                  <>
                    <option value="buyer">{lang === 'hi' ? 'खरीदार (Buyer — 1%)' : 'Buyer (1%)'}</option>
                    <option value="seller">{lang === 'hi' ? 'विक्रेता (Seller — न्यूनतम 0.5%)' : 'Seller (Min 0.5%)'}</option>
                  </>
                ) : (
                  <>
                    <option value="tenant">{lang === 'hi' ? 'किरायेदार (Tenant — 50%)' : 'Tenant (50%)'}</option>
                    <option value="landlord">{lang === 'hi' ? 'मकान मालिक (Landlord — 50%)' : 'Landlord (50%)'}</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'प्रॉपर्टी ID *' : 'Property ID *'}
              </label>
              <input
                type="text"
                value={listingPublicId}
                onChange={(e) => setListingPublicId(e.target.value)}
                placeholder="MGCG-S-1001"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'भुगतान राशि (₹) *' : 'Payment Amount (₹) *'}
              </label>
              <input
                type="number"
                min={1}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono font-semibold border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'भुगतानकर्ता का नाम *' : 'Payer Full Name *'}
              </label>
              <input
                type="text"
                value={payerName}
                onChange={(e) => setPayerName(e.target.value)}
                placeholder={lang === 'hi' ? 'आपका नाम' : 'Your full name'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'मोबाइल नंबर (+91) *' : 'Mobile Number (+91) *'}
              </label>
              <input
                type="tel"
                maxLength={10}
                value={payerMobile}
                onChange={(e) => setPayerMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {lang === 'hi' ? 'UPI UTR / ट्रांज़ैक्शन रेफ़रेंस नंबर *' : 'UPI UTR / Transaction Reference Number *'}
              </label>
              <input
                type="text"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g. 432319874512"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {errorMsg}
            </div>
          )}

          {submittedRef && (
            <div className="p-3.5 rounded-lg bg-[#8B5A2B]/10 border border-[#8B5A2B]/25 flex items-start gap-2.5 text-xs text-[#8B5A2B] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {lang === 'hi'
                  ? `UTR "${submittedRef}" सफलतापूर्वक जमा हो गया। MorGharCG टीम बैंक मिलान के बाद शुल्क लेजर में रसीद सत्यापित करेगी।`
                  : `UTR "${submittedRef}" submitted successfully. MorGharCG desk will verify against bank statement and confirm in Fee Ledger.`}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8B5A2B] shrink-0" />
              <span>
                {lang === 'hi'
                  ? 'बिक्री पर खरीदार से 1% व विक्रेता से न्यूनतम 0.5% शुल्क — केवल अंतिम सौदे पर लागू।'
                  : 'Sale fee: 1% Buyer + 0.5% min Seller — applicable only upon final agreement.'}
              </span>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              {lang === 'hi' ? 'UTR प्रमाण जमा करें' : 'Submit UTR Proof'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
