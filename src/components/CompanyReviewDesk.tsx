import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  CheckCircle2,
  EyeOff,
  FileCheck2,
  GitCompare,
  IndianRupee,
  Lock,
  PhoneCall,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  AREA_UNIT_LABELS,
  COMPANY_CONTACT,
  calculateRentFee,
  calculateSaleFee,
  formatInr,
  formatInrCompact,
  getDistrictById,
} from '../data/chhattisgarhData';
import {
  BuyerInterestRecord,
  DuplicateCase,
  FeeLedgerRecord,
  Language,
  ListingModule,
  PropertyListing,
  RentPeriod,
  UpiPaymentConfig,
  UpiPaymentSubmission,
  UserProfile,
  VerificationLevel,
} from '../types/morghar';
import { buildUpiUri } from './UpiPaymentSection';

interface CompanyReviewDeskProps {
  lang: Language;
  currentUser: UserProfile | null;
  onOpenAccount: () => void;
  onEnableStaffAccess: (passcode: string) => boolean;
  listings: PropertyListing[];
  duplicates: DuplicateCase[];
  leads: BuyerInterestRecord[];
  feeLedger: FeeLedgerRecord[];
  onApproveListing: (payload: {
    publicId: string;
    verificationLevel: VerificationLevel;
    scopeEn: string;
    scopeHi: string;
    callCompleted: boolean;
    alternateVerified: boolean;
    staffNote: string;
    expertRef?: {
      expertName: string;
      reportReferenceNo: string;
      reportDate: string;
      findings: string;
      limitations: string;
    };
  }) => void;
  onRejectListing: (publicId: string, reason: string) => void;
  onApproveEditedRevision: (publicId: string, note: string) => void;
  onRejectEditedRevision: (publicId: string, reason: string) => void;
  onResolveDuplicate: (caseId: string, decision: string, reason: string) => void;
  onCompanyUnlist: (publicId: string, reason: string) => void;
  onApproveRelist: (publicId: string) => void;
  onUpdateLead: (leadId: string, status: 'not_yet_contacted' | 'contacted', newNote?: string) => void;
  onAddFeeRecord: (record: Omit<FeeLedgerRecord, 'id' | 'recordedAt'>) => void;
  onUpdateFeeCollected: (recordId: string, collectedAmountInr: number) => void;
  upiConfig: UpiPaymentConfig;
  upiSubmissions: UpiPaymentSubmission[];
  onSaveUpiConfig: (config: UpiPaymentConfig) => void;
  onVerifyUpiSubmission: (submissionId: string, decision: 'verified' | 'rejected') => void;
  initialQueue?: DeskQueue;
}

export type DeskQueue = 'new' | 'edits' | 'duplicates' | 'unlist_relist' | 'leads' | 'fees';

export const CompanyReviewDesk: React.FC<CompanyReviewDeskProps> = ({
  lang,
  currentUser,
  onOpenAccount,
  onEnableStaffAccess,
  listings,
  duplicates,
  leads,
  feeLedger,
  onApproveListing,
  onRejectListing,
  onApproveEditedRevision,
  onRejectEditedRevision,
  onResolveDuplicate,
  onCompanyUnlist,
  onApproveRelist,
  onUpdateLead,
  onAddFeeRecord,
  onUpdateFeeCollected,
  upiConfig,
  upiSubmissions,
  onSaveUpiConfig,
  onVerifyUpiSubmission,
  initialQueue,
}) => {
  const [queue, setQueue] = useState<DeskQueue>(initialQueue || 'new');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  // UPI QR Configuration State
  const [upiIdInput, setUpiIdInput] = useState(upiConfig.upiId || '');
  const [upiPayeeInput, setUpiPayeeInput] = useState(upiConfig.payeeName || 'MorGharCG');
  const [upiCustomQr, setUpiCustomQr] = useState<string | undefined>(upiConfig.customQrDataUrl);
  const [upiSavedMsg, setUpiSavedMsg] = useState('');

  useEffect(() => {
    if (initialQueue) {
      setQueue(initialQueue);
    }
  }, [initialQueue]);

  useEffect(() => {
    setUpiIdInput(upiConfig.upiId || '');
    setUpiPayeeInput(upiConfig.payeeName || 'MorGharCG');
    setUpiCustomQr(upiConfig.customQrDataUrl);
  }, [upiConfig]);

  const handleQrFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUpiCustomQr(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveUpiSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUpiConfig({
      upiId: upiIdInput.trim(),
      payeeName: upiPayeeInput.trim() || 'MorGharCG',
      customQrDataUrl: upiCustomQr,
      updatedAt: new Date().toISOString(),
    });
    setUpiSavedMsg(
      lang === 'hi'
        ? 'UPI QR सेटिंग सेव हो गई — अब सभी ग्राहकों को टूल्स सेक्शन में यही UPI QR दिखेगा।'
        : 'UPI QR settings saved — live immediately in Tools & Rules payment section.'
    );
    window.setTimeout(() => setUpiSavedMsg(''), 4000);
  };

  // Approval drawer state per listing
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [verLevel, setVerLevel] = useState<VerificationLevel>('basic');
  const [callDone, setCallDone] = useState(true);
  const [altVerified, setAltVerified] = useState(true);
  const [scopeEn, setScopeEn] = useState('Submitted registry copy, B1/Khasra extract & owner call reviewed by MorGharCG team');
  const [scopeHi, setScopeHi] = useState('जमा रजिस्ट्री प्रति, बी-1/खसरा व मालिक से फोन पर सत्यापन की समीक्षा');
  const [staffNote, setStaffNote] = useState('');
  const [expertName, setExpertName] = useState('');
  const [expertRefNo, setExpertRefNo] = useState('');
  const [expertFindings, setExpertFindings] = useState('');
  const [expertLimitations, setExpertLimitations] = useState('');
  const [reviewError, setReviewError] = useState('');

  // Duplicate resolution state
  const [dupDecision, setDupDecision] = useState<Record<string, string>>({});
  const [dupReason, setDupReason] = useState<Record<string, string>>({});

  // Lead note input
  const [leadNotesDraft, setLeadNotesDraft] = useState<Record<string, string>>({});

  // Company Unlist input
  const [companyUnlistReason, setCompanyUnlistReason] = useState<Record<string, string>>({});

  // New Fee Record form
  const [feeListingId, setFeeListingId] = useState('MGCG-S-1001');
  const [feeModule, setFeeModule] = useState<ListingModule>('sale');
  const [feeDistrict, setFeeDistrict] = useState('Raipur');
  const [feeAgreedAmount, setFeeAgreedAmount] = useState('5000000');
  const [feeRentPeriod, setFeeRentPeriod] = useState<RentPeriod>('monthly');
  const [feeCollectedNow, setFeeCollectedNow] = useState('0');

  // Strict Staff Gate (Prompt 02 & 04: Buyer/Seller role switch NEVER grants staff access)
  if (!currentUser || !currentUser.isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white rounded-xl border border-slate-200 p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Lock className="w-5 h-5 text-[#8B5A2B]" />
            <h1 className="text-xl font-bold">
              {lang === 'hi' ? 'MorGharCG कंपनी समीक्षा डेस्क (स्टाफ लॉगिन)' : 'MorGharCG Company Review Desk (Staff Only)'}
            </h1>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            {lang === 'hi'
              ? 'गोपनीयता नियम: सामान्य यूज़र के Buyer/Seller भूमिका बदलाव से स्टाफ अधिकार नहीं मिलते। समीक्षा कतार, निजी दस्तावेज़, बायर लीड फ़ॉलो-अप और शुल्क लेजर देखने के लिए अलग स्टाफ पासकोड दर्ज करें।'
              : 'Security Rule: Buyer/Seller interface switching never grants staff access. Authenticate with a separate staff passcode to access review queues, private documents, leads, and fee ledger.'}
          </p>

          {!currentUser ? (
            <button
              type="button"
              onClick={onOpenAccount}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
            >
              {lang === 'hi' ? 'पहले मोबाइल OTP से लॉगिन करें' : 'Sign In with Mobile OTP First'}
            </button>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPasscodeError('');
                if (!onEnableStaffAccess(passcodeInput.trim())) {
                  setPasscodeError(
                    lang === 'hi'
                      ? `गलत पासकोड। डेमो स्टाफ पासकोड: ${COMPANY_CONTACT.staffPasscodeHint}`
                      : `Invalid passcode. Demo staff passcode: ${COMPANY_CONTACT.staffPasscodeHint}`
                  );
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi'
                    ? `स्टाफ पासकोड (डेमो: ${COMPANY_CONTACT.staffPasscodeHint})`
                    : `Staff Passcode (Demo: ${COMPANY_CONTACT.staffPasscodeHint})`}
                </label>
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder={COMPANY_CONTACT.staffPasscodeHint}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
                />
              </div>
              {passcodeError && <p className="text-xs text-red-700">{passcodeError}</p>}
              <button
                type="submit"
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                {lang === 'hi' ? 'स्टाफ डैशबोर्ड खोलें' : 'Unlock Staff Review Desk'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const newRequests = listings.filter((l) => l.status === 'pending_review' && l.pendingRevision);
  const editedCandidates = listings.filter((l) => l.status === 'approved_active' && l.pendingRevision !== null);
  const openDuplicates = duplicates.filter((d) => d.status === 'open');
  const unlistAndRelist = listings.filter(
    (l) =>
      l.status === 'unlisted_by_user' ||
      l.status === 'unlisted_by_company' ||
      l.status === 'relist_requested'
  );
  const interestedLeads = leads.filter((l) => l.state === 'interested');

  const handleConfirmApproval = (listing: PropertyListing) => {
    setReviewError('');
    if (!callDone) {
      setReviewError(
        lang === 'hi'
          ? 'प्रकाशन स्वीकृति से पहले सबमिटर के साथ सत्यापन कॉल अनिवार्य है।'
          : 'Submitter verification call must be completed before approving publication.'
      );
      return;
    }
    if (verLevel === 'detailed') {
      if (!expertName.trim() || !expertRefNo.trim() || !expertFindings.trim() || !expertLimitations.trim()) {
        setReviewError(
          lang === 'hi'
            ? 'विशेषज्ञ विस्तृत जाँच के लिए विशेषज्ञ का नाम, रिपोर्ट रेफ़रेंस, निष्कर्ष और सीमाएँ (Limitations) अनिवार्य हैं।'
            : 'Detailed Expert Verification requires Expert Name, Report Reference, Findings, and Limitations.'
        );
        return;
      }
    }

    onApproveListing({
      publicId: listing.publicId,
      verificationLevel: verLevel,
      scopeEn,
      scopeHi,
      callCompleted: callDone,
      alternateVerified: altVerified,
      staffNote: staffNote.trim() || 'Reviewed details, call & documents.',
      expertRef:
        verLevel === 'detailed'
          ? {
              expertName: expertName.trim(),
              reportReferenceNo: expertRefNo.trim(),
              reportDate: new Date().toISOString().slice(0, 10),
              findings: expertFindings.trim(),
              limitations: expertLimitations.trim(),
            }
          : undefined,
    });
    setReviewTargetId(null);
    setStaffNote('');
    setExpertName('');
    setExpertRefNo('');
    setExpertFindings('');
    setExpertLimitations('');
  };

  const handleRecordFee = (e: React.FormEvent) => {
    e.preventDefault();
    const agreed = Number(feeAgreedAmount) || 0;
    if (agreed <= 0) return;

    if (feeModule === 'sale') {
      const calc = calculateSaleFee(agreed);
      const collected = Math.min(calc.totalCompanyFeeInr, Math.max(0, Number(feeCollectedNow) || 0));
      onAddFeeRecord({
        listingPublicId: feeListingId.trim() || 'MGCG-S-CUSTOM',
        module: 'sale',
        districtName: feeDistrict,
        agreedAmountInr: agreed,
        payerLabel: `Buyer ${formatInr(calc.buyerFeeInr)} (1%) + Seller ${formatInr(calc.sellerFeeInr)} (0.5%)`,
        basisDescription: `1% Buyer + 0.5% Seller on final agreed net sale amount (${formatInr(agreed)})`,
        dueEvent: 'Final documentation day',
        feeAmountInr: calc.totalCompanyFeeInr,
        collectedAmountInr: collected,
        status: collected >= calc.totalCompanyFeeInr ? 'collected' : collected > 0 ? 'partially_collected' : 'pending',
      });
    } else {
      const calc = calculateRentFee(agreed, feeRentPeriod);
      const collected = Math.min(calc.totalCompanyFeeInr, Math.max(0, Number(feeCollectedNow) || 0));
      onAddFeeRecord({
        listingPublicId: feeListingId.trim() || 'MGCG-R-CUSTOM',
        module: 'rent',
        districtName: feeDistrict,
        agreedAmountInr: calc.monthlyEquivalentInr,
        rentPeriodNote: `${feeRentPeriod} rent ${formatInr(agreed)} (Monthly-eq. ${formatInr(calc.monthlyEquivalentInr)})`,
        payerLabel: `Landlord ${formatInr(calc.landlordFeeInr)} + Tenant ${formatInr(calc.tenantFeeInr)}`,
        basisDescription: '50% + 50% one-time of final agreed monthly-equivalent rent (deposit/maintenance excluded)',
        dueEvent: 'Rent agreement execution',
        feeAmountInr: calc.totalCompanyFeeInr,
        collectedAmountInr: collected,
        status: collected >= calc.totalCompanyFeeInr ? 'collected' : collected > 0 ? 'partially_collected' : 'pending',
      });
    }
    setFeeCollectedNow('0');
  };

  const queueTabs: { id: DeskQueue; en: string; hi: string; count: number }[] = [
    { id: 'new', en: 'New Submissions', hi: 'नई लिस्टिंग', count: newRequests.length },
    { id: 'edits', en: 'Edited Revisions', hi: 'संशोधित संस्करण', count: editedCandidates.length },
    { id: 'duplicates', en: 'Duplicate Cases', hi: 'डुप्लिकेट जाँच', count: openDuplicates.length },
    { id: 'unlist_relist', en: 'Unlist & Relist', hi: 'अनलिस्ट / रिलिस्ट', count: unlistAndRelist.length },
    { id: 'leads', en: 'Buyer Leads', hi: 'बायर लीड्स', count: interestedLeads.length },
    { id: 'fees', en: 'Fee Ledger', hi: 'शुल्क लेजर', count: feeLedger.length },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-16">
      {/* Top Desk Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <div className="text-xs font-mono text-[#8B5A2B] font-medium">
            Staff ID: {currentUser.staffId} · Authorized Internal View
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {lang === 'hi' ? 'MorGharCG कंपनी समीक्षा एवं संचालन डेस्क' : 'MorGharCG Company Review & Operations Desk'}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? 'निजी दस्तावेज़, सबमिटर कॉल, डुप्लिकेट अधिकार निर्णय, बायर फ़ॉलो-अप और शुल्क लेजर का केंद्रीकृत प्रबंधन।'
              : 'Separate queues for new reviews, edit candidates, duplicate authority checks, unlist/relist logs, buyer leads, and deal fee records.'}
          </p>
        </div>
      </div>

      {/* Queue Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {queueTabs.map((t) => {
          const active = queue === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setQueue(t.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {lang === 'hi' ? t.hi : t.en} ({t.count})
            </button>
          );
        })}
      </div>

      {/* QUEUE 1: NEW SUBMISSIONS */}
      {queue === 'new' && (
        <div className="space-y-4">
          {newRequests.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {lang === 'hi' ? 'कोई नई लिस्टिंग समीक्षा के लिए लंबित नहीं है।' : 'No new submissions pending review.'}
            </div>
          ) : (
            newRequests.map((item) => {
              const rev = item.pendingRevision!;
              const dist = getDistrictById(rev.districtId);
              const isOpen = reviewTargetId === item.publicId;

              return (
                <div key={item.publicId} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono text-slate-500">
                        {item.publicId} · {item.module.toUpperCase()} · {lang === 'hi' ? dist.nameHi : dist.nameEn}
                      </div>
                      <h3 className="text-lg font-semibold text-slate-900">
                        {lang === 'hi' ? rev.titleHi : rev.titleEn}
                      </h3>
                      <div className="text-xs text-slate-600">
                        {rev.colonyOrSector}, {rev.townOrVillage} · Tehsil: {rev.tehsil} · Block: {rev.developmentBlock} ·{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {rev.areaValue} {AREA_UNIT_LABELS[rev.areaUnit].short} ({Math.round(rev.normalizedSqFt)} sq.ft)
                        </span>{' '}
                        ·{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {item.module === 'sale'
                            ? formatInrCompact(rev.salePriceInr || 0, lang)
                            : `${formatInr(rev.rentAmountInr || 0)}/${rev.rentPeriod}`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setReviewTargetId(isOpen ? null : item.publicId);
                          setReviewError('');
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'जाँच व स्वीकृति' : 'Review & Approve'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRejectListing(
                            item.publicId,
                            lang === 'hi' ? 'अधूरे दस्तावेज़ / सत्यापन असफल' : 'Incomplete documents / verification failed'
                          )
                        }
                        className="px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        {lang === 'hi' ? 'अस्वीकार करें' : 'Reject'}
                      </button>
                    </div>
                  </div>

                  {/* Private Staff-Only Inspection Block */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900">
                        {lang === 'hi' ? 'निजी स्वामित्व व संपर्क विवरण (केवल स्टाफ)' : 'Private Owner & Contact Details (Staff Only)'}
                      </div>
                      <p className="text-slate-700">
                        Actual Owner: <span className="font-semibold">{item.privateData.actualOwnerName}</span>
                      </p>
                      <p className="text-slate-700">
                        Submitter: {item.privateData.submitterName} ({item.privateData.submitterRelationship})
                      </p>
                      <p className="font-mono text-slate-800">
                        Primary: +91 {item.privateData.primaryMobile}
                        {item.privateData.alternateMobile
                          ? ` · Alternate: +91 ${item.privateData.alternateMobile} (${
                              item.privateData.alternateVerifiedByTeam ? 'Verified' : 'Needs Team Check'
                            })`
                          : ''}
                      </p>
                      <p className="text-slate-700">
                        Exact Plot/Unit: <span className="font-mono font-semibold">{item.privateData.exactPlotOrUnitNo}</span>
                        {item.privateData.khasraOrRevenueId ? ` · Khasra: ${item.privateData.khasraOrRevenueId}` : ''}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900">
                        {lang === 'hi' ? 'संलग्न मीडिया व निजी प्रमाण' : 'Attached Media & Private Verification Assets'}
                      </div>
                      <ul className="space-y-1 text-slate-700">
                        {rev.media.map((m) => (
                          <li key={m.id} className="flex items-center justify-between gap-2">
                            <span>
                              {m.label} ({m.fileSizeLabel})
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">
                              {m.kind.startsWith('private') ? 'PRIVATE' : 'PUBLIC'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Expandable Separate Publication + Verification Decision Form */}
                  {isOpen && (
                    <div className="p-5 rounded-lg border border-[#8B5A2B]/30 bg-[#8B5A2B]/5 space-y-4">
                      <div className="text-xs font-bold text-slate-900">
                        {lang === 'hi'
                          ? 'प्रकाशन स्वीकृति और जाँच स्तर (दो अलग निर्णय)'
                          : 'Publication Approval & Verification Level (Separate Decisions)'}
                      </div>

                      <div className="flex flex-wrap gap-4 text-xs">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={callDone}
                            onChange={(e) => setCallDone(e.target.checked)}
                            className="accent-[#8B5A2B]"
                          />
                          <span>{lang === 'hi' ? 'सबमिटर से सत्यापन कॉल पूर्ण' : 'Submitter Verification Call Completed'}</span>
                        </label>
                        {item.privateData.alternateMobile && (
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={altVerified}
                              onChange={(e) => setAltVerified(e.target.checked)}
                              className="accent-[#8B5A2B]"
                            />
                            <span>{lang === 'hi' ? 'वैकल्पिक संपर्क टीम द्वारा सत्यापित' : 'Alternate Contact Verified by Team'}</span>
                          </label>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {lang === 'hi' ? 'सार्वजनिक जाँच स्तर चुनें' : 'Assign Public Verification Level'}
                          </label>
                          <select
                            value={verLevel}
                            onChange={(e) => setVerLevel(e.target.value as VerificationLevel)}
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="basic">
                              {lang === 'hi' ? 'बुनियादी दस्तावेज़ जाँच (Basic Check)' : 'Basic Document Check'}
                            </option>
                            <option value="detailed">
                              {lang === 'hi' ? 'विशेषज्ञ द्वारा विस्तृत जाँच (Detailed Expert Check)' : 'Detailed Expert Verification'}
                            </option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {lang === 'hi' ? 'आंतरिक स्टाफ नोट (निजी)' : 'Internal Staff Note (Private)'}
                          </label>
                          <input
                            type="text"
                            value={staffNote}
                            onChange={(e) => setStaffNote(e.target.value)}
                            placeholder="Call outcome / missing details check..."
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                      </div>

                      {verLevel === 'detailed' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-lg bg-white border border-slate-200">
                          <input
                            type="text"
                            value={expertName}
                            onChange={(e) => setExpertName(e.target.value)}
                            placeholder={lang === 'hi' ? 'विशेषज्ञ / अधिवक्ता का नाम *' : 'Panel Expert / Advocate Name *'}
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={expertRefNo}
                            onChange={(e) => setExpertRefNo(e.target.value)}
                            placeholder={lang === 'hi' ? 'रिपोर्ट रेफ़रेंस संख्या *' : 'Private Report Reference No. *'}
                            className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={expertFindings}
                            onChange={(e) => setExpertFindings(e.target.value)}
                            placeholder={lang === 'hi' ? 'मुख्य निष्कर्ष (Findings) *' : 'Expert Findings *'}
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                          <input
                            type="text"
                            value={expertLimitations}
                            onChange={(e) => setExpertLimitations(e.target.value)}
                            placeholder={lang === 'hi' ? 'जाँच की सीमाएँ (Limitations) *' : 'Report Limitations *'}
                            className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={scopeHi}
                          onChange={(e) => setScopeHi(e.target.value)}
                          placeholder="Public Verification Scope (Hindi)"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          value={scopeEn}
                          onChange={(e) => setScopeEn(e.target.value)}
                          placeholder="Public Verification Scope (English)"
                          className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                      </div>

                      {reviewError && <p className="text-xs text-red-700 font-medium">{reviewError}</p>}

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmApproval(item)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{lang === 'hi' ? 'स्वीकृत कर लाइव प्रकाशित करें' : 'Approve & Publish Live'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReviewTargetId(null)}
                          className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                        >
                          {lang === 'hi' ? 'बंद करें' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* QUEUE 2: EDITED REVISION CANDIDATES (Live Approved stays intact until approved) */}
      {queue === 'edits' && (
        <div className="space-y-4">
          {editedCandidates.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {lang === 'hi' ? 'कोई संशोधित संस्करण लंबित नहीं है।' : 'No pending edited revisions.'}
            </div>
          ) : (
            editedCandidates.map((item) => {
              const live = item.approvedRevision!;
              const cand = item.pendingRevision!;

              return (
                <div key={item.publicId} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <GitCompare className="w-4 h-4 text-[#8B5A2B]" />
                      <span className="font-mono text-sm font-bold text-slate-900">{item.publicId}</span>
                      <span className="text-xs text-slate-500">
                        v{live.versionNumber} (Live) → v{cand.versionNumber} (Candidate)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onApproveEditedRevision(item.publicId, `Approved v${cand.versionNumber} replacing v${live.versionNumber}`)
                        }
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
                      >
                        {lang === 'hi' ? 'संशोधन स्वीकृत करें' : 'Approve Edit Revision'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRejectEditedRevision(
                            item.publicId,
                            lang === 'hi' ? 'संशोधित जानकारी अपर्याप्त; पुराना स्वीकृत संस्करण जारी' : 'Edit rejected; approved snapshot kept live'
                          )
                        }
                        className="px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        {lang === 'hi' ? 'संशोधन अस्वीकार करें' : 'Reject Edit'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="font-semibold text-slate-500">
                        {lang === 'hi' ? `वर्तमान लाइव संस्करण (v${live.versionNumber})` : `Current Live Approved (v${live.versionNumber})`}
                      </div>
                      <p className="font-semibold text-slate-900">{lang === 'hi' ? live.titleHi : live.titleEn}</p>
                      <p className="font-mono text-slate-800">
                        Price/Rent:{' '}
                        {item.module === 'sale'
                          ? formatInr(live.salePriceInr || 0)
                          : `${formatInr(live.rentAmountInr || 0)}/${live.rentPeriod}`}
                      </p>
                      <p className="text-slate-600">{lang === 'hi' ? live.descriptionHi : live.descriptionEn}</p>
                    </div>

                    <div className="p-4 rounded-lg bg-[#8B5A2B]/5 border border-[#8B5A2B]/30 space-y-1.5">
                      <div className="font-semibold text-[#8B5A2B]">
                        {lang === 'hi' ? `नया संशोधन प्रस्ताव (v${cand.versionNumber})` : `Proposed Edit Candidate (v${cand.versionNumber})`}
                      </div>
                      <p className="font-semibold text-slate-900">{lang === 'hi' ? cand.titleHi : cand.titleEn}</p>
                      <p className="font-mono text-slate-900 font-semibold">
                        Price/Rent:{' '}
                        {item.module === 'sale'
                          ? formatInr(cand.salePriceInr || 0)
                          : `${formatInr(cand.rentAmountInr || 0)}/${cand.rentPeriod}`}
                      </p>
                      <p className="text-slate-700">{lang === 'hi' ? cand.descriptionHi : cand.descriptionEn}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* QUEUE 3: DUPLICATE AUTHORITY REVIEW */}
      {queue === 'duplicates' && (
        <div className="space-y-4">
          {duplicates.map((dup) => (
            <div key={dup.id} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <AlertTriangle className="w-4 h-4 text-amber-700" />
                  <span>
                    {dup.listingIdA} ↔ {dup.listingIdB} ·{' '}
                    {dup.matchType === 'clear_candidate' ? 'Clear Structural Match' : 'Uncertain Match'}
                  </span>
                </div>
                <span className={`text-xs font-semibold ${dup.status === 'open' ? 'text-amber-700' : 'text-[#8B5A2B]'}`}>
                  {dup.status === 'open' ? (lang === 'hi' ? 'समीक्षा लंबित' : 'Open Review') : (lang === 'hi' ? 'निर्णित' : 'Resolved')}
                </span>
              </div>

              <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <span className="font-semibold">{lang === 'hi' ? 'संरचित मिलान आधार:' : 'Structured Overlap Basis:'}</span>{' '}
                {dup.overlapBasis}
              </p>

              <p className="text-xs text-slate-500">
                {lang === 'hi'
                  ? 'नियम: केवल समान मोबाइल नंबर प्रॉपर्टी की पहचान नहीं है। पहले सबमिटर को स्वतः अधिकार नहीं मिलता — दोनों पक्षों से बात कर स्वामित्व/अधिकार के आधार पर कारण सहित फैसला दर्ज करें।'
                  : 'Rule: Same phone alone is not property identity. First submitter never wins automatically—verify authority with parties and record a reasoned decision.'}
              </p>

              {dup.status === 'open' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <select
                    value={dupDecision[dup.id] || 'retain_a_reject_b'}
                    onChange={(e) => setDupDecision({ ...dupDecision, [dup.id]: e.target.value })}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="retain_a_reject_b">
                      {lang === 'hi'
                        ? `${dup.listingIdA} को अधिकृत रखें, ${dup.listingIdB} अस्वीकार करें`
                        : `Retain ${dup.listingIdA}, reject ${dup.listingIdB}`}
                    </option>
                    <option value="retain_b_unlist_a">
                      {lang === 'hi'
                        ? `${dup.listingIdB} का अधिकार सत्यापित, ${dup.listingIdA} अनलिस्ट करें`
                        : `Verify ${dup.listingIdB} authority, unlist ${dup.listingIdA}`}
                    </option>
                    <option value="distinct_units">
                      {lang === 'hi' ? 'अलग फ्लोर / उप-विभाजन — दोनों वैध' : 'Distinct floor/subdivision — both valid'}
                    </option>
                  </select>
                  <input
                    type="text"
                    value={dupReason[dup.id] || ''}
                    onChange={(e) => setDupReason({ ...dupReason, [dup.id]: e.target.value })}
                    placeholder={lang === 'hi' ? 'अधिकार जाँच का कारण दर्ज करें *' : 'Authority verification reason *'}
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const r = (dupReason[dup.id] || '').trim();
                      if (!r) return;
                      onResolveDuplicate(dup.id, dupDecision[dup.id] || 'retain_a_reject_b', r);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    {lang === 'hi' ? 'निर्णय सेव करें' : 'Record Authority Decision'}
                  </button>
                </div>
              ) : (
                <div className="text-xs text-[#8B5A2B] font-medium">
                  {dup.resolutionDecision} — {dup.resolutionReason} ({dup.resolvedBy})
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* QUEUE 4: UNLIST & RELIST MANAGEMENT */}
      {queue === 'unlist_relist' && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? 'अनलिस्ट रिकॉर्ड और रिलिस्ट अनुरोध' : 'Unlisted Records & Relist Approval Queue'}
            </h2>
            {unlistAndRelist.map((item) => {
              const rev = item.approvedRevision || item.pendingRevision;
              return (
                <div key={item.publicId} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="font-mono font-bold text-slate-900">
                      {item.publicId} · {item.status}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      {rev ? (lang === 'hi' ? rev.titleHi : rev.titleEn) : item.publicId}
                    </div>
                    <div className="text-slate-600">
                      Reason: {item.unlistReason || '-'} {item.unlistCustomText ? `(${item.unlistCustomText})` : ''} · By: {item.unlistedBy || '-'}
                    </div>
                  </div>
                  {item.status === 'relist_requested' && (
                    <button
                      type="button"
                      onClick={() => onApproveRelist(item.publicId)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'रिलिस्ट स्वीकृत करें' : 'Approve Relist'}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Company Immediate Unlist Control for Active Listings */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? 'सक्रिय लिस्टिंग पर कंपनी अनलिस्ट (सबमिटर को कारण भेजा जाएगा)' : 'Company Unlist Control (Sends Reason to Submitter)'}
            </h2>
            <div className="space-y-2.5">
              {listings
                .filter((l) => l.status === 'approved_active')
                .map((item) => (
                  <div key={item.publicId} className="flex flex-col sm:flex-row sm:items-center gap-2 border-t border-slate-100 pt-2.5">
                    <div className="flex-1 text-xs">
                      <span className="font-mono font-semibold text-slate-900">{item.publicId}</span> ·{' '}
                      <span className="text-slate-700">{item.approvedRevision?.titleEn}</span>
                    </div>
                    <input
                      type="text"
                      value={companyUnlistReason[item.publicId] || ''}
                      onChange={(e) => setCompanyUnlistReason({ ...companyUnlistReason, [item.publicId]: e.target.value })}
                      placeholder={lang === 'hi' ? 'कंपनी अनलिस्ट कारण लिखें *' : 'Company unlist reason *'}
                      className="sm:w-64 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const r = (companyUnlistReason[item.publicId] || '').trim();
                        if (!r) return;
                        onCompanyUnlist(item.publicId, r);
                        setCompanyUnlistReason({ ...companyUnlistReason, [item.publicId]: '' });
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'अनलिस्ट' : 'Unlist'}</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* QUEUE 5: BUYER LEADS FOLLOW-UP (Prompt 08) */}
      {queue === 'leads' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="w-4 h-4 text-[#8B5A2B]" />
            <h2>
              {lang === 'hi'
                ? 'रुचि दर्ज करने वाले खरीदार / किरायेदार लीड्स (केवल Interested)'
                : 'Interested Buyer & Tenant Leads (Non-interested Never Creates Alerts)'}
            </h2>
          </div>

          {interestedLeads.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              {lang === 'hi' ? 'अभी कोई बायर लीड नहीं है।' : 'No buyer leads yet.'}
            </div>
          ) : (
            interestedLeads.map((lead) => (
              <div key={lead.id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900">{lead.listingPublicId}</span>
                      <span>·</span>
                      <span>{lead.listingModule.toUpperCase()}</span>
                      <span>·</span>
                      <span className="font-mono">{new Date(lead.interestedAt || lead.createdAt).toLocaleString('en-IN')}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{lead.listingTitle}</h3>
                    <div className="text-xs text-slate-700 flex items-center gap-2">
                      <PhoneCall className="w-3.5 h-3.5 text-[#8B5A2B]" />
                      <span className="font-semibold">{lead.buyerName}</span>
                      <span className="font-mono">+91 {lead.buyerMobile}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(
                          lead.id,
                          lead.followUpStatus === 'contacted' ? 'not_yet_contacted' : 'contacted'
                        )
                      }
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                        lead.followUpStatus === 'contacted'
                          ? 'bg-[#8B5A2B]/10 border-[#8B5A2B]/30 text-[#8B5A2B]'
                          : 'bg-amber-50 border-amber-200 text-amber-900'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {lead.followUpStatus === 'contacted'
                          ? lang === 'hi'
                            ? 'संपर्क हो चुका (Contacted)'
                            : 'Contacted'
                          : lang === 'hi'
                          ? 'संपर्क शेष (Not Yet Contacted)'
                          : 'Not Yet Contacted'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Private Conversation Notes */}
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  {lead.privateConversationNotes.length > 0 && (
                    <ul className="space-y-1 text-xs text-slate-600">
                      {lead.privateConversationNotes.map((n, idx) => (
                        <li key={idx} className="bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
                          {n}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={leadNotesDraft[lead.id] || ''}
                      onChange={(e) => setLeadNotesDraft({ ...leadNotesDraft, [lead.id]: e.target.value })}
                      placeholder={lang === 'hi' ? 'निजी कॉल / बातचीत नोट जोड़ें...' : 'Add private follow-up conversation note...'}
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const txt = (leadNotesDraft[lead.id] || '').trim();
                        if (!txt) return;
                        onUpdateLead(lead.id, 'contacted', txt);
                        setLeadNotesDraft({ ...leadNotesDraft, [lead.id]: '' });
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      {lang === 'hi' ? 'नोट सेव करें' : 'Save Note'}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* QUEUE 6: DEAL & FEE LEDGER + UPI QR SETTINGS & UTR VERIFICATION */}
      {queue === 'fees' && (
        <div className="space-y-6">
          {/* UPI QR Configuration Card */}
          <form onSubmit={handleSaveUpiSettings} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <QrCode className="w-4 h-4 text-[#8B5A2B]" />
              <h2>
                {lang === 'hi'
                  ? 'UPI QR सेटिंग्स (अपना UPI ID डालें या QR फोटो अपलोड करें)'
                  : 'UPI QR Configuration (Enter Your UPI ID or Upload QR Photo)'}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'आपका आधिकारिक UPI ID (जैसे 6263276918@ybl)' : 'Official UPI ID (e.g. 6263276918@ybl)'}
                    </label>
                    <input
                      type="text"
                      value={upiIdInput}
                      onChange={(e) => setUpiIdInput(e.target.value)}
                      placeholder="yourname@okaxis / 6263276918@ybl"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'खाता / व्यवसाय का नाम' : 'Payee / Business Name'}
                    </label>
                    <input
                      type="text"
                      value={upiPayeeInput}
                      onChange={(e) => setUpiPayeeInput(e.target.value)}
                      placeholder="MorGharCG"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#8B5A2B]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'hi' ? 'अपना UPI QR फोटो अपलोड करें (वैकल्पिक)' : 'Upload Custom UPI QR Image (Optional)'}</span>
                    <input type="file" accept="image/*" onChange={handleQrFileUpload} className="hidden" />
                  </label>
                  {upiCustomQr && (
                    <button
                      type="button"
                      onClick={() => setUpiCustomQr(undefined)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'फोटो हटाएँ (Auto QR चलाएँ)' : 'Remove Photo (Use Auto QR)'}</span>
                    </button>
                  )}
                </div>

                {upiSavedMsg && (
                  <p className="text-xs font-medium text-[#8B5A2B]">{upiSavedMsg}</p>
                )}

                <div>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
                  >
                    {lang === 'hi' ? 'UPI QR सेव और लाइव करें' : 'Save & Publish UPI QR'}
                  </button>
                </div>
              </div>

              {/* Live QR Preview */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                <span className="text-[11px] font-medium text-slate-500">
                  {lang === 'hi' ? 'लाइव QR प्रीव्यू' : 'Live QR Preview'}
                </span>
                {upiCustomQr ? (
                  <img src={upiCustomQr} alt="Uploaded UPI QR Preview" className="w-36 h-36 object-contain bg-white p-2 rounded border border-slate-200" />
                ) : upiIdInput.trim() ? (
                  <div className="p-2.5 bg-white rounded border border-slate-200">
                    <QRCodeSVG
                      value={buildUpiUri({ upiId: upiIdInput, payeeName: upiPayeeInput || 'MorGharCG' })}
                      size={128}
                      level="M"
                    />
                  </div>
                ) : (
                  <div className="w-36 h-36 rounded border border-dashed border-slate-300 bg-white flex items-center justify-center text-[11px] text-slate-400 text-center px-3">
                    {lang === 'hi' ? 'UPI ID डालें या QR अपलोड करें' : 'Enter UPI ID or upload QR'}
                  </div>
                )}
              </div>
            </div>
          </form>

          {/* Incoming Customer UPI UTR Verification Queue */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              {lang === 'hi'
                ? `प्राप्त UPI UTR भुगतान प्रमाण (${upiSubmissions.length})`
                : `Submitted UPI UTR Payment Proofs (${upiSubmissions.length})`}
            </h2>

            {upiSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500">
                {lang === 'hi'
                  ? 'अभी किसी ग्राहक ने UTR भुगतान प्रमाण जमा नहीं किया है।'
                  : 'No customer UPI UTR proofs submitted yet.'}
              </p>
            ) : (
              <div className="space-y-3">
                {upiSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-lg border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-mono font-semibold text-slate-900">
                        UTR: {sub.utrNumber} · {sub.listingPublicId} · {formatInr(sub.amountInr)}
                      </div>
                      <div className="text-slate-600">
                        {sub.payerName} (+91 {sub.payerMobile}) · {sub.payerRole} ({sub.module}) ·{' '}
                        {new Date(sub.submittedAt).toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {sub.status === 'pending_verification' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => onVerifyUpiSubmission(sub.id, 'verified')}
                            className="px-3 py-1.5 font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-md cursor-pointer"
                          >
                            {lang === 'hi' ? 'सत्यापित कर लेजर में जोड़ें' : 'Verify & Add to Ledger'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onVerifyUpiSubmission(sub.id, 'rejected')}
                            className="px-3 py-1.5 font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-md cursor-pointer"
                          >
                            {lang === 'hi' ? 'अस्वीकार' : 'Reject'}
                          </button>
                        </>
                      ) : (
                        <span
                          className={`font-semibold ${
                            sub.status === 'verified' ? 'text-[#8B5A2B]' : 'text-red-700'
                          }`}
                        >
                          {sub.status === 'verified'
                            ? lang === 'hi'
                              ? 'सत्यापित व लेजर में दर्ज'
                              : 'Verified & Recorded'
                            : lang === 'hi'
                            ? 'अस्वीकृत'
                            : 'Rejected'}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add New Deal Fee Record */}
          <form onSubmit={handleRecordFee} className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <IndianRupee className="w-4 h-4 text-[#8B5A2B]" />
              <h2>{lang === 'hi' ? 'नया डील व शुल्क रिकॉर्ड जोड़ें (लेजर एंट्री)' : 'Record Finalized Deal & Fee Entry (Ledger)'}</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              <input
                type="text"
                value={feeListingId}
                onChange={(e) => setFeeListingId(e.target.value)}
                placeholder="MGCG-S-1001"
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
              <select
                value={feeModule}
                onChange={(e) => setFeeModule(e.target.value as ListingModule)}
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="sale">{lang === 'hi' ? 'बिक्री (1% Buyer + 0.5% Seller)' : 'Sale (1% Buyer + 0.5% Seller)'}</option>
                <option value="rent">{lang === 'hi' ? 'किराया (50%+50% Monthly Eq.)' : 'Rent (50%+50% Monthly Eq.)'}</option>
              </select>
              <input
                type="text"
                value={feeDistrict}
                onChange={(e) => setFeeDistrict(e.target.value)}
                placeholder="District"
                className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                value={feeAgreedAmount}
                onChange={(e) => setFeeAgreedAmount(e.target.value)}
                placeholder="Final Agreed Amount (₹)"
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
              />
              {feeModule === 'rent' ? (
                <select
                  value={feeRentPeriod}
                  onChange={(e) => setFeeRentPeriod(e.target.value as RentPeriod)}
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              ) : (
                <input
                  type="number"
                  value={feeCollectedNow}
                  onChange={(e) => setFeeCollectedNow(e.target.value)}
                  placeholder="Collected Now (₹)"
                  className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
              >
                {lang === 'hi' ? 'लेजर में जोड़ें' : 'Add Fee Record'}
              </button>
            </div>
          </form>

          {/* Fee Ledger Table */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Property ID</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'hi' ? 'आधार व देय अवसर' : 'Basis & Due Event'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'hi' ? 'भुगतानकर्ता' : 'Payer'}</th>
                  <th className="py-3 px-4 font-semibold text-right">{lang === 'hi' ? 'कुल शुल्क' : 'Fee Due'}</th>
                  <th className="py-3 px-4 font-semibold text-right">{lang === 'hi' ? 'प्राप्त राशि' : 'Collected'}</th>
                  <th className="py-3 px-4 font-semibold">{lang === 'hi' ? 'स्थिति' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {feeLedger.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {rec.listingPublicId}
                      <span className="block font-sans text-[11px] font-normal text-slate-500">{rec.districtName}</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div>{rec.basisDescription}</div>
                      <div className="text-[11px] text-slate-500">{rec.dueEvent}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">{rec.payerLabel}</td>
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-900 text-right tabular-nums">
                      {formatInr(rec.feeAmountInr)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-right tabular-nums">
                      {formatInr(rec.collectedAmountInr)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-semibold ${
                            rec.status === 'collected'
                              ? 'text-[#8B5A2B]'
                              : rec.status === 'partially_collected'
                              ? 'text-amber-700'
                              : 'text-slate-600'
                          }`}
                        >
                          {rec.status.replace('_', ' ')}
                        </span>
                        {rec.status !== 'collected' && (
                          <button
                            type="button"
                            onClick={() => onUpdateFeeCollected(rec.id, rec.feeAmountInr)}
                            className="text-[11px] underline text-[#8B5A2B] hover:text-[#6F451E] cursor-pointer"
                          >
                            {lang === 'hi' ? 'पूर्ण चिह्नित करें' : 'Mark Collected'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
