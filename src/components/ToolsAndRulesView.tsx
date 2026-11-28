import React, { useState } from 'react';
import { AlertCircle, Calculator, QrCode, Ruler, ShieldCheck } from 'lucide-react';
import {
  AREA_UNIT_LABELS,
  CHHATTISGARH_DISTRICTS,
  calculateRentFee,
  calculateSaleFee,
  convertArea,
  formatInr,
} from '../data/chhattisgarhData';
import {
  AreaUnit,
  Language,
  ListingModule,
  RentPeriod,
  UpiPaymentConfig,
  UpiPaymentSubmission,
  UserProfile,
} from '../types/morghar';
import { UpiPaymentSection } from './UpiPaymentSection';

interface ToolsAndRulesViewProps {
  lang: Language;
  upiConfig: UpiPaymentConfig;
  currentUser: UserProfile | null;
  onSubmitUtr: (submission: Omit<UpiPaymentSubmission, 'id' | 'submittedAt' | 'status'>) => void;
  onOpenStaffSetup: () => void;
}

export const ToolsAndRulesView: React.FC<ToolsAndRulesViewProps> = ({
  lang,
  upiConfig,
  currentUser,
  onSubmitUtr,
  onOpenStaffSetup,
}) => {
  // Area Converter State (Prompt 05)
  const [areaInput, setAreaInput] = useState<string>('1');
  const [fromUnit, setFromUnit] = useState<AreaUnit>('acre');

  // Sale Fee Calculator State (Prompt 10)
  const [saleAgreedAmount, setSaleAgreedAmount] = useState<string>('5000000');

  // Rent Fee Calculator State (Prompt 10)
  const [rentAgreedAmount, setRentAgreedAmount] = useState<string>('10000');
  const [rentPeriod, setRentPeriod] = useState<RentPeriod>('monthly');

  // Synced UPI QR prefill from calculators
  const [upiPrefillAmount, setUpiPrefillAmount] = useState<number>(50000);
  const [upiPrefillModule, setUpiPrefillModule] = useState<ListingModule>('sale');

  const numericArea = Math.max(0, Number(areaInput) || 0);
  const saleFee = calculateSaleFee(Number(saleAgreedAmount) || 0);
  const rentFee = calculateRentFee(Number(rentAgreedAmount) || 0, rentPeriod);

  const jumpToUpiQr = (amount: number, mod: ListingModule) => {
    setUpiPrefillAmount(amount);
    setUpiPrefillModule(mod);
    const el = document.getElementById('upi-payment-desk');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const unitsOrder: AreaUnit[] = [
    'sq_ft',
    'sq_yd',
    'sq_m',
    'decimal',
    'acre',
    'hectare',
    'kanal',
    'marla',
    'murabba',
  ];

  const rulesList = [
    {
      num: '01',
      titleHi: 'संपूर्ण छत्तीसगढ़ और अलग बिक्री/किराया वर्कफ़्लो',
      titleEn: 'All-Chhattisgarh Coverage & Separate Sale/Rent Flows',
      bodyHi:
        'MorGharCG छत्तीसगढ़ के जिलों (रायपुर, नवा रायपुर, बिलासपुर, दुर्ग-भिलाई, कोरबा, रायगढ़, धमतरी, बस्तर, सरगुजा आदि) के लिए बना है। यदि एक ही प्रॉपर्टी बिक्री और किराया दोनों में हो तो अलग-अलग सबमिशन और अलग स्थायी Property ID जारी होती है।',
      bodyEn:
        'MorGharCG covers Chhattisgarh districts with canonical locality IDs and Hindi/English aliases. If the same property is listed for both sale and rent, separate submissions and permanent Public IDs are required.',
    },
    {
      num: '02',
      titleHi: 'एक खाता, सुरक्षित भूमिका स्विच और निजी डेटा सुरक्षा',
      titleEn: 'Single Verified Account & Strict Privacy Redaction',
      bodyHi:
        'सामान्य उपयोगकर्ता +91 भारतीय मोबाइल OTP से एक ही खाते में खरीदार और विक्रेता इंटरफ़ेस बदल सकते हैं। सार्वजनिक पेजों, URL या SEO में मालिक का फोन नंबर, सटीक प्लॉट/खसरा नंबर, स्वामित्व दस्तावेज़ या आस-पास का वीडियो कभी उजागर नहीं होता।',
      bodyEn:
        'Users verify once with +91 Indian Mobile OTP and switch Buyer/Seller UI views cleanly without ever gaining staff access. Owner numbers, exact plot/khasra numbers, ownership papers, and surroundings video stay strictly private.',
    },
    {
      num: '03',
      titleHi: 'संस्करण नियंत्रण, तुरंत अनलिस्ट और रिलिस्ट नियम',
      titleEn: 'Revision Control, Instant Unlist & Relist Approval',
      bodyHi:
        'सार्वजनिक लिस्टिंग में एडिट करने पर नया Review Candidate बनता है और स्वीकृति तक पुराना अनुमोदित संस्करण लाइव रहता है। मालिक या कंपनी कारण चुनकर तुरंत अनलिस्ट कर सकते हैं (यूज़र अनलिस्ट के लिए स्वीकृति नहीं लगती), लेकिन रिलिस्ट हमेशा स्पष्ट कंपनी स्वीकृति से होता है।',
      bodyEn:
        'Editing an approved listing creates a pending revision while keeping the approved snapshot live. Owners and staff can unlist immediately with a mandatory reason; relisting always requires explicit company approval.',
    },
    {
      num: '04',
      titleHi: 'डुप्लिकेट समीक्षा और रुचि (Lead) के सख्त नियम',
      titleEn: 'Duplicate Authority Review & Idempotent Buyer Leads',
      bodyHi:
        'डुप्लिकेट जाँच संरचित लोकेशन और प्लॉट/खसरा से होती है (केवल समान फोन से नहीं) और पहले सबमिटर को स्वतः अधिकार नहीं मिलता। खरीदार के "रुचि नहीं" चुनने पर प्रॉपर्टी नहीं छुपती और न अलर्ट बनता है; "रुचि है" चुनने पर एक बार स्थायी लीड बनती है जिसे वापस नहीं बदला जा सकता।',
      bodyEn:
        'Duplicate review checks structured locality + plot/khasra (never phone alone) and resolves by verified authority without giving automatic priority to the first submitter. Non-interested does not hide listings; Interested creates one permanent, non-reversible lead.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12 pb-16">
      {/* Section Header */}
      <div className="max-w-3xl space-y-2">
        <h1 className="text-3xl font-bold text-slate-900 text-balance">
          {lang === 'hi'
            ? 'छत्तीसगढ़ प्रॉपर्टी टूल्स, शुल्क कैलकुलेटर, UPI QR और नियम'
            : 'Chhattisgarh Property Tools, Fee Calculators, UPI QR & Rules'}
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lang === 'hi'
            ? 'सत्यापित क्षेत्रफल रूपांतरण (डिसमिल, एकड़, वर्ग फुट, वर्ग गज, हेक्टेयर), बिक्री/किराया शुल्क की सटीक गणना, सीधा UPI QR भुगतान और MorGharCG संचालन नीतियाँ।'
            : 'Verified land area conversions (Decimal, Acre, Sq.Ft, Sq.Yd, Hectare), exact Sale & Rent fee calculators, direct UPI QR payment, and MorGharCG operating rules.'}
        </p>
      </div>

      {/* Tool 1: Chhattisgarh Verified Area Unit Converter */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Ruler className="w-5 h-5 text-[#8B5A2B]" />
              <h2>
                {lang === 'hi'
                  ? '01. सत्यापित क्षेत्रफल रूपांतरक (Chhattisgarh Area Converter)'
                  : '01. Verified Chhattisgarh Area Unit Converter'}
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'मानक आधार: 1 एकड़ = 4,840 वर्ग गज = 43,560 वर्ग फुट = 100 डिसमिल'
                : 'Verified standard: 1 Acre = 4,840 Sq. Yards = 43,560 Sq. Feet = 100 Decimal'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {lang === 'hi' ? 'मान दर्ज करें' : 'Enter Value'}
            </label>
            <input
              type="number"
              min={0}
              step="any"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base font-mono font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {lang === 'hi' ? 'मूल इकाई चुनें' : 'Source Unit'}
            </label>
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value as AreaUnit)}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#8B5A2B]"
            >
              {unitsOrder.map((u) => (
                <option key={u} value={u}>
                  {lang === 'hi'
                    ? `${AREA_UNIT_LABELS[u].hi} (${AREA_UNIT_LABELS[u].en})`
                    : `${AREA_UNIT_LABELS[u].en} (${AREA_UNIT_LABELS[u].hi})`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Conversion Output Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2">
          {unitsOrder.map((target) => {
            const val = convertArea(numericArea, fromUnit, target);
            const isSource = target === fromUnit;
            return (
              <div
                key={target}
                className={`p-3.5 rounded-lg border ${
                  isSource ? 'border-[#8B5A2B] bg-[#8B5A2B]/5' : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div className="text-xs text-slate-500">
                  {lang === 'hi' ? AREA_UNIT_LABELS[target].hi : AREA_UNIT_LABELS[target].en}
                </div>
                <div className="mt-1 text-base font-mono font-semibold text-slate-900 tabular-nums truncate">
                  {val >= 100
                    ? val.toLocaleString('en-IN', { maximumFractionDigits: 2 })
                    : val.toLocaleString('en-IN', { maximumFractionDigits: 4 })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mandatory Bigha/Biswa Advisory per Prompt 05 */}
        <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <p className="leading-relaxed">
            {lang === 'hi'
              ? 'महत्वपूर्ण नियम: बीघा और बिस्वा का मान राज्य और तहसील के अनुसार बदलता है, इसलिए MorGharCG पर बीघा/बिस्वा का अप्रमाणित ऑटोमैटिक रूपांतरण नहीं किया जाता। मकान के लिए केवल एक कुल क्षेत्रफल दर्ज करें।'
              : 'Policy Notice: Bigha and Biswa vary by local revenue region and are intentionally excluded from automated conversion. For houses, a single total area is recorded rather than split plot/built-up confusion.'}
          </p>
        </div>
      </section>

      {/* Tool 2: Sale & Rent Fee Calculators (Exact Prompt 10 Rules) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sale Fee Calculator */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Calculator className="w-5 h-5 text-[#8B5A2B]" />
            <h2>{lang === 'hi' ? '02. बिक्री शुल्क कैलकुलेटर (Sale Fee)' : '02. Sale Fee Calculator'}</h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {lang === 'hi'
              ? 'नियम: अंतिम तय शुद्ध सौदा राशि (Final Agreed Net Sale Amount) पर विक्रेता से न्यूनतम 0.5% और खरीदार से 1% शुल्क अंतिम डॉक्यूमेंटेशन वाले दिन देय। Asking price से शुल्क नहीं निकाला जाता।'
              : 'Rule: On the final agreed total net sale amount, Seller pays 0.5% (minimum) and Buyer pays 1% on final documentation day. Never calculated on asking price once final amount is agreed.'}
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {lang === 'hi' ? 'अंतिम तय शुद्ध बिक्री राशि (₹)' : 'Final Agreed Net Sale Amount (₹)'}
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={saleAgreedAmount}
              onChange={(e) => setSaleAgreedAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base font-mono font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
            />
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">{lang === 'hi' ? 'विक्रेता शुल्क (Seller · न्यूनतम 0.5%)' : 'Seller Fee (Min 0.5%)'}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatInr(saleFee.sellerFeeInr)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">{lang === 'hi' ? 'खरीदार शुल्क (Buyer · 1%)' : 'Buyer Fee (1%)'}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {formatInr(saleFee.buyerFeeInr)}
              </span>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="font-medium text-slate-800">{lang === 'hi' ? 'कुल कंपनी शुल्क (1.5%)' : 'Total Company Fee (1.5%)'}</span>
              <span className="font-mono font-bold text-[#8B5A2B] text-base tabular-nums">
                {formatInr(saleFee.totalCompanyFeeInr)}
              </span>
            </div>
            <div className="text-xs text-slate-500 pt-1">
              {lang === 'hi' ? saleFee.dueEventHi : saleFee.dueEventEn}
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => jumpToUpiQr(saleFee.buyerFeeInr, 'sale')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#8B5A2B] border border-[#8B5A2B]/35 hover:bg-[#8B5A2B]/5 rounded-lg cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'खरीदार शुल्क (1%) QR में भरें' : 'Load Buyer Fee (1%)'}</span>
              </button>
              <button
                type="button"
                onClick={() => jumpToUpiQr(saleFee.sellerFeeInr, 'sale')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'विक्रेता शुल्क (0.5%) QR में भरें' : 'Load Seller Fee (0.5%)'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Rent Fee Calculator */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Calculator className="w-5 h-5 text-[#8B5A2B]" />
            <h2>{lang === 'hi' ? '03. किराया शुल्क कैलकुलेटर (Rent Fee)' : '03. Rental Fee Calculator'}</h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            {lang === 'hi'
              ? 'नियम: रेंट एग्रीमेंट के समय मालिक और किरायेदार दोनों से अंतिम मासिक किराये का 50%–50% एक बार। डिपॉजिट और अलग मेंटेनेंस शामिल नहीं। गैर-मासिक किराये पर सहमत मासिक-समतुल्य आधार लागू।'
              : 'Rule: One-time 50% of final agreed monthly rent from Landlord + 50% from Tenant upon agreement. Security deposit and separate maintenance are excluded. Non-monthly cycles use agreed monthly-equivalent rent.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {lang === 'hi' ? 'अंतिम तय किराया राशि (₹)' : 'Final Agreed Rent (₹)'}
              </label>
              <input
                type="number"
                min={0}
                step={1000}
                value={rentAgreedAmount}
                onChange={(e) => setRentAgreedAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono font-semibold border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {lang === 'hi' ? 'किराया अवधि' : 'Rent Period'}
              </label>
              <select
                value={rentPeriod}
                onChange={(e) => setRentPeriod(e.target.value as RentPeriod)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#8B5A2B]"
              >
                <option value="monthly">{lang === 'hi' ? 'मासिक (Monthly)' : 'Monthly'}</option>
                <option value="quarterly">{lang === 'hi' ? 'त्रैमासिक (÷3 मासिक-समतुल्य)' : 'Quarterly (÷3 Monthly Eq.)'}</option>
                <option value="yearly">{lang === 'hi' ? 'वार्षिक (÷12 मासिक-समतुल्य)' : 'Yearly (÷12 Monthly Eq.)'}</option>
              </select>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5 text-sm">
            {rentPeriod !== 'monthly' && (
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{lang === 'hi' ? 'सहमत मासिक-समतुल्य आधार' : 'Agreed Monthly-Equivalent Basis'}</span>
                <span className="font-mono font-semibold text-slate-800">
                  {formatInr(rentFee.monthlyEquivalentInr)} / mo
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-600">{lang === 'hi' ? 'मकान मालिक शुल्क (50%)' : 'Landlord Fee (50%)'}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{formatInr(rentFee.landlordFeeInr)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">{lang === 'hi' ? 'किरायेदार शुल्क (50%)' : 'Tenant Fee (50%)'}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{formatInr(rentFee.tenantFeeInr)}</span>
            </div>
            <div className="text-xs text-slate-500 pt-1">
              {lang === 'hi'
                ? 'कोई अतिरिक्त कंपनी सर्विस शुल्क नहीं। सरकारी स्टाम्प ड्यूटी / रजिस्ट्री / थर्ड-पार्टी शुल्क अलग एवं लागू रहते हैं।'
                : 'No additional company service fee. Statutory stamp duty, registration, or third-party charges are not waived.'}
            </div>
            <button
              type="button"
              onClick={() => jumpToUpiQr(rentFee.tenantFeeInr, 'rent')}
              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#8B5A2B] border border-[#8B5A2B]/35 hover:bg-[#8B5A2B]/5 rounded-lg cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'प्रति पक्ष राशि UPI QR में भरें' : 'Load Per-Party Fee into UPI QR'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Tool 3: Direct UPI QR Payment & UTR Submission */}
      <UpiPaymentSection
        lang={lang}
        upiConfig={upiConfig}
        currentUser={currentUser}
        prefillAmount={upiPrefillAmount}
        prefillModule={upiPrefillModule}
        onSubmitUtr={onSubmitUtr}
        onOpenStaffSetup={onOpenStaffSetup}
      />

      {/* Platform Governance Rules Summary */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ShieldCheck className="w-5 h-5 text-[#8B5A2B]" />
          <h2>{lang === 'hi' ? 'MorGharCG संचालन और सुरक्षा नियम' : 'MorGharCG Operating & Privacy Rules'}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {rulesList.map((rule) => (
            <div key={rule.num} className="bg-white rounded-xl border border-slate-200 p-6 space-y-2">
              <h3 className="text-sm font-bold text-slate-900">
                {rule.num}. {lang === 'hi' ? rule.titleHi : rule.titleEn}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'hi' ? rule.bodyHi : rule.bodyEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Chhattisgarh Structured District Directory */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          {lang === 'hi'
            ? 'छत्तीसगढ़ लोकेशन मास्टर (प्रमुख जिले एवं औद्योगिक क्षेत्र)'
            : 'Chhattisgarh Structured Location Directory'}
        </h2>
        <p className="text-xs text-slate-600">
          {lang === 'hi'
            ? 'तहसील, विकासखंड (Block) और पंचायत/नगरीय निकाय को अलग-अलग संरचित फ़ील्ड में रखा जाता है ताकि गलत श्रृंखला न बने। सूची में न होने पर "Missing Locality" टीम समीक्षा में जाती है।'
            : 'Tehsil, Development Block, and Panchayat/Urban Body are stored as independent structured fields—never forced into an invalid chain. Missing localities route to team review.'}
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-semibold">{lang === 'hi' ? 'जिला' : 'District'}</th>
                <th className="py-2.5 pr-4 font-semibold">{lang === 'hi' ? 'प्रमुख तहसीलें' : 'Key Tehsils'}</th>
                <th className="py-2.5 pr-4 font-semibold">{lang === 'hi' ? 'प्रमुख क्षेत्र / कॉलोनी' : 'Major Localities'}</th>
                <th className="py-2.5 font-semibold">{lang === 'hi' ? 'औद्योगिक क्षेत्र' : 'Industrial Estates'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {CHHATTISGARH_DISTRICTS.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/80">
                  <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                    {lang === 'hi' ? `${d.nameHi} (${d.nameEn})` : `${d.nameEn} (${d.nameHi})`}
                  </td>
                  <td className="py-3 pr-4 text-slate-600">{d.tehsils.join(', ')}</td>
                  <td className="py-3 pr-4 text-slate-600">{d.majorLocalities.slice(0, 4).join(', ')}</td>
                  <td className="py-3 text-slate-600">{d.industrialEstates.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
