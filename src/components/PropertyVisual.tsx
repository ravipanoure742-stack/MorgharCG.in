import React from 'react';
import { ListingModule, PropertyCategory } from '../types/morghar';

interface PropertyVisualProps {
  category: PropertyCategory;
  module: ListingModule;
  variant?: number;
  districtLabel: string;
  publicId: string;
  className?: string;
}

/**
 * Architectural vector elevation illustrations tailored to each Chhattisgarh property category.
 * Zero external image dependencies; crisp vector rendering at any aspect ratio.
 */
export const PropertyVisual: React.FC<PropertyVisualProps> = ({
  category,
  module,
  variant = 1,
  districtLabel,
  publicId,
  className = '',
}) => {
  const palettes = [
    { skyTop: '#F5EFE6', skyBottom: '#FBF8F3', accent: '#8B5A2B', structure: '#2C1E14', warm: '#DFD2C0', earth: '#EAE0D2' },
    { skyTop: '#F4EDE2', skyBottom: '#FAF6F0', accent: '#9A6B2F', structure: '#25180F', warm: '#DDD0BC', earth: '#E7DCCB' },
    { skyTop: '#F2EFE4', skyBottom: '#F9F7F1', accent: '#7D5A2A', structure: '#2C1E14', warm: '#D8CEB8', earth: '#E4DBC7' },
    { skyTop: '#F1ECE5', skyBottom: '#F8F5F0', accent: '#6F451E', structure: '#23170F', warm: '#D9CFC3', earth: '#E6DDD1' },
  ];

  const palette = palettes[(variant + (category === 'agriculture' ? 2 : category === 'industrial' ? 3 : 0)) % palettes.length];
  const gradId = `sky-${publicId.replace(/[^a-zA-Z0-9]/g, '')}-${variant}`;

  return (
    <div
      className={`relative overflow-hidden bg-[#F4EDE2] select-none ${className}`}
      role="img"
      aria-label={`${category} property architectural illustration in ${districtLabel}`}
    >
      <svg
        viewBox="0 0 640 420"
        className="w-full h-full object-cover block"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.skyTop} />
            <stop offset="100%" stopColor={palette.skyBottom} />
          </linearGradient>
        </defs>

        {/* Backdrop */}
        <rect width="640" height="420" fill={`url(#${gradId})`} />

        {/* Architectural drafting grid lines */}
        <g stroke="#94A3B8" strokeOpacity="0.14" strokeWidth="1">
          <line x1="0" y1="105" x2="640" y2="105" />
          <line x1="0" y1="210" x2="640" y2="210" />
          <line x1="0" y1="315" x2="640" y2="315" />
          <line x1="160" y1="0" x2="160" y2="420" />
          <line x1="320" y1="0" x2="320" y2="420" />
          <line x1="480" y1="0" x2="480" y2="420" />
        </g>

        {/* Horizon ground plane */}
        <rect x="0" y="315" width="640" height="105" fill={palette.earth} />
        <line x1="0" y1="315" x2="640" y2="315" stroke={palette.structure} strokeOpacity="0.25" strokeWidth="1.5" />

        {category === 'house' && (
          <g>
            {/* Modern Chhattisgarh Duplex Villa Elevation */}
            <rect x="115" y="135" width="265" height="180" fill="#FFFFFF" stroke={palette.structure} strokeWidth="2" />
            <rect x="380" y="175" width="145" height="140" fill="#F8FAFC" stroke={palette.structure} strokeWidth="2" />
            {/* Cantilever roof slabs */}
            <rect x="102" y="125" width="292" height="12" fill={palette.structure} />
            <rect x="374" y="165" width="162" height="10" fill={palette.accent} />
            {/* Upper balcony recess */}
            <rect x="140" y="155" width="115" height="65" fill="#E2E8F0" stroke={palette.structure} strokeWidth="1.5" />
            <line x1="140" y1="196" x2="255" y2="196" stroke={palette.structure} strokeWidth="2" />
            <line x1="165" y1="196" x2="165" y2="220" stroke={palette.structure} strokeWidth="1.2" />
            <line x1="190" y1="196" x2="190" y2="220" stroke={palette.structure} strokeWidth="1.2" />
            <line x1="215" y1="196" x2="215" y2="220" stroke={palette.structure} strokeWidth="1.2" />
            <line x1="240" y1="196" x2="240" y2="220" stroke={palette.structure} strokeWidth="1.2" />
            {/* Tall vertical window */}
            <rect x="285" y="155" width="68" height="140" fill="#EFE4D2" stroke={palette.structure} strokeWidth="1.5" />
            <line x1="319" y1="155" x2="319" y2="295" stroke={palette.structure} strokeWidth="1.2" />
            <line x1="285" y1="225" x2="353" y2="225" stroke={palette.structure} strokeWidth="1.2" />
            {/* Entrance porch */}
            <rect x="145" y="242" width="52" height="73" fill={palette.accent} />
            <rect x="210" y="245" width="55" height="45" fill="#EFE4D2" stroke={palette.structure} strokeWidth="1.5" />
            {/* Carport & side window */}
            <rect x="405" y="205" width="95" height="58" fill="#E2E8F0" stroke={palette.structure} strokeWidth="1.5" />
            <line x1="452" y1="205" x2="452" y2="263" stroke={palette.structure} strokeWidth="1.2" />
            {/* Trees */}
            <circle cx="72" cy="260" r="28" fill={palette.accent} fillOpacity="0.2" />
            <line x1="72" y1="265" x2="72" y2="315" stroke={palette.structure} strokeWidth="2" />
            <circle cx="566" cy="268" r="24" fill={palette.accent} fillOpacity="0.18" />
            <line x1="566" y1="274" x2="566" y2="315" stroke={palette.structure} strokeWidth="2" />
          </g>
        )}

        {category === 'vacant_plot' && (
          <g>
            {/* Isometric surveyed plot with boundary wall & corner road */}
            <polygon points="100,320 270,220 540,260 380,370" fill="#FFFFFF" stroke={palette.accent} strokeWidth="2.5" />
            {/* Internal measurement grid */}
            <line x1="185" y1="270" x2="460" y2="315" stroke={palette.accent} strokeDasharray="6 6" strokeOpacity="0.55" strokeWidth="1.5" />
            <line x1="240" y1="345" x2="405" y2="240" stroke={palette.accent} strokeDasharray="6 6" strokeOpacity="0.55" strokeWidth="1.5" />
            {/* Corner boundary pillars */}
            <rect x="94" y="294" width="12" height="28" fill={palette.structure} />
            <rect x="264" y="198" width="12" height="24" fill={palette.structure} />
            <rect x="534" y="236" width="12" height="26" fill={palette.structure} />
            <rect x="374" y="344" width="12" height="28" fill={palette.structure} />
            {/* Approach road edge */}
            <polygon points="0,375 380,370 640,300 640,340 390,415 0,415" fill="#CBD5E1" fillOpacity="0.7" />
            {/* Dimension markers */}
            <line x1="100" y1="190" x2="270" y2="190" stroke={palette.structure} strokeOpacity="0.4" strokeWidth="1.2" />
            <circle cx="270" cy="190" r="3" fill={palette.accent} />
            <circle cx="100" cy="190" r="3" fill={palette.accent} />
            {/* Horizon silhouette */}
            <rect x="440" y="150" width="52" height="72" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
            <rect x="502" y="128" width="44" height="94" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1" />
          </g>
        )}

        {category === 'agriculture' && (
          <g>
            {/* Rolling fertile Chhattisgarh paddy contours & canal */}
            <path d="M0 245 Q170 215 320 248 T640 232 L640 315 L0 315 Z" fill="#E3D2B4" />
            <path d="M0 285 Q180 258 370 292 T640 278 L640 345 L0 345 Z" fill="#CBB084" fillOpacity="0.65" />
            {/* Perspective crop rows */}
            <line x1="320" y1="255" x2="40" y2="420" stroke="#8B5A2B" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="320" y1="255" x2="170" y2="420" stroke="#8B5A2B" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="320" y1="255" x2="310" y2="420" stroke="#8B5A2B" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="320" y1="255" x2="460" y2="420" stroke="#8B5A2B" strokeOpacity="0.28" strokeWidth="1.5" />
            <line x1="320" y1="255" x2="600" y2="420" stroke="#8B5A2B" strokeOpacity="0.28" strokeWidth="1.5" />
            {/* Irrigation channel */}
            <polygon points="300,255 335,255 390,420 275,420" fill="#D4C2A5" fillOpacity="0.7" />
            {/* Farmhouse & trees on ridge */}
            <rect x="448" y="198" width="58" height="36" fill="#FFFFFF" stroke={palette.structure} strokeWidth="1.5" />
            <polygon points="440,198 477,174 514,198" fill={palette.accent} />
            <circle cx="148" cy="206" r="24" fill="#8B5A2B" fillOpacity="0.25" />
            <line x1="148" y1="215" x2="148" y2="245" stroke={palette.structure} strokeWidth="2" />
            <circle cx="186" cy="214" r="18" fill="#8B5A2B" fillOpacity="0.2" />
            <line x1="186" y1="220" x2="186" y2="242" stroke={palette.structure} strokeWidth="2" />
          </g>
        )}

        {category === 'industrial' && (
          <g>
            {/* PEB Industrial Warehouse / Shed Elevation */}
            <polygon points="90,195 320,132 550,195 550,315 90,315" fill="#FFFFFF" stroke={palette.structure} strokeWidth="2" />
            <polygon points="80,198 320,126 560,198 552,208 320,140 88,208" fill={palette.structure} />
            {/* Cladding ribs */}
            <g stroke="#CBD5E1" strokeWidth="1.2">
              <line x1="140" y1="182" x2="140" y2="315" />
              <line x1="190" y1="168" x2="190" y2="315" />
              <line x1="240" y1="154" x2="240" y2="315" />
              <line x1="400" y1="154" x2="400" y2="315" />
              <line x1="450" y1="168" x2="450" y2="315" />
              <line x1="500" y1="182" x2="500" y2="315" />
            </g>
            {/* Loading dock shutters */}
            <rect x="148" y="230" width="94" height="85" fill="#E2E8F0" stroke={palette.structure} strokeWidth="1.8" />
            <line x1="148" y1="248" x2="242" y2="248" stroke="#64748B" strokeWidth="1.2" />
            <line x1="148" y1="266" x2="242" y2="266" stroke="#64748B" strokeWidth="1.2" />
            <line x1="148" y1="284" x2="242" y2="284" stroke="#64748B" strokeWidth="1.2" />
            <rect x="275" y="230" width="94" height="85" fill="#E2E8F0" stroke={palette.structure} strokeWidth="1.8" />
            <line x1="275" y1="248" x2="369" y2="248" stroke="#64748B" strokeWidth="1.2" />
            <line x1="275" y1="266" x2="369" y2="266" stroke="#64748B" strokeWidth="1.2" />
            <line x1="275" y1="284" x2="369" y2="284" stroke="#64748B" strokeWidth="1.2" />
            {/* Office bay */}
            <rect x="408" y="238" width="104" height="77" fill="#EFE4D2" stroke={palette.structure} strokeWidth="1.5" />
            <rect x="408" y="228" width="104" height="10" fill={palette.accent} />
          </g>
        )}

        {category === 'shop_office' && (
          <g>
            {/* Commercial Arcade / Glass Showroom */}
            <rect x="108" y="108" width="424" height="207" fill="#FFFFFF" stroke={palette.structure} strokeWidth="2" />
            <rect x="96" y="96" width="448" height="14" fill={palette.structure} />
            {/* Upper floor glazing */}
            <rect x="132" y="132" width="175" height="68" fill="#EFE4D2" stroke={palette.structure} strokeWidth="1.5" />
            <rect x="332" y="132" width="175" height="68" fill="#EFE4D2" stroke={palette.structure} strokeWidth="1.5" />
            {/* Signage fascia */}
            <rect x="108" y="212" width="424" height="14" fill={palette.accent} />
            {/* Ground floor retail storefront */}
            <rect x="132" y="236" width="215" height="79" fill="#E2E8F0" stroke={palette.structure} strokeWidth="1.6" />
            <line x1="204" y1="236" x2="204" y2="315" stroke={palette.structure} strokeWidth="1.4" />
            <line x1="276" y1="236" x2="276" y2="315" stroke={palette.structure} strokeWidth="1.4" />
            <rect x="372" y="236" width="135" height="79" fill="#F1F5F9" stroke={palette.structure} strokeWidth="1.6" />
            <rect x="415" y="246" width="50" height="69" fill={palette.accent} fillOpacity="0.85" />
          </g>
        )}
      </svg>

      {/* Subtle architectural ID caption in bottom-left with measured contrast scrim */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1E140D]/80 via-[#1E140D]/35 to-transparent px-4 py-3 flex items-end justify-between text-white">
        <span className="font-mono text-xs tracking-wide font-medium">{publicId}</span>
        <span className="text-xs text-amber-100/90 font-medium">
          {module === 'sale' ? 'Sale' : 'Rent'} · {districtLabel}
        </span>
      </div>
    </div>
  );
};
