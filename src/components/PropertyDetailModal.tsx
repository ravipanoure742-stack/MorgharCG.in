import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AREA_UNIT_LABELS,
  COMPANY_CONTACT,
  formatInr,
  formatInrCompact,
  getDistrictById,
} from '../data/chhattisgarhData';
import { BuyerInterestRecord, Language, PropertyListing } from '../types/morghar';
import { PropertyVisual } from './PropertyVisual';

interface PropertyDetailModalProps {
  listing: PropertyListing | null;
  onClose: () => void;
  lang: Language;
  interestRecord?: BuyerInterestRecord;
  onMarkInterested: (listing: PropertyListing) => void;
  onMarkNonInterested: (listing: PropertyListing) => void;
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  listing,
  onClose,
  lang,
  interestRecord,
  onMarkInterested,
  onMarkNonInterested,
}) => {
  if (!listing) return null;

  // Strict Public Visibility Guard (Prompt 04, 08, 09):
  // Unlisted, rejected, or unapproved listings show Unavailable without leaking any private data.
  const isPubliclyAvailable = listing.status === 'approved_active' && listing.approvedRevision !== null;

  if (!isPubliclyAvailable || !listing.approvedRevision) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
        <div className="bg-white rounded-xl max-w-md w-full p-6 border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-slate-500">{listing.publicId}</span>
            <button type="button" onClick={onClose} className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-slate-900">
                {lang === 'hi' ? 'यह प्रॉपर्टी वर्तमान में उपलब्ध नहीं है' : 'This Property Is Currently Unavailable'}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? 'यह लिस्टिंग अनलिस्ट कर दी गई है या समीक्षा में है। गोपनीयता नियमों के तहत कोई निजी विवरण प्रदर्शित नहीं किया जाता।'
                  : 'This listing has been unlisted or is pending team verification. No private details are exposed.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            {lang === 'hi' ? 'वापस जाएँ' : 'Close'}
          </button>
        </div>
      </div>
    );
  }

  const rev = listing.approvedRevision;
  const district = getDistrictById(rev.districtId);
  const publicPhotos = rev.media.filter((m) => m.kind === 'public_photo' && m.status === 'approved');
  const publicVideos = rev.media.filter((m) => m.kind === 'public_property_video' && m.status === 'approved');

  const isInterested = interestRecord?.state === 'interested';
  const isNonInterested = interestRecord?.state === 'non_interested';

  const categoryLabels: Record<string, { en: string; hi: string }> = {
    house: { en: 'House', hi: 'मकान' },
    vacant_plot: { en: 'Vacant Plot', hi: 'खाली प्लॉट' },
    agriculture: { en: 'Agriculture Land', hi: 'कृषि भूमि' },
    industrial: { en: 'Industrial / Warehouse', hi: 'औद्योगिक / गोदाम' },
    shop_office: { en: 'Shop / Office', hi: 'दुकान / ऑफिस' },
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-3 sm:p-6 overflow-y-auto">
      <div className="relative bg-white rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto border border-slate-200">
        {/* Top Modal Bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-mono font-semibold text-slate-900">{listing.publicId}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.module === 'sale' ? (lang === 'hi' ? 'बिक्री' : 'For Sale') : (lang === 'hi' ? 'किराया' : 'For Rent')}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{lang === 'hi' ? district.nameHi : district.nameEn}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Architectural Gallery & Public Specs */}
          <div className="lg:col-span-7 p-6 space-y-6 border-b lg:border-b-0 lg:border-r border-slate-200">
            <PropertyVisual
              category={rev.category}
              module={listing.module}
              variant={rev.visualVariant}
              districtLabel={lang === 'hi' ? district.nameHi : district.nameEn}
              publicId={listing.publicId}
              className="aspect-[16/10] w-full rounded-lg border border-slate-200"
            />

            {/* Approved Public Media Inventory (strictly excludes private surroundings video & ownership papers) */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 border-b border-slate-100 pb-4">
              <span className="inline-flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#8B5A2B]" />
                {publicPhotos.length > 0
                  ? `${publicPhotos[0].label}`
                  : lang === 'hi'
                  ? 'स्वीकृत फोटो उपलब्ध'
                  : 'Approved Photos Verified'}
              </span>
              {publicVideos.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Film className="w-3.5 h-3.5 text-[#8B5A2B]" />
                  {publicVideos[0].label}
                </span>
              )}
            </div>

            <div className="space-y-3">
              <div className="text-xs text-slate-500 flex items-center gap-2">
                <span>{lang === 'hi' ? categoryLabels[rev.category].hi : categoryLabels[rev.category].en}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {rev.colonyOrSector}, {rev.townOrVillage}, {lang === 'hi' ? district.nameHi : district.nameEn}
                </span>
              </div>
              <h2 className="text-2xl font-bold text-slate-900 leading-snug text-balance">
                {lang === 'hi' ? rev.titleHi : rev.titleEn}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'hi' ? rev.descriptionHi : rev.descriptionEn}
              </p>
            </div>

            {/* Structured Public Specifications Grid */}
            <div className="pt-2">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                {lang === 'hi' ? 'प्रॉपर्टी विवरण' : 'Property Specifications'}
              </h3>
              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm border-t border-slate-200 pt-3">
                <div>
                  <dt className="text-xs text-slate-500">{lang === 'hi' ? 'क्षेत्रफल (मूल व रूपांतरित)' : 'Area (Entered & Normalized)'}</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums">
                    {rev.areaValue} {lang === 'hi' ? AREA_UNIT_LABELS[rev.areaUnit].hi : AREA_UNIT_LABELS[rev.areaUnit].en}
                    <span className="block text-xs text-slate-500">
                      ≈ {Math.round(rev.normalizedSqFt).toLocaleString('en-IN')} sq.ft ({Math.round(rev.normalizedSqYd).toLocaleString('en-IN')} sq.yd)
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">{lang === 'hi' ? 'व्यापक लोकेशन (जिला / तहसील)' : 'Broad Locality (District / Tehsil)'}</dt>
                  <dd className="font-medium text-slate-900">
                    {lang === 'hi' ? district.nameHi : district.nameEn} · {rev.tehsil}
                  </dd>
                </div>
                {rev.roadAccess && (
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'सड़क / पहुँच' : 'Road & Access'}</dt>
                    <dd className="text-slate-900">{rev.roadAccess}</dd>
                  </div>
                )}
                {rev.electricityStatus && (
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'बिजली सुविधा' : 'Electricity'}</dt>
                    <dd className="text-slate-900">{rev.electricityStatus}</dd>
                  </div>
                )}
                {rev.rooms !== undefined && (
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'कमरे / बाथरूम' : 'Rooms / Bathrooms'}</dt>
                    <dd className="text-slate-900 tabular-nums">
                      {rev.rooms} / {rev.bathrooms ?? '-'}
                    </dd>
                  </div>
                )}
                {rev.irrigationSource && (
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'सिंचाई स्रोत' : 'Irrigation Source'}</dt>
                    <dd className="text-slate-900">{rev.irrigationSource}</dd>
                  </div>
                )}
                {rev.permittedIndustrialUse && (
                  <div className="col-span-2">
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'अनुमत औद्योगिक उपयोग' : 'Indicated Industrial Use'}</dt>
                    <dd className="text-slate-900">{rev.permittedIndustrialUse}</dd>
                    <p className="text-xs text-amber-800 mt-1">
                      {lang === 'hi'
                        ? 'नोट: प्रस्तावित उपयोग सरकारी अनुमति का प्रमाण नहीं है।'
                        : 'Note: Proposed use is not legal proof of statutory industrial permission.'}
                    </p>
                  </div>
                )}
              </dl>
            </div>

            {/* Rental-Specific Public Terms (Only for Rent module) */}
            {listing.module === 'rent' && (
              <div className="pt-2 border-t border-slate-200 space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">
                  {lang === 'hi' ? 'किराया एवं शर्तें' : 'Rental Terms'}
                </h3>
                <dl className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                  {rev.availableUnitDesc && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">{lang === 'hi' ? 'उपलब्ध यूनिट' : 'Available Unit'}</dt>
                      <dd className="text-slate-900">{rev.availableUnitDesc}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'उपलब्धता तिथि' : 'Availability Date'}</dt>
                    <dd className="font-mono text-slate-900">{rev.availabilityDate || '-'}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'फर्निशिंग' : 'Furnishing'}</dt>
                    <dd className="text-slate-900 capitalize">{(rev.furnishing || 'unfurnished').replace('_', ' ')}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'सिक्योरिटी डिपॉजिट' : 'Security Deposit'}</dt>
                    <dd className="font-mono text-slate-900">
                      {rev.depositAmountInr ? formatInr(rev.depositAmountInr) : lang === 'hi' ? 'आपसी सहमति से' : 'As agreed'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">{lang === 'hi' ? 'मेंटेनेंस' : 'Maintenance'}</dt>
                    <dd className="text-slate-900">
                      {rev.maintenanceIncluded === 'included'
                        ? lang === 'hi'
                          ? 'किराये में शामिल'
                          : 'Included in rent'
                        : rev.maintenanceMonthlyInr
                        ? `${formatInr(rev.maintenanceMonthlyInr)}/mo (Separate)`
                        : lang === 'hi'
                        ? 'अलग से देय'
                        : 'Separate'}
                    </dd>
                  </div>
                  {rev.utilitiesNote && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">{lang === 'hi' ? 'यूटिलिटीज' : 'Utilities'}</dt>
                      <dd className="text-slate-900">{rev.utilitiesNote}</dd>
                    </div>
                  )}
                  {rev.agreementTermsNote && (
                    <div className="col-span-2">
                      <dt className="text-xs text-slate-500">{lang === 'hi' ? 'एग्रीमेंट शर्तें' : 'Agreement Terms'}</dt>
                      <dd className="text-slate-900">{rev.agreementTermsNote}</dd>
                    </div>
                  )}
                </dl>
              </div>
            )}
          </div>

          {/* Right: Contiguous Decision, Verification Summary & Official Company Contact */}
          <div className="lg:col-span-5 p-6 bg-slate-50/70 space-y-6">
            {/* Price / Rent Summary */}
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">
                {listing.module === 'sale'
                  ? lang === 'hi'
                    ? 'कुल माँग कीमत (Asking Price)'
                    : 'Total Asking Price'
                  : lang === 'hi'
                  ? `किराया (${rev.rentPeriod})`
                  : `Rent (${rev.rentPeriod})`}
              </div>
              <div className="text-3xl font-bold text-slate-900 font-mono tabular-nums">
                {listing.module === 'sale'
                  ? formatInrCompact(rev.salePriceInr || 0, lang)
                  : formatInr(rev.rentAmountInr || 0)}
              </div>
              {listing.module === 'sale' && rev.salePriceInr && (
                <div className="text-xs font-mono text-slate-500 tabular-nums">
                  {formatInr(rev.salePriceInr)}
                </div>
              )}
              {listing.module === 'rent' && rev.rentPeriod !== 'monthly' && rev.monthlyEquivalentRentInr && (
                <div className="text-xs text-slate-600 font-mono">
                  {lang === 'hi' ? 'मासिक समतुल्य:' : 'Monthly equivalent:'} {formatInr(rev.monthlyEquivalentRentInr)}/mo
                </div>
              )}
            </div>

            {/* Verification Summary (Explicit Level + Date + Scope + Non-Guarantee Disclaimer) */}
            <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#8B5A2B]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  {listing.verification.level === 'detailed'
                    ? lang === 'hi'
                      ? 'विशेषज्ञ द्वारा विस्तृत जाँच'
                      : 'Detailed Expert Verification'
                    : lang === 'hi'
                    ? 'बुनियादी दस्तावेज़ जाँच'
                    : 'Basic Document Check'}
                </span>
              </div>
              <div className="text-xs font-mono text-slate-500">
                {lang === 'hi' ? 'सत्यापन तिथि:' : 'Checked on:'} {listing.verification.verifiedAt || '-'}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {lang === 'hi' ? listing.verification.publicScopeHi : listing.verification.publicScopeEn}
              </p>
              <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100 leading-relaxed">
                {lang === 'hi'
                  ? 'अस्वीकरण: यह जाँच उपलब्ध कागजात पर आधारित है, पूर्ण कानूनी गारंटी नहीं है। अंतिम सौदे से पहले स्वतंत्र कानूनी सत्यापन कराएँ।'
                  : 'Disclaimer: Verification reflects reviewed documents and scope only; it is not an absolute legal guarantee.'}
              </p>
            </div>

            {/* Interest Controls (Exact Prompt 08 Rules) */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-800">
                {lang === 'hi' ? 'क्या आप इस प्रॉपर्टी में रुचि रखते हैं?' : 'Record Your Interest'}
              </div>

              {isInterested ? (
                <div className="p-3.5 rounded-lg bg-[#8B5A2B]/10 border border-[#8B5A2B]/25 space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#8B5A2B]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{lang === 'hi' ? 'रुचि दर्ज हो चुकी है (Interested)' : 'Marked as Interested'}</span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {lang === 'hi'
                      ? 'MorGharCG टीम को आपकी लीड भेज दी गई है। हमारे प्रतिनिधि जल्द आपसे संपर्क करेंगे। एक बार रुचि दर्ज होने के बाद इसे Non-interested में नहीं बदला जा सकता।'
                      : 'Your lead has been sent to the MorGharCG desk. Our team will call you shortly. Once marked Interested, this state cannot be reverted.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onMarkInterested(listing)}
                    className="py-2.5 px-4 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg transition-colors cursor-pointer"
                  >
                    {lang === 'hi' ? 'रुचि है (Interested)' : 'Interested'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onMarkNonInterested(listing)}
                    className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                      isNonInterested
                        ? 'bg-slate-200 border-slate-400 text-slate-900'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {lang === 'hi' ? 'रुचि नहीं' : 'Not Interested'}
                  </button>
                </div>
              )}

              {isNonInterested && (
                <p className="text-xs text-slate-500">
                  {lang === 'hi'
                    ? 'नोट: "रुचि नहीं" चुनने पर प्रॉपर्टी छुपती नहीं है और न ही टीम को अलर्ट जाता है। आप बाद में कभी भी "रुचि है" चुन सकते हैं।'
                    : 'Note: Choosing Not Interested keeps the listing visible and creates no staff alert. You can mark Interested anytime later.'}
                </p>
              )}
            </div>

            {/* Official Company Contact (Never Owner's Direct Private Phone) */}
            <div className="p-4 rounded-lg bg-white border border-slate-200 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                {lang === 'hi' ? 'MorGharCG कंपनी सहायता डेस्क' : 'MorGharCG Official Desk'}
              </div>
              <a
                href={COMPANY_CONTACT.phoneHref}
                className="inline-flex items-center gap-2 font-mono text-base font-semibold text-slate-900 hover:text-[#8B5A2B] hover:underline"
              >
                <Phone className="w-4 h-4 text-[#8B5A2B]" />
                <span>{COMPANY_CONTACT.phoneDisplay}</span>
              </a>
              <p className="text-xs text-slate-600 leading-relaxed">
                {lang === 'hi'
                  ? `सीधे कॉल करते समय प्रॉपर्टी ID "${listing.publicId}" बताएँ। गोपनीयता नियम के कारण मालिक का व्यक्तिगत नंबर और सटीक पता सार्वजनिक नहीं किया जाता।`
                  : `Quote Property ID "${listing.publicId}" when calling our desk. Owner mobile numbers and exact plot/house identifiers are kept strictly private.`}
              </p>
            </div>

            {/* Transparent Fee Reminder */}
            <div className="text-xs text-slate-600 leading-relaxed border-t border-slate-200 pt-4">
              {listing.module === 'sale'
                ? lang === 'hi'
                  ? 'बिक्री शुल्क नीति: विक्रेता से न्यूनतम 0.5% · खरीदार से 1% — अंतिम तय शुद्ध सौदा राशि पर (अंतिम डॉक्यूमेंटेशन वाले दिन देय)।'
                  : 'Sale Fee Policy: 0.5% minimum from Seller · 1% from Buyer on final agreed net sale amount (due on final documentation day).'
                : lang === 'hi'
                ? 'किराया शुल्क नीति: एग्रीमेंट होने पर मकान मालिक और किरायेदार दोनों से अंतिम मासिक किराये का 50%–50% एक बार (डिपॉजिट व अलग मेंटेनेंस शामिल नहीं)।'
                : 'Rent Fee Policy: One-time 50% of final agreed monthly rent from Landlord + 50% from Tenant at agreement (deposit & separate maintenance excluded).'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
