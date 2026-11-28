/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AuthAccountModal } from './components/AuthAccountModal';
import { CompanyReviewDesk, DeskQueue } from './components/CompanyReviewDesk';
import { ActiveTab, Header } from './components/Header';
import { MarketplaceView } from './components/MarketplaceView';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { SellerPortalView } from './components/SellerPortalView';
import { ToolsAndRulesView } from './components/ToolsAndRulesView';
import {
  COMPANY_CONTACT,
  INITIAL_DUPLICATES,
  INITIAL_FEE_LEDGER,
  INITIAL_LEADS,
  INITIAL_LISTINGS,
  INITIAL_NOTIFICATIONS,
  UNLIST_REASONS,
  getDistrictById,
} from './data/chhattisgarhData';
import {
  AppNotification,
  BuyerInterestRecord,
  DuplicateCase,
  FeeLedgerRecord,
  Language,
  ListingModule,
  ListingRevision,
  PropertyListing,
  UiRole,
  UpiPaymentConfig,
  UpiPaymentSubmission,
  UserProfile,
  VerificationLevel,
} from './types/morghar';

const STORAGE_KEY = 'morgharcg_state_v1';

const DEFAULT_UPI_CONFIG: UpiPaymentConfig = {
  upiId: '',
  payeeName: 'MorGharCG',
};

interface PersistedState {
  lang: Language;
  currentUser: UserProfile | null;
  listings: PropertyListing[];
  leads: BuyerInterestRecord[];
  duplicates: DuplicateCase[];
  feeLedger: FeeLedgerRecord[];
  notifications: AppNotification[];
  upiConfig: UpiPaymentConfig;
  upiSubmissions: UpiPaymentSubmission[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.listings) && parsed.listings.length > 0) {
        return {
          lang: parsed.lang === 'en' ? 'en' : 'hi',
          currentUser: parsed.currentUser || null,
          listings: parsed.listings,
          leads: Array.isArray(parsed.leads) ? parsed.leads : INITIAL_LEADS,
          duplicates: Array.isArray(parsed.duplicates) ? parsed.duplicates : INITIAL_DUPLICATES,
          feeLedger: Array.isArray(parsed.feeLedger) ? parsed.feeLedger : INITIAL_FEE_LEDGER,
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
          upiConfig: parsed.upiConfig || DEFAULT_UPI_CONFIG,
          upiSubmissions: Array.isArray(parsed.upiSubmissions) ? parsed.upiSubmissions : [],
        };
      }
    }
  } catch {
    // Fallback cleanly to initial state
  }
  return {
    lang: 'hi',
    currentUser: null,
    listings: INITIAL_LISTINGS,
    leads: INITIAL_LEADS,
    duplicates: INITIAL_DUPLICATES,
    feeLedger: INITIAL_FEE_LEDGER,
    notifications: INITIAL_NOTIFICATIONS,
    upiConfig: DEFAULT_UPI_CONFIG,
    upiSubmissions: [],
  };
}

export default function App() {
  const initial = loadInitialState();

  const [activeTab, setActiveTab] = useState<ActiveTab>('buy');
  const [reviewInitialQueue, setReviewInitialQueue] = useState<DeskQueue>('new');
  const [lang, setLang] = useState<Language>(initial.lang);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(initial.currentUser);
  const [listings, setListings] = useState<PropertyListing[]>(initial.listings);
  const [leads, setLeads] = useState<BuyerInterestRecord[]>(initial.leads);
  const [duplicates, setDuplicates] = useState<DuplicateCase[]>(initial.duplicates);
  const [feeLedger, setFeeLedger] = useState<FeeLedgerRecord[]>(initial.feeLedger);
  const [notifications, setNotifications] = useState<AppNotification[]>(initial.notifications);
  const [upiConfig, setUpiConfig] = useState<UpiPaymentConfig>(initial.upiConfig);
  const [upiSubmissions, setUpiSubmissions] = useState<UpiPaymentSubmission[]>(initial.upiSubmissions);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [pendingInterestListingId, setPendingInterestListingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        lang,
        currentUser,
        listings,
        leads,
        duplicates,
        feeLedger,
        notifications,
        upiConfig,
        upiSubmissions,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [lang, currentUser, listings, leads, duplicates, feeLedger, notifications, upiConfig, upiSubmissions]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  const pushNotification = (notif: Omit<AppNotification, 'id' | 'createdAt' | 'read'>) => {
    setNotifications((prev) => [
      {
        ...notif,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);
  };

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setAccountModalOpen(false);
    showToast(
      lang === 'hi'
        ? `स्वागत है, ${user.name}! मोबाइल +91 ${user.mobile} सत्यापित हो गया।`
        : `Welcome, ${user.name}! Verified +91 ${user.mobile}.`
    );

    // Complete deferred Interested click if user signed in during interest action
    if (pendingInterestListingId) {
      const target = listings.find((l) => l.publicId === pendingInterestListingId);
      setPendingInterestListingId(null);
      if (target) {
        recordInterestForUser(target, user);
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setAccountModalOpen(false);
    showToast(lang === 'hi' ? 'आप सुरक्षित रूप से लॉग आउट हो गए।' : 'Signed out safely.');
  };

  const handleSwitchUiRole = (role: UiRole) => {
    if (!currentUser) return;
    // Strictly UI view switch only — never alters isStaff or account access
    setCurrentUser({ ...currentUser, activeUiRole: role });
    if (role === 'seller') {
      setActiveTab('sell');
    } else if (activeTab === 'sell') {
      setActiveTab('buy');
    }
  };

  const handleEnableStaffAccess = (passcode: string): boolean => {
    if (!currentUser) return false;
    if (passcode.toUpperCase() !== COMPANY_CONTACT.staffPasscodeHint) return false;
    setCurrentUser({
      ...currentUser,
      isStaff: true,
      staffId: 'CG-REV-04',
    });
    showToast(lang === 'hi' ? 'स्टाफ समीक्षा डेस्क अनलॉक हो गया।' : 'Staff Review Desk unlocked.');
    return true;
  };

  const handleDisableStaffAccess = () => {
    if (!currentUser) return;
    setCurrentUser({ ...currentUser, isStaff: false, staffId: undefined });
  };

  // Prompt 08: Exact Idempotent Interested / Non-interested Rules
  const recordInterestForUser = (listing: PropertyListing, user: UserProfile) => {
    if (listing.status !== 'approved_active' || !listing.approvedRevision) {
      showToast(lang === 'hi' ? 'यह प्रॉपर्टी अब सक्रिय नहीं है।' : 'This listing is no longer active.');
      return;
    }

    const existing = leads.find(
      (l) => l.listingPublicId === listing.publicId && l.buyerUid === user.uid
    );

    // Repeat click / retry idempotency: never create duplicate lead or alert
    if (existing?.state === 'interested') {
      showToast(
        lang === 'hi'
          ? 'आपकी रुचि पहले ही दर्ज है — MorGharCG टीम जल्द संपर्क करेगी।'
          : 'Interest already recorded — MorGharCG team will follow up shortly.'
      );
      return;
    }

    const nowIso = new Date().toISOString();
    const title = listing.approvedRevision.titleEn;

    if (existing) {
      // Transition Non-interested -> Interested (Allowed)
      setLeads((prev) =>
        prev.map((item) =>
          item.id === existing.id
            ? { ...item, state: 'interested', interestedAt: nowIso }
            : item
        )
      );
    } else {
      const newLead: BuyerInterestRecord = {
        id: `lead-${Date.now()}`,
        listingPublicId: listing.publicId,
        listingTitle: title,
        listingModule: listing.module,
        buyerUid: user.uid,
        buyerName: user.name,
        buyerMobile: user.mobile,
        state: 'interested',
        createdAt: nowIso,
        interestedAt: nowIso,
        followUpStatus: 'not_yet_contacted',
        privateConversationNotes: [],
      };
      setLeads((prev) => [newLead, ...prev]);
    }

    pushNotification({
      recipientRole: 'staff',
      titleEn: `New Buyer Interest: ${listing.publicId}`,
      titleHi: `नई बायर रुचि: ${listing.publicId}`,
      messageEn: `${user.name} (+91 ${user.mobile}) marked Interested in ${title}.`,
      messageHi: `${user.name} (+91 ${user.mobile}) ने ${listing.publicId} में रुचि दर्ज की।`,
      listingPublicId: listing.publicId,
    });

    showToast(
      lang === 'hi'
        ? `रुचि दर्ज हो गई (${listing.publicId})! MorGharCG टीम आपसे संपर्क करेगी।`
        : `Interest recorded (${listing.publicId})! MorGharCG team will call you.`
    );
  };

  const handleMarkInterested = (listing: PropertyListing) => {
    if (!currentUser) {
      setPendingInterestListingId(listing.publicId);
      setAccountModalOpen(true);
      return;
    }
    recordInterestForUser(listing, currentUser);
  };

  const handleMarkNonInterested = (listing: PropertyListing) => {
    if (!currentUser) {
      setAccountModalOpen(true);
      return;
    }

    const existing = leads.find(
      (l) => l.listingPublicId === listing.publicId && l.buyerUid === currentUser.uid
    );

    // Rule: Once Interested, NEVER revert back to Non-interested
    if (existing?.state === 'interested') {
      showToast(
        lang === 'hi'
          ? 'एक बार "रुचि है" दर्ज होने के बाद वापस "रुचि नहीं" में नहीं बदला जा सकता।'
          : 'Once marked Interested, it cannot be reverted to Not Interested.'
      );
      return;
    }

    if (!existing) {
      const nonInt: BuyerInterestRecord = {
        id: `nonint-${Date.now()}`,
        listingPublicId: listing.publicId,
        listingTitle: listing.approvedRevision?.titleEn || listing.publicId,
        listingModule: listing.module,
        buyerUid: currentUser.uid,
        buyerName: currentUser.name,
        buyerMobile: currentUser.mobile,
        state: 'non_interested',
        createdAt: new Date().toISOString(),
        followUpStatus: 'not_yet_contacted',
        privateConversationNotes: [],
      };
      // Does NOT hide listing and does NOT create staff alert
      setLeads((prev) => [nonInt, ...prev]);
    }

    showToast(
      lang === 'hi'
        ? 'रुचि नहीं चिह्नित — प्रॉपर्टी दृश्यमान रहेगी और कोई टीम अलर्ट नहीं बनेगा।'
        : 'Marked Not Interested — listing remains visible with no staff alert.'
    );
  };

  // Seller Submission & Edit Revision Candidate (Prompt 05, 09)
  const handleCreateOrUpdateListing = (payload: {
    editingPublicId?: string;
    module: ListingModule;
    asDraft: boolean;
    revision: Omit<ListingRevision, 'revisionId' | 'versionNumber' | 'updatedAt'>;
    privateData: PropertyListing['privateData'];
  }) => {
    if (!currentUser) return;
    const nowIso = new Date().toISOString();

    if (payload.editingPublicId) {
      setListings((prev) =>
        prev.map((item) => {
          if (item.publicId !== payload.editingPublicId) return item;
          const nextVer =
            Math.max(item.approvedRevision?.versionNumber || 0, item.pendingRevision?.versionNumber || 0) + 1;
          const candidate: ListingRevision = {
            ...payload.revision,
            revisionId: `rev-${item.publicId}-v${nextVer}`,
            versionNumber: nextVer,
            updatedAt: nowIso,
          };

          // If currently approved_active: keep approvedRevision LIVE and attach pendingRevision!
          if (item.status === 'approved_active' && item.approvedRevision) {
            return {
              ...item,
              pendingRevision: candidate,
              privateData: { ...item.privateData, ...payload.privateData },
              auditLog: [
                ...item.auditLog,
                {
                  id: `aud-${Date.now()}`,
                  timestamp: nowIso,
                  actor: currentUser.name,
                  action: `Submitted Edit Candidate v${nextVer} (v${item.approvedRevision.versionNumber} stays live)`,
                },
              ],
            };
          }

          return {
            ...item,
            status: payload.asDraft ? 'draft' : 'pending_review',
            pendingRevision: candidate,
            privateData: { ...item.privateData, ...payload.privateData },
            auditLog: [
              ...item.auditLog,
              {
                id: `aud-${Date.now()}`,
                timestamp: nowIso,
                actor: currentUser.name,
                action: payload.asDraft ? `Updated Draft v${nextVer}` : `Submitted Revision v${nextVer} for Review`,
              },
            ],
          };
        })
      );

      if (!payload.asDraft) {
        pushNotification({
          recipientRole: 'staff',
          titleEn: `Edited Revision Candidate: ${payload.editingPublicId}`,
          titleHi: `संशोधित संस्करण समीक्षा: ${payload.editingPublicId}`,
          messageEn: `${currentUser.name} submitted an edited revision for team review.`,
          messageHi: `${currentUser.name} ने ${payload.editingPublicId} का संशोधित संस्करण समीक्षा हेतु भेजा है।`,
          listingPublicId: payload.editingPublicId,
        });
      }
      return;
    }

    // Create brand-new permanent Public ID strictly scoped by module (MGCG-S-XXXX or MGCG-R-XXXX)
    const prefix = payload.module === 'sale' ? 'MGCG-S-' : 'MGCG-R-';
    const nextNum =
      listings
        .filter((l) => l.publicId.startsWith(prefix))
        .reduce((max, l) => {
          const n = Number(l.publicId.replace(prefix, '')) || 1000;
          return Math.max(max, n);
        }, payload.module === 'sale' ? 1007 : 2003) + 1;

    const newPublicId = `${prefix}${nextNum}`;
    const rev: ListingRevision = {
      ...payload.revision,
      revisionId: `rev-${newPublicId}-v1`,
      versionNumber: 1,
      updatedAt: nowIso,
    };

    const newListing: PropertyListing = {
      publicId: newPublicId,
      module: payload.module,
      submitterUid: currentUser.uid,
      status: payload.asDraft ? 'draft' : 'pending_review',
      createdAt: nowIso,
      approvedRevision: null,
      pendingRevision: rev,
      verification: {
        level: 'none',
        publicScopeEn: payload.asDraft ? 'Draft' : 'Pending team review',
        publicScopeHi: payload.asDraft ? 'ड्राफ्ट' : 'टीम समीक्षा लंबित',
        submitterCallCompleted: false,
      },
      privateData: payload.privateData,
      auditLog: [
        {
          id: `aud-${Date.now()}`,
          timestamp: nowIso,
          actor: currentUser.name,
          action: payload.asDraft ? 'Saved Incomplete Draft' : 'Submitted Listing Privately for Review',
        },
      ],
    };

    // Automatic Structural Duplicate Check (Prompt 07: locality + plot/khasra, never phone alone)
    if (!payload.asDraft) {
      const overlapping = listings.find(
        (existing) =>
          existing.module === payload.module &&
          existing.status !== 'rejected' &&
          (existing.approvedRevision?.districtId === rev.districtId ||
            existing.pendingRevision?.districtId === rev.districtId) &&
          existing.privateData.exactPlotOrUnitNo.trim().toLowerCase() ===
            payload.privateData.exactPlotOrUnitNo.trim().toLowerCase()
      );
      if (overlapping) {
        setDuplicates((prev) => [
          {
            id: `dup-${Date.now()}`,
            listingIdA: overlapping.publicId,
            listingIdB: newPublicId,
            matchType: 'clear_candidate',
            overlapBasis: `Same District + Plot/Unit "${payload.privateData.exactPlotOrUnitNo}"`,
            samePhoneOnly: false,
            status: 'open',
          },
          ...prev,
        ]);
      }

      pushNotification({
        recipientRole: 'staff',
        titleEn: `New ${payload.module === 'sale' ? 'Sale' : 'Rent'} Submission: ${newPublicId}`,
        titleHi: `नई ${payload.module === 'sale' ? 'बिक्री' : 'किराया'} लिस्टिंग: ${newPublicId}`,
        messageEn: `${rev.titleEn} submitted privately by ${currentUser.name}.`,
        messageHi: `${rev.titleHi} — ${currentUser.name} द्वारा समीक्षा हेतु जमा।`,
        listingPublicId: newPublicId,
      });
    }

    setListings((prev) => [newListing, ...prev]);
  };

  // Prompt 09: Instant User Unlist (No approval required; notifies team)
  const handleInstantUnlistByUser = (publicId: string, reasonId: string, customText?: string) => {
    if (!currentUser) return;
    const reasonObj = UNLIST_REASONS.find((r) => r.id === reasonId);
    const reasonLabel = reasonObj ? `${reasonObj.en} / ${reasonObj.hi}` : reasonId;
    const nowIso = new Date().toISOString();

    setListings((prev) =>
      prev.map((item) => {
        if (item.publicId !== publicId) return item;
        return {
          ...item,
          status: 'unlisted_by_user',
          unlistReason: reasonLabel,
          unlistCustomText: customText,
          unlistedBy: 'user',
          unlistedAt: nowIso,
          auditLog: [
            ...item.auditLog,
            {
              id: `aud-${Date.now()}`,
              timestamp: nowIso,
              actor: currentUser.name,
              action: 'Immediately Unlisted by User (No Approval Needed)',
              reason: customText ? `${reasonLabel}: ${customText}` : reasonLabel,
            },
          ],
        };
      })
    );

    pushNotification({
      recipientRole: 'staff',
      titleEn: `User Unlist Notice: ${publicId}`,
      titleHi: `यूज़र अनलिस्ट सूचना: ${publicId}`,
      messageEn: `${currentUser.name} immediately unlisted ${publicId}. Reason: ${reasonLabel}${customText ? ` (${customText})` : ''}.`,
      messageHi: `${currentUser.name} ने ${publicId} को तुरंत अनलिस्ट किया। कारण: ${reasonLabel}${customText ? ` (${customText})` : ''}।`,
      listingPublicId: publicId,
    });

    showToast(
      lang === 'hi'
        ? `${publicId} तुरंत अनलिस्ट हो गई और MorGharCG टीम को सूचित कर दिया गया।`
        : `${publicId} unlisted immediately. MorGharCG team notified.`
    );
  };

  const handleRequestRelist = (publicId: string) => {
    if (!currentUser) return;
    const nowIso = new Date().toISOString();
    setListings((prev) =>
      prev.map((item) =>
        item.publicId === publicId
          ? {
              ...item,
              status: 'relist_requested',
              auditLog: [
                ...item.auditLog,
                {
                  id: `aud-${Date.now()}`,
                  timestamp: nowIso,
                  actor: currentUser.name,
                  action: 'Requested Relist (Requires Company Approval)',
                },
              ],
            }
          : item
      )
    );
    pushNotification({
      recipientRole: 'staff',
      titleEn: `Relist Approval Requested: ${publicId}`,
      titleHi: `रिलिस्ट स्वीकृति अनुरोध: ${publicId}`,
      messageEn: `${currentUser.name} requested relisting ${publicId}. Explicit company approval required.`,
      messageHi: `${currentUser.name} ने ${publicId} को रिलिस्ट करने का अनुरोध भेजा है।`,
      listingPublicId: publicId,
    });
    showToast(
      lang === 'hi'
        ? 'रिलिस्ट अनुरोध भेजा गया — कंपनी स्वीकृति के बाद ही लिस्टिंग पुनः लाइव होगी।'
        : 'Relist requested — listing will go live only after company approval.'
    );
  };

  // Staff Review Operations (Prompt 07 & 09)
  const handleApproveListing = (payload: {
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
  }) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    const target = listings.find((l) => l.publicId === payload.publicId);
    if (!target || !target.pendingRevision) return;

    const approvedMedia = target.pendingRevision.media.map((m) => ({
      ...m,
      status: 'approved' as const,
    }));

    setListings((prev) =>
      prev.map((item) => {
        if (item.publicId !== payload.publicId || !item.pendingRevision) return item;
        return {
          ...item,
          status: 'approved_active',
          approvedRevision: { ...item.pendingRevision, media: approvedMedia },
          pendingRevision: null,
          verification: {
            level: payload.verificationLevel,
            verifiedAt: nowIso.slice(0, 10),
            reviewerName: `${currentUser.name} (${currentUser.staffId})`,
            publicScopeEn: payload.scopeEn,
            publicScopeHi: payload.scopeHi,
            submitterCallCompleted: payload.callCompleted,
            privateExpertRef: payload.expertRef,
          },
          privateData: {
            ...item.privateData,
            alternateVerifiedByTeam: payload.alternateVerified,
            internalStaffNotes: [...item.privateData.internalStaffNotes, payload.staffNote],
          },
          auditLog: [
            ...item.auditLog,
            {
              id: `aud-${Date.now()}`,
              timestamp: nowIso,
              actor: `${currentUser.name} (${currentUser.staffId})`,
              action: `Approved Publication (${payload.verificationLevel} verification)`,
            },
          ],
        };
      })
    );

    pushNotification({
      recipientRole: 'seller',
      recipientUid: target.submitterUid,
      titleEn: `Listing Approved & Live: ${payload.publicId}`,
      titleHi: `लिस्टिंग स्वीकृत और लाइव: ${payload.publicId}`,
      messageEn: `Your property ${payload.publicId} is now publicly visible on MorGharCG with ${payload.verificationLevel} verification.`,
      messageHi: `आपकी प्रॉपर्टी ${payload.publicId} सत्यापन के बाद MorGharCG पर लाइव हो गई है।`,
      listingPublicId: payload.publicId,
    });
    showToast(`${payload.publicId} approved and published live.`);
  };

  const handleRejectListing = (publicId: string, reason: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    const target = listings.find((l) => l.publicId === publicId);
    setListings((prev) =>
      prev.map((item) =>
        item.publicId === publicId
          ? {
              ...item,
              status: 'rejected',
              auditLog: [
                ...item.auditLog,
                { id: `aud-${Date.now()}`, timestamp: nowIso, actor: currentUser.name, action: 'Rejected Listing', reason },
              ],
            }
          : item
      )
    );
    if (target) {
      pushNotification({
        recipientRole: 'seller',
        recipientUid: target.submitterUid,
        titleEn: `Review Update: ${publicId}`,
        titleHi: `समीक्षा अपडेट: ${publicId}`,
        messageEn: `Listing was not approved. Reason: ${reason}`,
        messageHi: `लिस्टिंग स्वीकृत नहीं हुई। कारण: ${reason}`,
        listingPublicId: publicId,
      });
    }
  };

  const handleApproveEditedRevision = (publicId: string, note: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    setListings((prev) =>
      prev.map((item) => {
        // Race-condition safety rule (Prompt 09): Edit approval NEVER republishes an unlisted listing!
        if (item.publicId !== publicId || item.status !== 'approved_active' || !item.pendingRevision) {
          return item;
        }
        return {
          ...item,
          approvedRevision: {
            ...item.pendingRevision,
            media: item.pendingRevision.media.map((m) => ({ ...m, status: 'approved' as const })),
          },
          pendingRevision: null,
          auditLog: [
            ...item.auditLog,
            { id: `aud-${Date.now()}`, timestamp: nowIso, actor: currentUser.name, action: note },
          ],
        };
      })
    );
    showToast(`${publicId} updated live snapshot approved.`);
  };

  const handleRejectEditedRevision = (publicId: string, reason: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    setListings((prev) =>
      prev.map((item) =>
        item.publicId === publicId
          ? {
              ...item,
              pendingRevision: null,
              auditLog: [
                ...item.auditLog,
                { id: `aud-${Date.now()}`, timestamp: nowIso, actor: currentUser.name, action: 'Rejected Edit Candidate', reason },
              ],
            }
          : item
      )
    );
    showToast(`Edit candidate rejected; live version of ${publicId} preserved.`);
  };

  const handleResolveDuplicate = (caseId: string, decision: string, reason: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    const targetCase = duplicates.find((d) => d.id === caseId);
    setDuplicates((prev) =>
      prev.map((d) =>
        d.id === caseId
          ? {
              ...d,
              status: 'resolved',
              resolutionDecision: decision,
              resolutionReason: reason,
              resolvedBy: `${currentUser.name} (${currentUser.staffId})`,
              resolvedAt: nowIso,
            }
          : d
      )
    );

    if (targetCase) {
      if (decision === 'retain_a_reject_b') {
        handleRejectListing(targetCase.listingIdB, `Duplicate authority resolved in favor of ${targetCase.listingIdA}: ${reason}`);
      } else if (decision === 'retain_b_unlist_a') {
        handleCompanyUnlist(targetCase.listingIdA, `Duplicate authority verified for ${targetCase.listingIdB}: ${reason}`);
      }
    }
    showToast('Duplicate authority decision recorded.');
  };

  const handleCompanyUnlist = (publicId: string, reason: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    const target = listings.find((l) => l.publicId === publicId);
    setListings((prev) =>
      prev.map((item) =>
        item.publicId === publicId
          ? {
              ...item,
              status: 'unlisted_by_company',
              unlistReason: reason,
              unlistedBy: 'company',
              unlistedAt: nowIso,
              auditLog: [
                ...item.auditLog,
                { id: `aud-${Date.now()}`, timestamp: nowIso, actor: currentUser.name, action: 'Unlisted by Company', reason },
              ],
            }
          : item
      )
    );
    if (target) {
      pushNotification({
        recipientRole: 'seller',
        recipientUid: target.submitterUid,
        titleEn: `Company Unlist Notice: ${publicId}`,
        titleHi: `कंपनी अनलिस्ट सूचना: ${publicId}`,
        messageEn: `MorGharCG unlisted ${publicId}. Reason: ${reason}`,
        messageHi: `MorGharCG टीम ने ${publicId} को अनलिस्ट किया है। कारण: ${reason}`,
        listingPublicId: publicId,
      });
    }
    showToast(`${publicId} unlisted by company; submitter notified with reason.`);
  };

  const handleApproveRelist = (publicId: string) => {
    if (!currentUser?.isStaff) return;
    const nowIso = new Date().toISOString();
    const target = listings.find((l) => l.publicId === publicId);
    setListings((prev) =>
      prev.map((item) =>
        item.publicId === publicId && item.approvedRevision
          ? {
              ...item,
              status: 'approved_active',
              auditLog: [
                ...item.auditLog,
                { id: `aud-${Date.now()}`, timestamp: nowIso, actor: currentUser.name, action: 'Approved Relist Request' },
              ],
            }
          : item
      )
    );
    if (target) {
      pushNotification({
        recipientRole: 'seller',
        recipientUid: target.submitterUid,
        titleEn: `Relist Approved: ${publicId}`,
        titleHi: `रिलिस्ट स्वीकृत: ${publicId}`,
        messageEn: `Your property ${publicId} is live again on MorGharCG.`,
        messageHi: `आपकी प्रॉपर्टी ${publicId} कंपनी स्वीकृति के बाद पुनः लाइव हो गई है।`,
        listingPublicId: publicId,
      });
    }
    showToast(`${publicId} relisted and live.`);
  };

  const handleUpdateLead = (
    leadId: string,
    status: 'not_yet_contacted' | 'contacted',
    newNote?: string
  ) => {
    setLeads((prev) =>
      prev.map((l) =>
        l.id === leadId
          ? {
              ...l,
              followUpStatus: status,
              privateConversationNotes: newNote
                ? [...l.privateConversationNotes, `${new Date().toLocaleDateString('en-IN')}: ${newNote}`]
                : l.privateConversationNotes,
            }
          : l
      )
    );
  };

  const handleAddFeeRecord = (rec: Omit<FeeLedgerRecord, 'id' | 'recordedAt'>) => {
    setFeeLedger((prev) => [
      {
        ...rec,
        id: `fee-${Date.now()}`,
        recordedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    showToast('Deal fee record added to ledger.');
  };

  const handleUpdateFeeCollected = (recordId: string, collectedAmountInr: number) => {
    setFeeLedger((prev) =>
      prev.map((r) =>
        r.id === recordId
          ? {
              ...r,
              collectedAmountInr,
              status: collectedAmountInr >= r.feeAmountInr ? 'collected' : 'partially_collected',
            }
          : r
      )
    );
  };

  const handleResetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setListings(INITIAL_LISTINGS);
    setLeads(INITIAL_LEADS);
    setDuplicates(INITIAL_DUPLICATES);
    setFeeLedger(INITIAL_FEE_LEDGER);
    setNotifications(INITIAL_NOTIFICATIONS);
    showToast(lang === 'hi' ? 'डेमो डेटा रीसेट हो गया।' : 'Demo data reset to initial Chhattisgarh state.');
  };

  const unreadCount = currentUser
    ? notifications.filter((n) => {
        if (n.read) return false;
        if (n.recipientRole === 'staff') return currentUser.isStaff;
        if (n.recipientUid) return n.recipientUid === currentUser.uid;
        return true;
      }).length
    : 0;

  const selectedListing = selectedListingId
    ? listings.find((l) => l.publicId === selectedListingId) || null
    : null;

  const selectedListingInterest = selectedListing
    ? leads.find(
        (l) => l.listingPublicId === selectedListing.publicId && l.buyerUid === currentUser?.uid
      )
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        currentUser={currentUser}
        unreadCount={unreadCount}
        onOpenAccount={() => setAccountModalOpen(true)}
      />

      <main className="flex-1">
        {(activeTab === 'buy' || activeTab === 'rent') && (
          <MarketplaceView
            module={activeTab === 'buy' ? 'sale' : 'rent'}
            onChangeModule={(mod) => setActiveTab(mod === 'sale' ? 'buy' : 'rent')}
            lang={lang}
            onChangeLang={setLang}
            listings={listings}
            interests={leads}
            currentUserUid={currentUser?.uid}
            onOpenListing={(l) => setSelectedListingId(l.publicId)}
            onMarkInterested={handleMarkInterested}
            onMarkNonInterested={handleMarkNonInterested}
            onOpenListProperty={() => setActiveTab('sell')}
          />
        )}

        {activeTab === 'sell' && (
          <SellerPortalView
            lang={lang}
            currentUser={currentUser}
            onRequireLogin={() => setAccountModalOpen(true)}
            listings={listings}
            onCreateOrUpdateListing={handleCreateOrUpdateListing}
            onInstantUnlistByUser={handleInstantUnlistByUser}
            onRequestRelist={handleRequestRelist}
          />
        )}

        {activeTab === 'tools' && (
          <ToolsAndRulesView
            lang={lang}
            upiConfig={upiConfig}
            currentUser={currentUser}
            onSubmitUtr={(submission) => {
              const newSub: UpiPaymentSubmission = {
                ...submission,
                id: `upi-${Date.now()}`,
                submittedAt: new Date().toISOString(),
                status: 'pending_verification',
              };
              setUpiSubmissions((prev) => [newSub, ...prev]);
              pushNotification({
                recipientRole: 'staff',
                titleEn: `UPI UTR Submitted: ${submission.listingPublicId}`,
                titleHi: `UPI UTR भुगतान प्रमाण प्राप्त: ${submission.listingPublicId}`,
                messageEn: `${submission.payerName} submitted UTR ${submission.utrNumber} for ₹${submission.amountInr.toLocaleString('en-IN')}.`,
                messageHi: `${submission.payerName} ने ₹${submission.amountInr.toLocaleString('en-IN')} हेतु UTR ${submission.utrNumber} जमा किया।`,
                listingPublicId: submission.listingPublicId,
              });
              showToast(
                lang === 'hi'
                  ? `UTR ${submission.utrNumber} टीम सत्यापन के लिए भेजा गया।`
                  : `UTR ${submission.utrNumber} sent for staff verification.`
              );
            }}
            onOpenStaffSetup={() => {
              setReviewInitialQueue('fees');
              setActiveTab('review');
            }}
          />
        )}

        {activeTab === 'review' && (
          <CompanyReviewDesk
            lang={lang}
            currentUser={currentUser}
            onOpenAccount={() => setAccountModalOpen(true)}
            onEnableStaffAccess={handleEnableStaffAccess}
            listings={listings}
            duplicates={duplicates}
            leads={leads}
            feeLedger={feeLedger}
            onApproveListing={handleApproveListing}
            onRejectListing={handleRejectListing}
            onApproveEditedRevision={handleApproveEditedRevision}
            onRejectEditedRevision={handleRejectEditedRevision}
            onResolveDuplicate={handleResolveDuplicate}
            onCompanyUnlist={handleCompanyUnlist}
            onApproveRelist={handleApproveRelist}
            onUpdateLead={handleUpdateLead}
            onAddFeeRecord={handleAddFeeRecord}
            onUpdateFeeCollected={handleUpdateFeeCollected}
            upiConfig={upiConfig}
            upiSubmissions={upiSubmissions}
            onSaveUpiConfig={(cfg) => {
              setUpiConfig(cfg);
              showToast(lang === 'hi' ? 'UPI QR सेटिंग सेव हो गई।' : 'UPI QR configuration saved.');
            }}
            onVerifyUpiSubmission={(subId, decision) => {
              const target = upiSubmissions.find((s) => s.id === subId);
              setUpiSubmissions((prev) =>
                prev.map((s) => (s.id === subId ? { ...s, status: decision } : s))
              );
              if (target && decision === 'verified') {
                const matchedListing = listings.find((l) => l.publicId === target.listingPublicId);
                const distName = matchedListing?.approvedRevision
                  ? getDistrictById(matchedListing.approvedRevision.districtId).nameEn
                  : 'Chhattisgarh';
                handleAddFeeRecord({
                  listingPublicId: target.listingPublicId,
                  module: target.module,
                  districtName: distName,
                  agreedAmountInr: target.amountInr,
                  payerLabel: `${target.payerName} (${target.payerRole})`,
                  basisDescription: `Direct UPI Verified (UTR: ${target.utrNumber})`,
                  dueEvent: target.module === 'sale' ? 'Final documentation day' : 'Rent agreement execution',
                  feeAmountInr: target.amountInr,
                  collectedAmountInr: target.amountInr,
                  status: 'collected',
                });
              } else if (decision === 'rejected') {
                showToast(lang === 'hi' ? 'UTR प्रमाण अस्वीकार किया गया।' : 'UTR proof rejected.');
              }
            }}
            initialQueue={reviewInitialQueue}
          />
        )}
      </main>

      {/* Quiet, Grounded Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="space-y-1">
            <div className="font-semibold text-slate-900">
              {COMPANY_CONTACT.brandName} · {lang === 'hi' ? 'छत्तीसगढ़ रियल एस्टेट पोर्टल' : 'Chhattisgarh Real Estate Portal'}
            </div>
            <div>
              {lang === 'hi' ? COMPANY_CONTACT.officeAddressHi : COMPANY_CONTACT.officeAddressEn} ·{' '}
              <a
                href={COMPANY_CONTACT.phoneHref}
                className="font-mono text-slate-700 hover:text-[#8B5A2B] hover:underline"
              >
                {COMPANY_CONTACT.phoneDisplay}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setActiveTab('buy')} className="hover:text-slate-900 cursor-pointer">
              {lang === 'hi' ? 'बिक्री' : 'Buy'}
            </button>
            <button type="button" onClick={() => setActiveTab('rent')} className="hover:text-slate-900 cursor-pointer">
              {lang === 'hi' ? 'किराया' : 'Rent'}
            </button>
            <button type="button" onClick={() => setActiveTab('tools')} className="hover:text-slate-900 cursor-pointer">
              {lang === 'hi' ? 'क्षेत्रफल व शुल्क टूल्स' : 'Tools & Fees'}
            </button>
            <button type="button" onClick={() => setActiveTab('review')} className="hover:text-slate-900 cursor-pointer">
              {lang === 'hi' ? 'कंपनी डेस्क' : 'Review Desk'}
            </button>
            <button
              type="button"
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="font-medium text-[#8B5A2B] hover:underline cursor-pointer"
            >
              {lang === 'hi' ? 'English' : 'हिंदी'}
            </button>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <AuthAccountModal
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        lang={lang}
        onChangeLang={setLang}
        currentUser={currentUser}
        onLoginSuccess={handleLoginSuccess}
        onLogout={handleLogout}
        onSwitchUiRole={handleSwitchUiRole}
        onEnableStaffAccess={handleEnableStaffAccess}
        onDisableStaffAccess={handleDisableStaffAccess}
        notifications={notifications}
        onMarkNotificationsRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        userInterests={leads}
        onResetDemoData={handleResetDemoData}
      />

      <PropertyDetailModal
        listing={selectedListing}
        onClose={() => setSelectedListingId(null)}
        lang={lang}
        interestRecord={selectedListingInterest}
        onMarkInterested={handleMarkInterested}
        onMarkNonInterested={handleMarkNonInterested}
      />

      {/* Non-intrusive Action Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-700"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
