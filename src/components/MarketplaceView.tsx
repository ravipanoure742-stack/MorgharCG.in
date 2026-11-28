import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Phone, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import {
  AREA_UNIT_LABELS,
  CHHATTISGARH_DISTRICTS,
  COMPANY_CONTACT,
  convertArea,
  formatInr,
  formatInrCompact,
  getDistrictById,
} from '../data/chhattisgarhData';
import {
  AreaUnit,
  BuyerInterestRecord,
  FurnishingStatus,
  Language,
  ListingModule,
  PropertyCategory,
  PropertyListing,
  RentPeriod,
} from '../types/morghar';
import { PropertyVisual } from './PropertyVisual';

interface MarketplaceViewProps {
  module: ListingModule;
  onChangeModule: (mod: ListingModule) => void;
  lang: Language;
  onChangeLang: (lang: Language) => void;
  listings: PropertyListing[];
  interests: BuyerInterestRecord[];
  currentUserUid?: string;
  onOpenListing: (listing: PropertyListing) => void;
  onMarkInterested: (listing: PropertyListing) => void;
  onMarkNonInterested: (listing: PropertyListing) => void;
  onOpenListProperty: () => void;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  module,
  onChangeModule,
  lang,
  onChangeLang,
  listings,
  interests,
  currentUserUid,
  onOpenListing,
  onMarkInterested,
  onMarkNonInterested,
  onOpenListProperty,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [districtId, setDistrictId] = useState<string>('all');
  const [category, setCategory] = useState<PropertyCategory | 'all'>('all');
  const [maxBudget, setMaxBudget] = useState<string>('');
  const [minArea, setMinArea] = useState<string>('');
  const [areaFilterUnit, setAreaFilterUnit] = useState<AreaUnit>('sq_ft');
  const [verificationFilter, setVerificationFilter] = useState<'all' | 'basic' | 'detailed'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'area_desc'>('newest');

  // Rental-only filters (strictly scoped to Rent module)
  const [rentPeriodFilter, setRentPeriodFilter] = useState<RentPeriod | 'all'>('all');
  const [furnishingFilter, setFurnishingFilter] = useState<FurnishingStatus | 'all'>('all');
  const [minRooms, setMinRooms] = useState<string>('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Only Approved Active listings in the selected module (Sale OR Rent)
  const approvedInModule = useMemo(() => {
    return listings.filter(
      (item) =>
        item.module === module &&
        item.status === 'approved_active' &&
        item.approvedRevision !== null
    );
  }, [listings, module]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const maxBudgetNum = Number(maxBudget);
    const minAreaNum = Number(minArea);
    const minAreaSqYd = minAreaNum > 0 ? convertArea(minAreaNum, areaFilterUnit, 'sq_yd') : 0;
    const minRoomsNum = Number(minRooms);

    const results = approvedInModule.filter((item) => {
      const rev = item.approvedRevision!;
      const dist = getDistrictById(rev.districtId);

      if (districtId !== 'all' && rev.districtId !== districtId) return false;
      if (category !== 'all' && rev.category !== category) return false;
      if (verificationFilter !== 'all' && item.verification.level !== verificationFilter) return false;

      if (q) {
        const searchable = [
          item.publicId,
          rev.titleEn,
          rev.titleHi,
          rev.colonyOrSector,
          rev.townOrVillage,
          rev.tehsil,
          rev.industrialEstate || '',
          dist.nameEn,
          dist.nameHi,
          ...dist.aliases,
        ]
          .join(' ')
          .toLowerCase();
        if (!searchable.includes(q)) return false;
      }

      // Normalized Area filter works accurately across sq.ft, sq.yd, decimal, acre, hectare
      if (minAreaSqYd > 0 && rev.normalizedSqYd < minAreaSqYd) return false;

      if (module === 'sale') {
        if (maxBudgetNum > 0 && (rev.salePriceInr || 0) > maxBudgetNum) return false;
      } else {
        if (rentPeriodFilter !== 'all' && rev.rentPeriod !== rentPeriodFilter) return false;
        if (furnishingFilter !== 'all' && rev.furnishing !== furnishingFilter) return false;
        if (minRoomsNum > 0 && (rev.rooms || 0) < minRoomsNum) return false;
        if (maxBudgetNum > 0 && (rev.monthlyEquivalentRentInr || rev.rentAmountInr || 0) > maxBudgetNum) {
          return false;
        }
      }

      return true;
    });

    return [...results].sort((a, b) => {
      const revA = a.approvedRevision!;
      const revB = b.approvedRevision!;
      if (sortBy === 'price_asc') {
        const pA = module === 'sale' ? revA.salePriceInr || 0 : revA.monthlyEquivalentRentInr || 0;
        const pB = module === 'sale' ? revB.salePriceInr || 0 : revB.monthlyEquivalentRentInr || 0;
        return pA - pB;
      }
      if (sortBy === 'price_desc') {
        const pA = module === 'sale' ? revA.salePriceInr || 0 : revA.monthlyEquivalentRentInr || 0;
        const pB = module === 'sale' ? revB.salePriceInr || 0 : revB.monthlyEquivalentRentInr || 0;
        return pB - pA;
      }
      if (sortBy === 'area_desc') {
        return revB.normalizedSqYd - revA.normalizedSqYd;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    approvedInModule,
    searchQuery,
    districtId,
    category,
    verificationFilter,
    maxBudget,
    minArea,
    areaFilterUnit,
    module,
    rentPeriodFilter,
    furnishingFilter,
    minRooms,
    sortBy,
  ]);

  const clearFilters = () => {
    setSearchQuery('');
    setDistrictId('all');
    setCategory('all');
    setMaxBudget('');
    setMinArea('');
    setVerificationFilter('all');
    setRentPeriodFilter('all');
    setFurnishingFilter('all');
    setMinRooms('');
  };

  const categoryOptions: { id: PropertyCategory | 'all'; en: string; hi: string }[] = [
    { id: 'all', en: 'All Categories', hi: 'सभी श्रेणियाँ' },
    { id: 'house', en: 'House', hi: 'मकान' },
    { id: 'vacant_plot', en: 'Vacant Plot', hi: 'खाली प्लॉट' },
    { id: 'agriculture', en: 'Agriculture Land', hi: 'कृषि भूमि' },
    { id: 'industrial', en: 'Industrial / Warehouse', hi: 'औद्योगिक / गोदाम' },
    { id: 'shop_office', en: 'Shop / Office', hi: 'दुकान / ऑफिस' },
  ];

  const getInterestForListing = (publicId: string) =>
    interests.find((i) => i.listingPublicId === publicId && i.buyerUid === currentUserUid);

  return (
    <div className="space-y-12 pb-16">
      {/* Editorial Hero Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl space-y-4">
              <div className="flex items-center justify-between sm:justify-start gap-4 text-xs text-slate-500">
                <span>
                  {lang === 'hi'
                    ? 'छत्तीसगढ़ के सभी प्रमुख जिले · रायपुर, बिलासपुर, दुर्ग-भिलाई, कोरबा, धमतरी व अन्य'
                    : 'Across Chhattisgarh · Raipur, Bilaspur, Durg-Bhilai, Korba, Dhamtari & beyond'}
                </span>
                <button
                  type="button"
                  onClick={() => onChangeLang(lang === 'hi' ? 'en' : 'hi')}
                  className="font-medium text-[#8B5A2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {lang === 'hi' ? 'Switch to English' : 'हिंदी में देखें'}
                </button>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
                {module === 'sale'
                  ? lang === 'hi'
                    ? 'छत्तीसगढ़ में सत्यापित प्रॉपर्टी खरीदें — बिना भ्रम, स्पष्ट नियमों के साथ'
                    : 'Verified property listings across Chhattisgarh, built on document clarity.'
                  : lang === 'hi'
                  ? 'छत्तीसगढ़ में सत्यापित किराये की प्रॉपर्टी — पारदर्शी शर्तों के साथ'
                  : 'Verified rental homes, offices, and warehouses across Chhattisgarh.'}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {lang === 'hi'
                  ? 'हर सार्वजनिक लिस्टिंग टीम सत्यापन के बाद प्रकाशित होती है। मालिक के निजी नंबर व सटीक खसरा/प्लॉट विवरण गोपनीय रहते हैं।'
                  : 'Every public listing passes team verification before publication. Owner numbers and exact plot/khasra identifiers remain strictly private.'}
              </p>
            </div>

            {/* Strictly Separated Sale / Rent Segmented Switcher + Official Desk */}
            <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end gap-4 shrink-0">
              <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => onChangeModule('sale')}
                  className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    module === 'sale'
                      ? 'bg-[#8B5A2B] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'hi' ? 'बिक्री (Buy / Sale)' : 'Buy / Sale'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeModule('rent')}
                  className={`px-5 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    module === 'rent'
                      ? 'bg-[#8B5A2B] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'hi' ? 'किराया (Rent)' : 'Rent'}
                </button>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#8B5A2B]" />
                <span>{lang === 'hi' ? 'आधिकारिक सहायता:' : 'Official Desk:'}</span>
                <a
                  href={COMPANY_CONTACT.phoneHref}
                  className="font-mono font-semibold text-slate-900 hover:text-[#8B5A2B] hover:underline"
                >
                  {COMPANY_CONTACT.phoneDisplay}
                </a>
              </div>
            </div>
          </div>

          {/* Search & Normalized Filter Bar */}
          <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Hindi/English Locality & ID Search */}
              <div className="md:col-span-4 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    lang === 'hi'
                      ? 'जिला, कॉलोनी, हिंदी/अंग्रेज़ी नाम या ID खोजें...'
                      : 'Search Raipur, Bhilai, रायपुर, colony, or ID...'
                  }
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B]"
                />
              </div>

              {/* Chhattisgarh District Select */}
              <div className="md:col-span-3">
                <select
                  value={districtId}
                  onChange={(e) => setDistrictId(e.target.value)}
                  aria-label="Filter by Chhattisgarh district"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B]"
                >
                  <option value="all">
                    {lang === 'hi' ? 'सभी छत्तीसगढ़ जिले' : 'All Chhattisgarh Districts'}
                  </option>
                  {CHHATTISGARH_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {lang === 'hi' ? `${d.nameHi} (${d.nameEn})` : `${d.nameEn} (${d.nameHi})`}
                    </option>
                  ))}
                </select>
              </div>

              {/* Property Category */}
              <div className="md:col-span-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PropertyCategory | 'all')}
                  aria-label="Filter by property category"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-[#8B5A2B]"
                >
                  {categoryOptions
                    .filter((opt) => !(module === 'rent' && (opt.id === 'agriculture' || opt.id === 'vacant_plot')))
                    .map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {lang === 'hi' ? opt.hi : opt.en}
                      </option>
                    ))}
                </select>
              </div>

              {/* More Filters Toggle */}
              <div className="md:col-span-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdvanced((v) => !v)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    showAdvanced
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'फ़िल्टर' : 'Filters'}</span>
                </button>
              </div>
            </div>

            {/* Expandable Normalized Area, Budget & Rent-Specific Filters */}
            {showAdvanced && (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Budget */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {module === 'sale'
                      ? lang === 'hi'
                        ? 'अधिकतम कुल कीमत (₹)'
                        : 'Max Total Sale Budget (₹)'
                      : lang === 'hi'
                      ? 'अधिकतम मासिक समतुल्य किराया (₹)'
                      : 'Max Monthly-Eq. Rent (₹)'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder={module === 'sale' ? 'e.g. 8000000' : 'e.g. 50000'}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                  />
                </div>

                {/* Normalized Area Filter (mixed units) */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {lang === 'hi' ? 'न्यूनतम क्षेत्रफल (कोई भी इकाई)' : 'Min Normalized Area'}
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={minArea}
                      onChange={(e) => setMinArea(e.target.value)}
                      placeholder="1500"
                      className="w-24 flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                    />
                    <select
                      value={areaFilterUnit}
                      onChange={(e) => setAreaFilterUnit(e.target.value as AreaUnit)}
                      className="px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {(Object.keys(AREA_UNIT_LABELS) as AreaUnit[]).map((u) => (
                        <option key={u} value={u}>
                          {lang === 'hi' ? AREA_UNIT_LABELS[u].hi : AREA_UNIT_LABELS[u].short}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Verification Level Filter */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {lang === 'hi' ? 'जाँच स्तर' : 'Verification Level'}
                  </label>
                  <select
                    value={verificationFilter}
                    onChange={(e) => setVerificationFilter(e.target.value as 'all' | 'basic' | 'detailed')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="all">{lang === 'hi' ? 'सभी स्वीकृत' : 'All Approved'}</option>
                    <option value="detailed">{lang === 'hi' ? 'विशेषज्ञ विस्तृत जाँच' : 'Detailed Expert Check'}</option>
                    <option value="basic">{lang === 'hi' ? 'बुनियादी दस्तावेज़ जाँच' : 'Basic Document Check'}</option>
                  </select>
                </div>

                {/* Sort */}
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {lang === 'hi' ? 'क्रमबद्ध करें' : 'Sort By'}
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as 'newest' | 'price_asc' | 'price_desc' | 'area_desc')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="newest">{lang === 'hi' ? 'नवीनतम पहले' : 'Newest First'}</option>
                    <option value="price_asc">{lang === 'hi' ? 'कीमत: कम से अधिक' : 'Price: Low to High'}</option>
                    <option value="price_desc">{lang === 'hi' ? 'कीमत: अधिक से कम' : 'Price: High to Low'}</option>
                    <option value="area_desc">{lang === 'hi' ? 'क्षेत्रफल: बड़ा पहले' : 'Area: Largest First'}</option>
                  </select>
                </div>

                {/* Rental-Only Sub-filters */}
                {module === 'rent' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {lang === 'hi' ? 'किराया अवधि' : 'Rent Period'}
                      </label>
                      <select
                        value={rentPeriodFilter}
                        onChange={(e) => setRentPeriodFilter(e.target.value as RentPeriod | 'all')}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="all">{lang === 'hi' ? 'सभी अवधियाँ' : 'All Periods'}</option>
                        <option value="monthly">{lang === 'hi' ? 'मासिक (Monthly)' : 'Monthly'}</option>
                        <option value="quarterly">{lang === 'hi' ? 'त्रैमासिक (Quarterly)' : 'Quarterly'}</option>
                        <option value="yearly">{lang === 'hi' ? 'वार्षिक (Yearly)' : 'Yearly'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {lang === 'hi' ? 'फर्निशिंग' : 'Furnishing'}
                      </label>
                      <select
                        value={furnishingFilter}
                        onChange={(e) => setFurnishingFilter(e.target.value as FurnishingStatus | 'all')}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="all">{lang === 'hi' ? 'सभी' : 'Any'}</option>
                        <option value="unfurnished">{lang === 'hi' ? 'अनफर्निश्ड' : 'Unfurnished'}</option>
                        <option value="semi_furnished">{lang === 'hi' ? 'सेमी-फर्निश्ड' : 'Semi-Furnished'}</option>
                        <option value="fully_furnished">{lang === 'hi' ? 'फुली फर्निश्ड' : 'Fully Furnished'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        {lang === 'hi' ? 'न्यूनतम कमरे' : 'Min Rooms'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={minRooms}
                        onChange={(e) => setMinRooms(e.target.value)}
                        placeholder="e.g. 2"
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    {lang === 'hi' ? 'सभी फ़िल्टर हटाएँ' : 'Reset all filters'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Approved Listings Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {module === 'sale'
                ? lang === 'hi'
                  ? 'स्वीकृत बिक्री प्रॉपर्टी'
                  : 'Approved Sale Listings'
                : lang === 'hi'
                ? 'स्वीकृत किराया प्रॉपर्टी'
                : 'Approved Rental Listings'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {lang === 'hi'
                ? `${filteredListings.length} सक्रिय प्रॉपर्टी उपलब्ध · केवल स्वीकृत और गोपनीयता-सुरक्षित विवरण`
                : `${filteredListings.length} active properties · Approved public snapshots only`}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenListProperty}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8B5A2B] hover:text-[#6F451E] whitespace-nowrap cursor-pointer"
          >
            <span>
              {lang === 'hi' ? 'अपनी छत्तीसगढ़ प्रॉपर्टी लिस्ट करें' : 'List your Chhattisgarh property'}
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>

        {filteredListings.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900">
              {lang === 'hi' ? 'आपके फ़िल्टर से कोई स्वीकृत प्रॉपर्टी नहीं मिली' : 'No approved listings match these filters'}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {lang === 'hi'
                ? 'कृपया जिला, बजट या क्षेत्रफल फ़िल्टर बदलकर पुनः खोजें।'
                : 'Try broadening your Chhattisgarh district, budget, or normalized area criteria.'}
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="px-4 py-2 text-sm font-medium text-white bg-[#8B5A2B] rounded-lg hover:bg-[#6F451E] cursor-pointer"
            >
              {lang === 'hi' ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((listing) => {
              const rev = listing.approvedRevision!;
              const dist = getDistrictById(rev.districtId);
              const interest = getInterestForListing(listing.publicId);
              const isInterested = interest?.state === 'interested';
              const isNonInterested = interest?.state === 'non_interested';

              return (
                <article
                  key={listing.publicId}
                  className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  {/* Visual Clickable Header */}
                  <button
                    type="button"
                    onClick={() => onOpenListing(listing)}
                    className="block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8B5A2B]"
                  >
                    <PropertyVisual
                      category={rev.category}
                      module={listing.module}
                      variant={rev.visualVariant}
                      districtLabel={lang === 'hi' ? dist.nameHi : dist.nameEn}
                      publicId={listing.publicId}
                      className="aspect-[4/3] w-full"
                    />
                  </button>

                  {/* Card Body — Zero Pill Spam, Clean Unboxed Metadata */}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {/* Clean Unboxed Kicker */}
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">
                          {rev.colonyOrSector}, {lang === 'hi' ? dist.nameHi : dist.nameEn}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#8B5A2B] font-medium">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          {listing.verification.level === 'detailed'
                            ? lang === 'hi'
                              ? 'विशेषज्ञ जाँच'
                              : 'Detailed Check'
                            : lang === 'hi'
                            ? 'बुनियादी जाँच'
                            : 'Basic Check'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenListing(listing)}
                        className="block text-left text-base font-semibold text-slate-900 leading-snug hover:text-[#8B5A2B] transition-colors cursor-pointer"
                      >
                        {lang === 'hi' ? rev.titleHi : rev.titleEn}
                      </button>

                      {/* Tabular Price & Area Row */}
                      <div className="pt-2 border-t border-slate-100 flex items-baseline justify-between gap-3">
                        <div>
                          <div className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                            {listing.module === 'sale'
                              ? formatInrCompact(rev.salePriceInr || 0, lang)
                              : formatInr(rev.rentAmountInr || 0)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {listing.module === 'sale'
                              ? lang === 'hi'
                                ? 'कुल माँग राशि'
                                : 'Total asking'
                              : rev.rentPeriod === 'monthly'
                              ? lang === 'hi'
                                ? 'प्रति माह'
                                : 'per month'
                              : `${rev.rentPeriod} (≈ ${formatInr(rev.monthlyEquivalentRentInr || 0)}/mo)`}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-sm font-mono font-medium text-slate-800 tabular-nums">
                            {rev.areaValue} {lang === 'hi' ? AREA_UNIT_LABELS[rev.areaUnit].hi : AREA_UNIT_LABELS[rev.areaUnit].short}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                            {Math.round(rev.normalizedSqFt).toLocaleString('en-IN')} sq.ft
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Interest Controls & Details CTA */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      {isInterested ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8B5A2B]">
                          <CheckCircle2 className="w-4 h-4" />
                          {lang === 'hi' ? 'रुचि दर्ज (Interested)' : 'Interested Sent'}
                        </span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onMarkInterested(listing)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-[#8B5A2B] hover:bg-[#6F451E] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {lang === 'hi' ? 'रुचि है' : 'Interested'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onMarkNonInterested(listing)}
                            className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                              isNonInterested
                                ? 'bg-slate-200 border-slate-400 text-slate-900'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {lang === 'hi' ? 'रुचि नहीं' : 'Not Interested'}
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => onOpenListing(listing)}
                        className="text-xs font-semibold text-slate-700 hover:text-slate-950 underline whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'hi' ? 'विवरण देखें' : 'Details'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Transparent Trust & Fee Strip (Claim-to-Proof Adjacency) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? '01. गोपनीयता-प्रथम प्रकाशन' : '01. Privacy-First Publication'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'hi'
                ? 'सार्वजनिक लिस्टिंग में मालिक का मोबाइल नंबर, सटीक मकान/प्लॉट/खसरा नंबर और दस्तावेज़ कभी नहीं दिखते। केवल व्यापक लोकेशन और स्थायी ID दिखती है।'
                : 'Public pages never expose owner phone numbers, exact plot/khasra identifiers, or title documents—only broad locality and permanent Property ID.'}
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? '02. दो-स्तरीय प्रमाणित जाँच' : '02. Two-Level Document Review'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'hi'
                ? 'प्रकाशन स्वीकृति और सत्यापन स्तर अलग निर्णय हैं — बुनियादी दस्तावेज़ जाँच और विशेषज्ञ द्वारा विस्तृत जाँच, स्पष्ट तिथि और सीमाओं सहित।'
                : 'Publication approval and verification level are separate staff decisions: Basic Document Check or Detailed Expert Check with clear scope and date.'}
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              {lang === 'hi' ? '03. स्पष्ट बिक्री व किराया शुल्क' : '03. Transparent Sale & Rent Fees'}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'hi'
                ? 'बिक्री पर विक्रेता से न्यूनतम 0.5% और खरीदार से 1% (अंतिम तय सौदे पर)। किराये पर मालिक और किरायेदार से अंतिम मासिक किराये का 50%–50% एक बार।'
                : 'Sale: 0.5% minimum Seller fee + 1% Buyer fee on final agreed net sale. Rent: 50% Landlord + 50% Tenant one-time of final monthly rent.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
