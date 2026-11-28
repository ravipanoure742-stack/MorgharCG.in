import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  EyeOff,
  FileText,
  Film,
  Image as ImageIcon,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {
  AREA_UNIT_LABELS,
  CHHATTISGARH_DISTRICTS,
  UNLIST_REASONS,
  computeMonthlyEquivalentRent,
  formatInr,
  formatInrCompact,
  getDistrictById,
  normalizeArea,
} from '../data/chhattisgarhData';
import {
  AreaUnit,
  FurnishingStatus,
  Language,
  ListingModule,
  ListingRevision,
  MediaAssetRef,
  PropertyCategory,
  PropertyListing,
  RentPeriod,
  UserProfile,
} from '../types/morghar';

interface SellerPortalViewProps {
  lang: Language;
  currentUser: UserProfile | null;
  onRequireLogin: () => void;
  listings: PropertyListing[];
  onCreateOrUpdateListing: (payload: {
    editingPublicId?: string;
    module: ListingModule;
    asDraft: boolean;
    revision: Omit<ListingRevision, 'revisionId' | 'versionNumber' | 'updatedAt'>;
    privateData: PropertyListing['privateData'];
  }) => void;
  onInstantUnlistByUser: (publicId: string, reasonId: string, customText?: string) => void;
  onRequestRelist: (publicId: string) => void;
}

export const SellerPortalView: React.FC<SellerPortalViewProps> = ({
  lang,
  currentUser,
  onRequireLogin,
  listings,
  onCreateOrUpdateListing,
  onInstantUnlistByUser,
  onRequestRelist,
}) => {
  const [subTab, setSubTab] = useState<'my_listings' | 'submit_sale' | 'submit_rent'>('my_listings');
  const [editingListingId, setEditingListingId] = useState<string | null>(null);

  // Form State
  const [category, setCategory] = useState<PropertyCategory>('house');
  const [titleEn, setTitleEn] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [districtId, setDistrictId] = useState('cg-raipur');
  const [tehsil, setTehsil] = useState('Raipur');
  const [developmentBlock, setDevelopmentBlock] = useState('Dharsiwa');
  const [panchayatOrBody, setPanchayatOrBody] = useState('Raipur Municipal Corporation');
  const [townOrVillage, setTownOrVillage] = useState('Raipur');
  const [colonyOrSector, setColonyOrSector] = useState('');
  const [industrialEstate, setIndustrialEstate] = useState('');
  const [missingLocalityFlag, setMissingLocalityFlag] = useState(false);
  const [missingLocalityText, setMissingLocalityText] = useState('');

  // Area & Pricing
  const [areaValue, setAreaValue] = useState('1500');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq_ft');
  const [salePriceInr, setSalePriceInr] = useState('');
  const [rentAmountInr, setRentAmountInr] = useState('');
  const [rentPeriod, setRentPeriod] = useState<RentPeriod>('monthly');
  const [availabilityDate, setAvailabilityDate] = useState('2026-12-01');
  const [availableUnitDesc, setAvailableUnitDesc] = useState('');
  const [depositAmountInr, setDepositAmountInr] = useState('');
  const [depositRefundStatus, setDepositRefundStatus] = useState('');
  const [maintenanceIncluded, setMaintenanceIncluded] = useState<'included' | 'separate' | 'not_applicable'>('separate');
  const [maintenanceMonthlyInr, setMaintenanceMonthlyInr] = useState('');
  const [utilitiesNote, setUtilitiesNote] = useState('');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>('semi_furnished');
  const [agreementTermsNote, setAgreementTermsNote] = useState('');

  // Category details
  const [rooms, setRooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('2');
  const [roadAccess, setRoadAccess] = useState('');
  const [electricityStatus, setElectricityStatus] = useState('');
  const [irrigationSource, setIrrigationSource] = useState('');
  const [permittedIndustrialUse, setPermittedIndustrialUse] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionHi, setDescriptionHi] = useState('');

  // Private Owner / Submitter / Identifiers
  const [actualOwnerName, setActualOwnerName] = useState('');
  const [submitterRelationship, setSubmitterRelationship] = useState<
    'self_owner' | 'family_member' | 'authorized_representative' | 'broker_partner'
  >('self_owner');
  const [primaryMobile, setPrimaryMobile] = useState(currentUser?.mobile || '');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [exactPlotOrUnitNo, setExactPlotOrUnitNo] = useState('');
  const [khasraOrRevenueId, setKhasraOrRevenueId] = useState('');
  const [exactAddressNote, setExactAddressNote] = useState('');

  // 4 Separate Media Buckets (Prompt 06)
  const [hasPublicPhotos, setHasPublicPhotos] = useState(true);
  const [hasPropertyVideo, setHasPropertyVideo] = useState(true);
  const [hasSurroundingsVideo, setHasSurroundingsVideo] = useState(true);
  const [hasOwnershipDocs, setHasOwnershipDocs] = useState(true);

  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  // Unlist Dialog state
  const [unlistTargetId, setUnlistTargetId] = useState<string | null>(null);
  const [unlistReasonId, setUnlistReasonId] = useState<string>(UNLIST_REASONS[0].id);
  const [unlistCustomText, setUnlistCustomText] = useState('');
  const [unlistError, setUnlistError] = useState('');

  const activeModule: ListingModule = subTab === 'submit_rent' ? 'rent' : 'sale';
  const selectedDistrict = getDistrictById(districtId);

  const myListings = currentUser
    ? listings.filter((l) => l.submitterUid === currentUser.uid)
    : [];

  const resetForm = (mod: ListingModule) => {
    setEditingListingId(null);
    setCategory(mod === 'rent' ? 'house' : 'house');
    setTitleEn('');
    setTitleHi('');
    setDistrictId('cg-raipur');
    setTehsil('Raipur');
    setDevelopmentBlock('Dharsiwa');
    setPanchayatOrBody('Raipur Municipal Corporation');
    setTownOrVillage('Raipur');
    setColonyOrSector('');
    setIndustrialEstate('');
    setMissingLocalityFlag(false);
    setMissingLocalityText('');
    setAreaValue('1500');
    setAreaUnit('sq_ft');
    setSalePriceInr('');
    setRentAmountInr('');
    setRentPeriod('monthly');
    setAvailabilityDate('2026-12-01');
    setAvailableUnitDesc('');
    setDepositAmountInr('');
    setDepositRefundStatus('');
    setMaintenanceIncluded('separate');
    setMaintenanceMonthlyInr('');
    setUtilitiesNote('');
    setFurnishing('semi_furnished');
    setAgreementTermsNote('');
    setRooms('3');
    setBathrooms('2');
    setRoadAccess('');
    setElectricityStatus('');
    setIrrigationSource('');
    setPermittedIndustrialUse('');
    setDescriptionEn('');
    setDescriptionHi('');
    setActualOwnerName(currentUser?.name || '');
    setSubmitterRelationship('self_owner');
    setPrimaryMobile(currentUser?.mobile || '');
    setAlternateMobile('');
    setExactPlotOrUnitNo('');
    setKhasraOrRevenueId('');
    setExactAddressNote('');
    setHasPublicPhotos(true);
    setHasPropertyVideo(true);
    setHasSurroundingsVideo(true);
    setHasOwnershipDocs(true);
    setFormError('');
    setFormSuccess('');
  };

  const startEditListing = (listing: PropertyListing) => {
    const rev = listing.pendingRevision || listing.approvedRevision;
    if (!rev) return;
    setEditingListingId(listing.publicId);
    setSubTab(listing.module === 'rent' ? 'submit_rent' : 'submit_sale');
    setCategory(rev.category);
    setTitleEn(rev.titleEn);
    setTitleHi(rev.titleHi);
    setDistrictId(rev.districtId);
    setTehsil(rev.tehsil);
    setDevelopmentBlock(rev.developmentBlock);
    setPanchayatOrBody(rev.panchayatOrBody);
    setTownOrVillage(rev.townOrVillage);
    setColonyOrSector(rev.colonyOrSector);
    setIndustrialEstate(rev.industrialEstate || '');
    setMissingLocalityFlag(Boolean(rev.missingLocalityFlag));
    setMissingLocalityText(rev.missingLocalityText || '');
    setAreaValue(String(rev.areaValue));
    setAreaUnit(rev.areaUnit);
    setSalePriceInr(rev.salePriceInr ? String(rev.salePriceInr) : '');
    setRentAmountInr(rev.rentAmountInr ? String(rev.rentAmountInr) : '');
    setRentPeriod(rev.rentPeriod || 'monthly');
    setAvailabilityDate(rev.availabilityDate || '2026-12-01');
    setAvailableUnitDesc(rev.availableUnitDesc || '');
    setDepositAmountInr(rev.depositAmountInr ? String(rev.depositAmountInr) : '');
    setDepositRefundStatus(rev.depositRefundStatus || '');
    setMaintenanceIncluded(rev.maintenanceIncluded || 'separate');
    setMaintenanceMonthlyInr(rev.maintenanceMonthlyInr ? String(rev.maintenanceMonthlyInr) : '');
    setUtilitiesNote(rev.utilitiesNote || '');
    setFurnishing(rev.furnishing || 'semi_furnished');
    setAgreementTermsNote(rev.agreementTermsNote || '');
    setRooms(rev.rooms !== undefined ? String(rev.rooms) : '');
    setBathrooms(rev.bathrooms !== undefined ? String(rev.bathrooms) : '');
    setRoadAccess(rev.roadAccess || '');
    setElectricityStatus(rev.electricityStatus || '');
    setIrrigationSource(rev.irrigationSource || '');
    setPermittedIndustrialUse(rev.permittedIndustrialUse || '');
    setDescriptionEn(rev.descriptionEn);
    setDescriptionHi(rev.descriptionHi);
    setActualOwnerName(listing.privateData.actualOwnerName);
    setSubmitterRelationship(listing.privateData.submitterRelationship);
    setPrimaryMobile(listing.privateData.primaryMobile);
    setAlternateMobile(listing.privateData.alternateMobile || '');
    setExactPlotOrUnitNo(listing.privateData.exactPlotOrUnitNo);
    setKhasraOrRevenueId(listing.privateData.khasraOrRevenueId || '');
    setExactAddressNote(listing.privateData.exactAddressNote);
    setFormError('');
    setFormSuccess('');
  };

  const handleDistrictChange = (newId: string) => {
    setDistrictId(newId);
    const d = getDistrictById(newId);
    setTehsil(d.tehsils[0] || '');
    setDevelopmentBlock(d.blocks[0] || '');
    setTownOrVillage(d.nameEn);
    setColonyOrSector(d.majorLocalities[0] || '');
  };

  const handleSubmitForm = (asDraft: boolean) => {
    setFormError('');
    setFormSuccess('');

    if (!currentUser) {
      onRequireLogin();
      return;
    }

    const parsedArea = Number(areaValue) || 0;
    const parsedSale = Number(salePriceInr) || 0;
    const parsedRent = Number(rentAmountInr) || 0;

    // Draft allows incomplete fields; Submission enforces mandatory review prerequisites
    if (!asDraft) {
      if (!titleEn.trim() && !titleHi.trim()) {
        setFormError(lang === 'hi' ? 'कृपया प्रॉपर्टी शीर्षक दर्ज करें।' : 'Please enter a property title.');
        return;
      }
      if (!colonyOrSector.trim() && !missingLocalityFlag) {
        setFormError(
          lang === 'hi'
            ? 'कॉलोनी/सेक्टर दर्ज करें या "Missing Locality" चिह्नित करें।'
            : 'Enter colony/sector or flag Missing Locality for team review.'
        );
        return;
      }
      if (parsedArea <= 0) {
        setFormError(lang === 'hi' ? 'मान्य क्षेत्रफल दर्ज करें।' : 'Enter a valid property area.');
        return;
      }
      if (activeModule === 'sale' && parsedSale <= 0) {
        setFormError(lang === 'hi' ? 'बिक्री के लिए कुल माँग राशि दर्ज करें।' : 'Enter total asking sale price.');
        return;
      }
      if (activeModule === 'rent' && parsedRent <= 0) {
        setFormError(lang === 'hi' ? 'किराया राशि दर्ज करें।' : 'Enter rent amount.');
        return;
      }
      if (!actualOwnerName.trim() || !exactPlotOrUnitNo.trim()) {
        setFormError(
          lang === 'hi'
            ? 'वास्तविक मालिक का नाम और निजी प्लॉट/मकान/खसरा नंबर अनिवार्य हैं (सार्वजनिक नहीं दिखेंगे)।'
            : 'Actual owner name and private plot/unit identifier are required (kept strictly private).'
        );
        return;
      }
      if (!/^[6-9]\d{9}$/.test(primaryMobile.replace(/\D/g, ''))) {
        setFormError(lang === 'hi' ? 'प्राथमिक 10 अंकों का भारतीय मोबाइल दर्ज करें।' : 'Enter valid 10-digit primary mobile.');
        return;
      }
      if (alternateMobile.trim() && !/^[6-9]\d{9}$/.test(alternateMobile.replace(/\D/g, ''))) {
        setFormError(lang === 'hi' ? 'वैकल्पिक मोबाइल नंबर 10 अंकों का होना चाहिए।' : 'Alternate mobile must be 10 valid digits.');
        return;
      }
      if (!hasPublicPhotos || !hasOwnershipDocs) {
        setFormError(
          lang === 'hi'
            ? 'समीक्षा के लिए कम से कम प्रॉपर्टी फोटो और निजी स्वामित्व दस्तावेज़ संलग्न करना अनिवार्य है।'
            : 'Minimum submission media required: Public Property Photos and Private Ownership Papers.'
        );
        return;
      }
    }

    const media: MediaAssetRef[] = [];
    const nowIso = new Date().toISOString();
    if (hasPublicPhotos) {
      media.push({
        id: `m-photo-${Date.now()}`,
        label: 'Uploaded Property Photos (Metadata Stripped)',
        kind: 'public_photo',
        uploadedAt: nowIso,
        fileSizeLabel: '3.6 MB',
        metadataStripped: true,
        status: 'pending_moderation',
      });
    }
    if (hasPropertyVideo) {
      media.push({
        id: `m-pvid-${Date.now()}`,
        label: 'Property-Only Interior/Structure Video',
        kind: 'public_property_video',
        uploadedAt: nowIso,
        fileSizeLabel: '22 MB',
        metadataStripped: true,
        status: 'pending_moderation',
      });
    }
    if (hasSurroundingsVideo) {
      media.push({
        id: `m-svid-${Date.now()}`,
        label: 'Property + Surroundings Verification Video (Private)',
        kind: 'private_surroundings_video',
        uploadedAt: nowIso,
        fileSizeLabel: '18 MB',
        metadataStripped: true,
        status: 'pending_moderation',
      });
    }
    if (hasOwnershipDocs) {
      media.push({
        id: `m-doc-${Date.now()}`,
        label: 'Ownership / B1 / Khasra / Registry Copy (Private)',
        kind: 'private_document',
        uploadedAt: nowIso,
        fileSizeLabel: '2.2 MB PDF',
        metadataStripped: true,
        status: 'pending_moderation',
      });
    }

    const { normalizedSqYd, normalizedSqFt } = normalizeArea(parsedArea || 1000, areaUnit);

    onCreateOrUpdateListing({
      editingPublicId: editingListingId || undefined,
      module: activeModule,
      asDraft,
      revision: {
        titleEn: titleEn.trim() || titleHi.trim() || 'Untitled Chhattisgarh Draft',
        titleHi: titleHi.trim() || titleEn.trim() || 'अधूरा छत्तीसगढ़ ड्राफ्ट',
        category,
        districtId,
        tehsil,
        developmentBlock,
        panchayatOrBody,
        townOrVillage,
        colonyOrSector: colonyOrSector.trim() || (missingLocalityText.trim() || 'Team Review Locality'),
        industrialEstate: industrialEstate.trim() || undefined,
        missingLocalityFlag,
        missingLocalityText: missingLocalityText.trim() || undefined,
        areaValue: parsedArea || 1000,
        areaUnit,
        normalizedSqYd,
        normalizedSqFt,
        salePriceInr: activeModule === 'sale' ? parsedSale : undefined,
        rentAmountInr: activeModule === 'rent' ? parsedRent : undefined,
        rentPeriod: activeModule === 'rent' ? rentPeriod : undefined,
        monthlyEquivalentRentInr:
          activeModule === 'rent' ? computeMonthlyEquivalentRent(parsedRent, rentPeriod) : undefined,
        availabilityDate: activeModule === 'rent' ? availabilityDate : undefined,
        availableUnitDesc: activeModule === 'rent' ? availableUnitDesc.trim() || undefined : undefined,
        depositAmountInr: activeModule === 'rent' && depositAmountInr ? Number(depositAmountInr) : undefined,
        depositRefundStatus: activeModule === 'rent' ? depositRefundStatus.trim() || undefined : undefined,
        maintenanceIncluded: activeModule === 'rent' ? maintenanceIncluded : undefined,
        maintenanceMonthlyInr:
          activeModule === 'rent' && maintenanceMonthlyInr ? Number(maintenanceMonthlyInr) : undefined,
        utilitiesNote: activeModule === 'rent' ? utilitiesNote.trim() || undefined : undefined,
        furnishing: activeModule === 'rent' ? furnishing : undefined,
        agreementTermsNote: activeModule === 'rent' ? agreementTermsNote.trim() || undefined : undefined,
        rooms: rooms ? Number(rooms) : undefined,
        bathrooms: bathrooms ? Number(bathrooms) : undefined,
        roadAccess: roadAccess.trim() || undefined,
        electricityStatus: electricityStatus.trim() || undefined,
        irrigationSource: category === 'agriculture' ? irrigationSource.trim() || undefined : undefined,
        permittedIndustrialUse: category === 'industrial' ? permittedIndustrialUse.trim() || undefined : undefined,
        descriptionEn: descriptionEn.trim() || 'Chhattisgarh property submission.',
        descriptionHi: descriptionHi.trim() || descriptionEn.trim() || 'छत्तीसगढ़ प्रॉपर्टी विवरण।',
        visualVariant: Math.floor(Math.random() * 8) + 1,
        media,
      },
      privateData: {
        actualOwnerName: actualOwnerName.trim() || currentUser.name,
        submitterName: currentUser.name,
        submitterRelationship,
        primaryMobile: primaryMobile.replace(/\D/g, '') || currentUser.mobile,
        alternateMobile: alternateMobile.replace(/\D/g, '') || undefined,
        alternateVerifiedByTeam: false,
        exactPlotOrUnitNo: exactPlotOrUnitNo.trim() || 'Pending Plot ID',
        khasraOrRevenueId: khasraOrRevenueId.trim() || undefined,
        exactAddressNote: exactAddressNote.trim() || 'Private landmark note',
        internalStaffNotes: [],
      },
    });

    setFormSuccess(
      asDraft
        ? lang === 'hi'
          ? 'ड्राफ्ट सुरक्षित हो गया। आप इसे कभी भी पूरा करके समीक्षा के लिए भेज सकते हैं।'
          : 'Draft saved safely. You can complete and submit it anytime.'
        : editingListingId
        ? lang === 'hi'
          ? 'संशोधित संस्करण (Review Candidate) टीम समीक्षा के लिए भेजा गया। स्वीकृत संस्करण तब तक लाइव रहेगा।'
          : 'Edited revision candidate submitted for review. Any currently approved version stays live until review completes.'
        : lang === 'hi'
        ? 'लिस्टिंग निजी रूप से जमा हो गई है। MorGharCG टीम आपसे बात और दस्तावेज़ जाँच के बाद इसे प्रकाशित करेगी।'
        : 'Listing submitted privately. MorGharCG team will verify details and documents before public publication.'
    );
    setSubTab('my_listings');
    setEditingListingId(null);
  };

  const confirmUnlist = () => {
    setUnlistError('');
    if (!unlistTargetId) return;
    if (unlistReasonId === 'other' && unlistCustomText.trim().length < 5) {
      setUnlistError(
        lang === 'hi'
          ? '"अन्य" चुनने पर स्पष्ट कारण लिखना अनिवार्य है।'
          : 'Custom reason text is mandatory when selecting Other.'
      );
      return;
    }
    onInstantUnlistByUser(unlistTargetId, unlistReasonId, unlistCustomText.trim() || undefined);
    setUnlistTargetId(null);
    setUnlistCustomText('');
  };

  const statusLabels: Record<PropertyListing['status'], { en: string; hi: string; cls: string }> = {
    draft: { en: 'Draft (Private)', hi: 'ड्राफ्ट (निजी)', cls: 'text-slate-600' },
    pending_review: { en: 'Pending Team Review (Private)', hi: 'टीम समीक्षा में (निजी)', cls: 'text-amber-700' },
    approved_active: { en: 'Approved & Live', hi: 'स्वीकृत और लाइव', cls: 'text-[#8B5A2B]' },
    rejected: { en: 'Rejected by Review', hi: 'अस्वीकृत', cls: 'text-red-700' },
    unlisted_by_user: { en: 'Unlisted by You', hi: 'आपके द्वारा अनलिस्ट', cls: 'text-slate-700' },
    unlisted_by_company: { en: 'Unlisted by Company', hi: 'कंपनी द्वारा अनलिस्ट', cls: 'text-red-700' },
    relist_requested: { en: 'Relist Approval Pending', hi: 'रिलिस्ट स्वीकृति लंबित', cls: 'text-amber-700' },
  };

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white rounded-xl border border-slate-200 p-8 sm:p-10 text-center space-y-5">
          <h1 className="text-2xl font-bold text-slate-900">
            {lang === 'hi' ? 'अपनी छत्तीसगढ़ प्रॉपर्टी लिस्ट करें' : 'List Your Chhattisgarh Property'}
          </h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            {lang === 'hi'
              ? 'बिक्री या किराये की लिस्टिंग जमा करने, ड्राफ्ट सेव करने, एडिट करने या तुरंत अनलिस्ट करने के लिए अपने +91 सत्यापित मोबाइल नंबर से लॉगिन करें। बिक्री सौदा पूरा होने पर विक्रेता से न्यूनतम 0.5% शुल्क देय है।'
              : 'Sign in with your verified +91 Indian mobile number to submit separate Sale or Rent listings, save drafts, edit versions, or instantly unlist. Seller sale fee is 0.5% minimum upon final deal.'}
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
          >
            {lang === 'hi' ? 'मोबाइल OTP से लॉगिन करें' : 'Sign In with Mobile OTP'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 pb-16">
      {/* Header & Separated Sale / Rent Submission Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {lang === 'hi' ? 'विक्रेता / मालिक प्रॉपर्टी पोर्टल' : 'Seller & Owner Listing Portal'}
          </h1>
          <p className="text-sm text-slate-600">
            {lang === 'hi'
              ? 'बिक्री और किराये की प्रॉपर्टी अलग-अलग जमा करें। एक ही प्रॉपर्टी दोनों में हो तो अलग ID जारी होती है।'
              : 'Keep Sale and Rent submissions strictly separate. Same property listed for both gets distinct permanent IDs.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingListingId(null);
              setSubTab('my_listings');
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'my_listings'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {lang === 'hi' ? `मेरी लिस्टिंग (${myListings.length})` : `My Listings (${myListings.length})`}
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm('sale');
              setSubTab('submit_sale');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'submit_sale'
                ? 'bg-[#8B5A2B] text-white'
                : 'bg-white text-[#8B5A2B] border border-[#8B5A2B]/40 hover:bg-[#8B5A2B]/5'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'नई बिक्री लिस्टिंग' : 'New Sale Listing'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm('rent');
              setSubTab('submit_rent');
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'submit_rent'
                ? 'bg-[#8B5A2B] text-white'
                : 'bg-white text-[#8B5A2B] border border-[#8B5A2B]/40 hover:bg-[#8B5A2B]/5'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'नई किराया लिस्टिंग' : 'New Rent Listing'}</span>
          </button>
        </div>
      </div>

      {formSuccess && (
        <div className="p-4 rounded-lg bg-[#8B5A2B]/10 border border-[#8B5A2B]/25 flex items-center gap-2.5 text-sm text-[#8B5A2B] font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* TAB 1: MY LISTINGS LIFECYCLE MANAGER */}
      {subTab === 'my_listings' && (
        <div className="space-y-4">
          {myListings.length === 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">
                {lang === 'hi' ? 'आपकी कोई लिस्टिंग अभी नहीं है' : 'No listings under this account yet'}
              </p>
              <p className="text-sm text-slate-500">
                {lang === 'hi'
                  ? 'बिक्री या किराये की प्रॉपर्टी जोड़ने के लिए ऊपर दिए बटन का उपयोग करें।'
                  : 'Use the New Sale Listing or New Rent Listing buttons above to begin.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {myListings.map((item) => {
                const displayRev = item.approvedRevision || item.pendingRevision;
                if (!displayRev) return null;
                const dist = getDistrictById(displayRev.districtId);
                const statusInfo = statusLabels[item.status];
                const hasPendingEdit = item.status === 'approved_active' && item.pendingRevision !== null;

                return (
                  <div
                    key={item.publicId}
                    className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900">{item.publicId}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.module === 'sale' ? (lang === 'hi' ? 'बिक्री' : 'Sale') : (lang === 'hi' ? 'किराया' : 'Rent')}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusInfo.cls}`}>
                            {lang === 'hi' ? statusInfo.hi : statusInfo.en}
                          </span>
                          {hasPendingEdit && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">
                                {lang === 'hi'
                                  ? 'संशोधन समीक्षाधीन (पुराना स्वीकृत लाइव)'
                                  : 'Edit Pending Review (Approved Live)'}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900">
                          {lang === 'hi' ? displayRev.titleHi : displayRev.titleEn}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {displayRev.colonyOrSector}, {displayRev.townOrVillage}, {lang === 'hi' ? dist.nameHi : dist.nameEn} ·{' '}
                          <span className="font-mono">
                            {displayRev.areaValue} {AREA_UNIT_LABELS[displayRev.areaUnit].short}
                          </span>{' '}
                          ·{' '}
                          <span className="font-mono font-semibold text-slate-900">
                            {item.module === 'sale'
                              ? formatInrCompact(displayRev.salePriceInr || 0, lang)
                              : `${formatInr(displayRev.rentAmountInr || 0)}/${displayRev.rentPeriod}`}
                          </span>
                        </p>
                        {item.unlistReason && (
                          <p className="text-xs text-amber-800 pt-1">
                            {lang === 'hi' ? 'अनलिस्ट कारण:' : 'Unlist Reason:'} {item.unlistReason}
                            {item.unlistCustomText ? ` — ${item.unlistCustomText}` : ''}
                          </p>
                        )}
                      </div>

                      {/* Lifecycle Action Controls */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {item.status !== 'unlisted_by_user' &&
                          item.status !== 'unlisted_by_company' &&
                          item.status !== 'relist_requested' && (
                            <button
                              type="button"
                              onClick={() => startEditListing(item)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{lang === 'hi' ? 'एडिट करें' : 'Edit'}</span>
                            </button>
                          )}

                        {(item.status === 'approved_active' || item.status === 'pending_review') && (
                          <button
                            type="button"
                            onClick={() => {
                              setUnlistTargetId(item.publicId);
                              setUnlistError('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <EyeOff className="w-3.5 h-3.5" />
                            <span>{lang === 'hi' ? 'तुरंत अनलिस्ट करें' : 'Instant Unlist'}</span>
                          </button>
                        )}

                        {(item.status === 'unlisted_by_user' || item.status === 'unlisted_by_company') && (
                          <button
                            type="button"
                            onClick={() => onRequestRelist(item.publicId)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>{lang === 'hi' ? 'रिलिस्ट अनुरोध भेजें' : 'Request Relist'}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Instant Unlist Confirmation Box */}
                    {unlistTargetId === item.publicId && (
                      <div className="p-4 rounded-lg bg-red-50/70 border border-red-200 space-y-3">
                        <div className="text-xs font-semibold text-red-900">
                          {lang === 'hi'
                            ? 'तुरंत अनलिस्ट करें (किसी स्वीकृति की प्रतीक्षा नहीं; टीम को सूचना भेजी जाएगी)'
                            : 'Instant Unlist (Takes effect immediately without approval; notifies MorGharCG team)'}
                        </div>
                        <select
                          value={unlistReasonId}
                          onChange={(e) => setUnlistReasonId(e.target.value)}
                          className="w-full sm:max-w-md px-3 py-2 text-xs border border-red-200 rounded-lg bg-white"
                        >
                          {UNLIST_REASONS.map((r) => (
                            <option key={r.id} value={r.id}>
                              {lang === 'hi' ? r.hi : r.en}
                            </option>
                          ))}
                        </select>
                        {unlistReasonId === 'other' && (
                          <input
                            type="text"
                            value={unlistCustomText}
                            onChange={(e) => setUnlistCustomText(e.target.value)}
                            placeholder={lang === 'hi' ? 'कृपया कारण लिखें (अनिवार्य)...' : 'Enter reason text (mandatory)...'}
                            className="w-full sm:max-w-md px-3 py-2 text-xs border border-red-200 rounded-lg bg-white block"
                          />
                        )}
                        {unlistError && <p className="text-xs text-red-700 font-medium">{unlistError}</p>}
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={confirmUnlist}
                            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-md cursor-pointer"
                          >
                            {lang === 'hi' ? 'अभी अनलिस्ट करें' : 'Confirm Immediate Unlist'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setUnlistTargetId(null)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                          >
                            {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2 & 3: SALE OR RENT SUBMISSION / EDIT FORM */}
      {(subTab === 'submit_sale' || subTab === 'submit_rent') && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {editingListingId
                  ? lang === 'hi'
                    ? `लिस्टिंग एडिट करें (${editingListingId})`
                    : `Edit Listing (${editingListingId})`
                  : activeModule === 'sale'
                  ? lang === 'hi'
                    ? 'नई बिक्री (Sale) प्रॉपर्टी जमा करें'
                    : 'Submit New Sale Property'
                  : lang === 'hi'
                  ? 'नई किराया (Rent) प्रॉपर्टी जमा करें'
                  : 'Submit New Rental Property'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {editingListingId
                  ? lang === 'hi'
                    ? 'नया संशोधन Review Candidate बनेगा; स्वीकृति तक पुराना अनुमोदित संस्करण लाइव रहेगा।'
                    : 'Changes create a review candidate; previously approved public version remains live until approved.'
                  : lang === 'hi'
                  ? 'जमा करने पर लिस्टिंग निजी रहेगी और MorGharCG टीम द्वारा जाँच व कॉल के बाद ही सार्वजनिक होगी।'
                  : 'New submissions stay strictly private until reviewed and approved by the MorGharCG team.'}
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              {activeModule === 'sale' ? 'Module: SALE · Seller Fee 0.5% (Min)' : 'Module: RENT · 50%/50% Agreement Fee'}
            </span>
          </div>

          {formError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {formError}
            </div>
          )}

          {/* 1. Category & Headline */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? '1. प्रॉपर्टी श्रेणी और शीर्षक' : '1. Property Category & Title'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'श्रेणी *' : 'Category *'}
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PropertyCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="house">{lang === 'hi' ? 'मकान (House)' : 'House'}</option>
                  {activeModule === 'sale' && (
                    <option value="vacant_plot">{lang === 'hi' ? 'खाली प्लॉट (Vacant Plot)' : 'Vacant Plot'}</option>
                  )}
                  {activeModule === 'sale' && (
                    <option value="agriculture">{lang === 'hi' ? 'कृषि भूमि (Agriculture)' : 'Agriculture Land'}</option>
                  )}
                  <option value="shop_office">{lang === 'hi' ? 'दुकान / ऑफिस (Shop / Office)' : 'Shop / Office'}</option>
                  <option value="industrial">{lang === 'hi' ? 'औद्योगिक / गोदाम (Industrial / Warehouse)' : 'Industrial / Warehouse'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'शीर्षक (हिंदी) *' : 'Title (Hindi)'}
                </label>
                <input
                  type="text"
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  placeholder="जैसे: शंकर नगर रायपुर में 3 BHK स्वतंत्र मकान"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'शीर्षक (English) *' : 'Title (English) *'}
                </label>
                <input
                  type="text"
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. 3 BHK Independent House in Shankar Nagar, Raipur"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* 2. Chhattisgarh Structured Location (Independent Tehsil / Block / Panchayat fields) */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi'
                ? '2. छत्तीसगढ़ लोकेशन (व्यापक क्षेत्र सार्वजनिक रहेगा)'
                : '2. Chhattisgarh Structured Location (Broad Locality Public)'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'जिला (Chhattisgarh) *' : 'District (Chhattisgarh) *'}
                </label>
                <select
                  value={districtId}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {CHHATTISGARH_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {lang === 'hi' ? `${d.nameHi} (${d.nameEn})` : `${d.nameEn} (${d.nameHi})`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'तहसील (स्वतंत्र फ़ील्ड)' : 'Tehsil (Independent Field)'}
                </label>
                <select
                  value={tehsil}
                  onChange={(e) => setTehsil(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {selectedDistrict.tehsils.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'विकासखंड / ब्लॉक (स्वतंत्र फ़ील्ड)' : 'Development Block (Independent)'}
                </label>
                <select
                  value={developmentBlock}
                  onChange={(e) => setDevelopmentBlock(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {selectedDistrict.blocks.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'पंचायत / नगरीय निकाय' : 'Gram Panchayat / Municipal Body'}
                </label>
                <input
                  type="text"
                  value={panchayatOrBody}
                  onChange={(e) => setPanchayatOrBody(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'शहर / ग्राम *' : 'Town / Village *'}
                </label>
                <input
                  type="text"
                  value={townOrVillage}
                  onChange={(e) => setTownOrVillage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'कॉलोनी / सेक्टर / वार्ड *' : 'Colony / Sector / Ward *'}
                </label>
                <input
                  type="text"
                  value={colonyOrSector}
                  onChange={(e) => setColonyOrSector(e.target.value)}
                  list="cg-localities-datalist"
                  placeholder={selectedDistrict.majorLocalities[0]}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <datalist id="cg-localities-datalist">
                  {selectedDistrict.majorLocalities.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>
              {category === 'industrial' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'औद्योगिक क्षेत्र (यदि लागू हो)' : 'Industrial Estate (if applicable)'}
                  </label>
                  <input
                    type="text"
                    value={industrialEstate}
                    onChange={(e) => setIndustrialEstate(e.target.value)}
                    placeholder={selectedDistrict.industrialEstates[0] || 'CSIDC Industrial Area'}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={missingLocalityFlag}
                onChange={(e) => setMissingLocalityFlag(e.target.checked)}
                className="accent-[#8B5A2B]"
              />
              <span>
                {lang === 'hi'
                  ? 'मेरी कॉलोनी/गाँव सूची में नहीं है (Missing Locality — टीम समीक्षा में भेजें)'
                  : 'My locality is missing from the master list (Route to Team Review)'}
              </span>
            </label>
            {missingLocalityFlag && (
              <input
                type="text"
                value={missingLocalityText}
                onChange={(e) => setMissingLocalityText(e.target.value)}
                placeholder={lang === 'hi' ? 'नया कॉलोनी/गाँव का नाम लिखें' : 'Specify new colony/village name'}
                className="block w-full sm:max-w-md px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            )}
          </div>

          {/* 3. Area, Pricing & Category Specs */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? '3. क्षेत्रफल, कीमत व प्रॉपर्टी विवरण' : '3. Area, Pricing & Category Details'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {category === 'house'
                    ? lang === 'hi'
                      ? 'मकान का कुल क्षेत्रफल (एक ही मान) *'
                      : 'House Single Total Area *'
                    : lang === 'hi'
                    ? 'क्षेत्रफल संख्या *'
                    : 'Area Value *'}
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={areaValue}
                  onChange={(e) => setAreaValue(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'सत्यापित इकाई *' : 'Verified Unit *'}
                </label>
                <select
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {(Object.keys(AREA_UNIT_LABELS) as AreaUnit[]).map((u) => (
                    <option key={u} value={u}>
                      {lang === 'hi' ? `${AREA_UNIT_LABELS[u].hi} (${AREA_UNIT_LABELS[u].short})` : AREA_UNIT_LABELS[u].en}
                    </option>
                  ))}
                </select>
              </div>

              {activeModule === 'sale' ? (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'कुल बिक्री माँग राशि (₹ Total Asking Price) *' : 'Total Asking Sale Price (₹) *'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={salePriceInr}
                    onChange={(e) => setSalePriceInr(e.target.value)}
                    placeholder="e.g. 5500000"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'किराया राशि (₹) *' : 'Rent Amount (₹) *'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rentAmountInr}
                      onChange={(e) => setRentAmountInr(e.target.value)}
                      placeholder="e.g. 15000"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'किराया अवधि *' : 'Rent Period *'}
                    </label>
                    <select
                      value={rentPeriod}
                      onChange={(e) => setRentPeriod(e.target.value as RentPeriod)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="monthly">{lang === 'hi' ? 'मासिक' : 'Monthly'}</option>
                      <option value="quarterly">{lang === 'hi' ? 'त्रैमासिक' : 'Quarterly'}</option>
                      <option value="yearly">{lang === 'hi' ? 'वार्षिक' : 'Yearly'}</option>
                    </select>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'सड़क / पहुँच' : 'Road / Access'}
                </label>
                <input
                  type="text"
                  value={roadAccess}
                  onChange={(e) => setRoadAccess(e.target.value)}
                  placeholder="30 ft Paved Road"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'बिजली सुविधा' : 'Electricity Status'}
                </label>
                <input
                  type="text"
                  value={electricityStatus}
                  onChange={(e) => setElectricityStatus(e.target.value)}
                  placeholder="CSPDCL Active Connection"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {(category === 'house' || category === 'shop_office') && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'कमरे / केबिन' : 'Rooms / Cabins'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={rooms}
                      onChange={(e) => setRooms(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {lang === 'hi' ? 'बाथरूम' : 'Bathrooms'}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={bathrooms}
                      onChange={(e) => setBathrooms(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                </>
              )}

              {category === 'agriculture' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'सिंचाई स्रोत (नहर / बोरवेल / वर्षा)' : 'Irrigation Source'}
                  </label>
                  <input
                    type="text"
                    value={irrigationSource}
                    onChange={(e) => setIrrigationSource(e.target.value)}
                    placeholder="Canal + Submersible Borewell"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              {category === 'industrial' && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'प्रस्तावित / अनुमत औद्योगिक उपयोग' : 'Permitted / Proposed Industrial Use'}
                  </label>
                  <input
                    type="text"
                    value={permittedIndustrialUse}
                    onChange={(e) => setPermittedIndustrialUse(e.target.value)}
                    placeholder="Warehousing / Light Manufacturing"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                  <p className="text-[11px] text-amber-800 mt-1">
                    {lang === 'hi'
                      ? 'नियम: प्रस्तावित उपयोग अनुमति का कानूनी प्रमाण नहीं है।'
                      : 'Rule: Proposed use is not legal proof of industrial permission.'}
                  </p>
                </div>
              )}
            </div>

            {/* Rental-Specific Terms (Prompt 10 — No invented defaults) */}
            {activeModule === 'rent' && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'उपलब्ध यूनिट विवरण' : 'Available Unit Description'}
                  </label>
                  <input
                    type="text"
                    value={availableUnitDesc}
                    onChange={(e) => setAvailableUnitDesc(e.target.value)}
                    placeholder="First Floor Portion / Ground Shop"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'उपलब्धता तिथि' : 'Availability Date'}
                  </label>
                  <input
                    type="date"
                    value={availabilityDate}
                    onChange={(e) => setAvailabilityDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'फर्निशिंग' : 'Furnishing'}
                  </label>
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="unfurnished">{lang === 'hi' ? 'अनफर्निश्ड' : 'Unfurnished'}</option>
                    <option value="semi_furnished">{lang === 'hi' ? 'सेमी-फर्निश्ड' : 'Semi-Furnished'}</option>
                    <option value="fully_furnished">{lang === 'hi' ? 'फुली फर्निश्ड' : 'Fully Furnished'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'सिक्योरिटी डिपॉजिट (₹ — स्वतः तय नहीं)' : 'Security Deposit (₹ — Optional)'}
                  </label>
                  <input
                    type="number"
                    value={depositAmountInr}
                    onChange={(e) => setDepositAmountInr(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'मेंटेनेंस स्थिति' : 'Maintenance Inclusion'}
                  </label>
                  <select
                    value={maintenanceIncluded}
                    onChange={(e) => setMaintenanceIncluded(e.target.value as 'included' | 'separate' | 'not_applicable')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="separate">{lang === 'hi' ? 'अलग से देय' : 'Separate'}</option>
                    <option value="included">{lang === 'hi' ? 'किराये में शामिल' : 'Included'}</option>
                    <option value="not_applicable">{lang === 'hi' ? 'लागू नहीं' : 'Not Applicable'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {lang === 'hi' ? 'एग्रीमेंट शर्तें (लॉक-इन / रिफंड नोट)' : 'Agreement & Deposit Refund Terms'}
                  </label>
                  <input
                    type="text"
                    value={agreementTermsNote}
                    onChange={(e) => setAgreementTermsNote(e.target.value)}
                    placeholder="11-month agreement, refundable deposit"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'विवरण (हिंदी)' : 'Description (Hindi)'}
                </label>
                <textarea
                  rows={3}
                  value={descriptionHi}
                  onChange={(e) => setDescriptionHi(e.target.value)}
                  placeholder="प्रॉपर्टी की मुख्य विशेषताएँ (निजी फोन नंबर या सटीक मकान नंबर यहाँ न लिखें)..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'विवरण (English)' : 'Description (English)'}
                </label>
                <textarea
                  rows={3}
                  value={descriptionEn}
                  onChange={(e) => setDescriptionEn(e.target.value)}
                  placeholder="Key public features (do not write personal phone numbers or exact plot number here)..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* 4. STRICTLY PRIVATE Owner, Contacts & Exact Identifiers (Prompt 04 & 05) */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Lock className="w-4 h-4 text-[#8B5A2B]" />
              <h3>
                {lang === 'hi'
                  ? '4. निजी स्वामित्व, संपर्क व सटीक पहचान (सार्वजनिक नहीं दिखेगा)'
                  : '4. Private Owner, Contacts & Exact Revenue Identifiers (Hidden from Public)'}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'वास्तविक मालिक का नाम *' : 'Actual Owner Name *'}
                </label>
                <input
                  type="text"
                  value={actualOwnerName}
                  onChange={(e) => setActualOwnerName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'सबमिटर का मालिक से संबंध *' : 'Submitter Relationship *'}
                </label>
                <select
                  value={submitterRelationship}
                  onChange={(e) =>
                    setSubmitterRelationship(
                      e.target.value as 'self_owner' | 'family_member' | 'authorized_representative' | 'broker_partner'
                    )
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="self_owner">{lang === 'hi' ? 'स्वयं मालिक' : 'Self Owner'}</option>
                  <option value="family_member">{lang === 'hi' ? 'परिवार के सदस्य' : 'Family Member'}</option>
                  <option value="authorized_representative">{lang === 'hi' ? 'अधिकृत प्रतिनिधि' : 'Authorized Representative'}</option>
                  <option value="broker_partner">{lang === 'hi' ? 'चैनल पार्टनर / मध्यस्थ' : 'Channel Partner / Intermediary'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'प्राथमिक संपर्क (+91) *' : 'Primary Private Mobile (+91) *'}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={primaryMobile}
                  onChange={(e) => setPrimaryMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'वैकल्पिक संपर्क (टीम सत्यापन लागू)' : 'Alternate Contact (Team Verification Required)'}
                </label>
                <input
                  type="tel"
                  maxLength={10}
                  value={alternateMobile}
                  onChange={(e) => setAlternateMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Optional 10-digit mobile"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'सटीक प्लॉट / मकान / दुकान नंबर (निजी) *' : 'Exact Plot / House / Unit No. (Private) *'}
                </label>
                <input
                  type="text"
                  value={exactPlotOrUnitNo}
                  onChange={(e) => setExactPlotOrUnitNo(e.target.value)}
                  placeholder="e.g. Plot 19-A / House B-42"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {lang === 'hi' ? 'खसरा / पटवारी हल्का / राजस्व ID (निजी)' : 'Khasra / Revenue Identifier (Private)'}
                </label>
                <input
                  type="text"
                  value={khasraOrRevenueId}
                  onChange={(e) => setKhasraOrRevenueId(e.target.value)}
                  placeholder="e.g. Khasra 412/7, PH 22"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* 5. Separated Media & Private Document Buckets (Prompt 06) */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi'
                ? '5. मीडिया और निजी दस्तावेज़ (सार्वजनिक व निजी स्टोरेज अलग)'
                : '5. Media & Private Verification Documents (Strictly Segregated)'}
            </h3>
            <p className="text-xs text-slate-600">
              {lang === 'hi'
                ? 'लोकेशन मेटाडेटा हटाया जाता है। केवल स्वीकृत फोटो और प्रॉपर्टी वीडियो सार्वजनिक होते हैं; स्वामित्व कागज़ व आस-पास का वीडियो निजी रहता है।'
                : 'Location EXIF metadata is stripped. Only approved photos and property-only video become public; ownership papers and surroundings video stay private.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="p-3.5 rounded-lg border border-slate-200 flex items-start gap-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={hasPublicPhotos}
                  onChange={(e) => setHasPublicPhotos(e.target.checked)}
                  className="mt-0.5 accent-[#8B5A2B]"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <ImageIcon className="w-3.5 h-3.5 text-[#8B5A2B]" />
                    <span>{lang === 'hi' ? 'प्रॉपर्टी फोटो (स्वीकृति पर सार्वजनिक) *' : 'Property Photos (Public upon approval) *'}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'hi' ? 'पते, नंबर या कागज़ दिखने वाले फोटो रिव्यू में हटाए जाएँगे।' : 'Photos with visible numbers/addresses are moderated before release.'}
                  </p>
                </div>
              </label>

              <label className="p-3.5 rounded-lg border border-slate-200 flex items-start gap-3 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={hasPropertyVideo}
                  onChange={(e) => setHasPropertyVideo(e.target.checked)}
                  className="mt-0.5 accent-[#8B5A2B]"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <Film className="w-3.5 h-3.5 text-[#8B5A2B]" />
                    <span>{lang === 'hi' ? 'केवल प्रॉपर्टी व इंटीरियर वीडियो (सार्वजनिक)' : 'Property-Only Video incl. Interiors (Public)'}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'hi' ? 'केवल प्रॉपर्टी के भीतर/ढाँचे का वीडियो।' : 'Property interior/structure walkthrough only.'}
                  </p>
                </div>
              </label>

              <label className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start gap-3 cursor-pointer hover:bg-slate-100/70">
                <input
                  type="checkbox"
                  checked={hasSurroundingsVideo}
                  onChange={(e) => setHasSurroundingsVideo(e.target.checked)}
                  className="mt-0.5 accent-[#8B5A2B]"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                    <span>{lang === 'hi' ? 'प्रॉपर्टी व आस-पास का वीडियो (पूर्णतः निजी)' : 'Property & Surroundings Video (Strictly Private)'}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'hi' ? 'केवल टीम सत्यापन हेतु — कभी सार्वजनिक नहीं होगा।' : 'Team verification only — never shown publicly.'}
                  </p>
                </div>
              </label>

              <label className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start gap-3 cursor-pointer hover:bg-slate-100/70">
                <input
                  type="checkbox"
                  checked={hasOwnershipDocs}
                  onChange={(e) => setHasOwnershipDocs(e.target.checked)}
                  className="mt-0.5 accent-[#8B5A2B]"
                />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <FileText className="w-3.5 h-3.5 text-amber-700" />
                    <span>{lang === 'hi' ? 'स्वामित्व दस्तावेज़ / B1-खसरा / रजिस्ट्री (निजी) *' : 'Ownership Papers / B1-Khasra / Registry (Private) *'}</span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'hi' ? 'निजी स्टोरेज में सुरक्षित, सार्वजनिक लिंक कभी नहीं बनता।' : 'Private access control only; zero public download tokens.'}
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Action Buttons: Save Draft vs Submit for Review */}
          <div className="pt-6 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => handleSubmitForm(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'hi' ? 'अधूरा ड्राफ्ट सेव करें' : 'Save Draft'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmitForm(false)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>
                {editingListingId
                  ? lang === 'hi'
                    ? 'संशोधन समीक्षा हेतु भेजें'
                    : 'Submit Edit for Review'
                  : lang === 'hi'
                  ? 'टीम समीक्षा हेतु जमा करें'
                  : 'Submit for Team Review'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
