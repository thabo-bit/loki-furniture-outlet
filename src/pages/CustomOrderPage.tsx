import React, { useState } from 'react';
import { motion } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import {
  CheckCircle2,
  Palette,
  Pipette,
  Ruler,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import {
  buildWhatsAppLink,
  generateSafeId,
  resizeImageFileToDataUrl,
} from '../lib/utils';
import type { CustomOrder, DeliveryMethod } from '../types';

const PIECE_TYPES = [
  { label: 'Bespoke Headboard', desc: 'Wall-mounted or floor-standing custom height' },
  { label: 'Upholstered Bed Frame', desc: 'Tailored headboard + reinforced slatted base' },
  { label: 'Curved / Sectional Sofa', desc: 'Custom length, depth, and chaise orientation' },
  { label: 'Accent Lounge Armchair', desc: 'Solid oak or walnut frame with tailored upholstery' },
  { label: 'End-of-Bed Ottoman Bench', desc: 'Storage or plinth style matched to your bed' },
  { label: 'Other Piece Not Listed', desc: 'Describe your piece in the custom input box below' },
];

const STANDARD_SIZES = [
  { label: 'Double', dimensions: '137cm W × 145cm H' },
  { label: 'Queen', dimensions: '152cm W × 145cm H' },
  { label: 'King', dimensions: '183cm W × 150cm H' },
  { label: 'Extra-Length King', dimensions: '198cm W × 160cm H' },
  { label: '2-Seater Lounge', dimensions: '185cm W × 95cm D × 78cm H' },
  { label: '3-Seater Lounge', dimensions: '235cm W × 98cm D × 78cm H' },
];

const UPHOLSTERY_STYLES = [
  'Vertical Channel Fluted',
  'Tailored Wingback',
  'Minimalist Clean Frame',
  'Deep Diamond Tufted',
  'Curved Organic Silhouette',
];

const FABRICS = [
  { name: 'Belgian Olive Velvet', hex: '#6E7F29' },
  { name: 'Warm Sand Linen', hex: '#C7B8A1' },
  { name: 'Alabaster Loop Bouclé', hex: '#EFECE6' },
  { name: 'Dusty Sage Linen', hex: '#9CAF88' },
  { name: 'Blush Clay Velvet', hex: '#D8A79E' },
  { name: 'Burnt Terracotta', hex: '#B84A14' },
  { name: 'Deep Charcoal Weave', hex: '#1E1E1C' },
  { name: 'Cognac Full-Grain Leather', hex: '#9D562C' },
];

const TIMBER_FINISHES = [
  'Natural South African Oak',
  'Smoked Walnut Plinth',
  'Charred Ash',
  'Concealed Upholstered Base',
];

export const CustomOrderPage: React.FC = () => {
  const { storeSettings, navigate, trackAnalyticsEvent, pushToast } = useStore();

  const [pieceType, setPieceType] = useState(PIECE_TYPES[0].label);
  const [customPieceName, setCustomPieceName] = useState('');

  const [sizeMode, setSizeMode] = useState<'standard' | 'custom'>('standard');
  const [standardSize, setStandardSize] = useState(STANDARD_SIZES[1].label);
  const [customW, setCustomW] = useState('180');
  const [customH, setCustomH] = useState('150');
  const [customD, setCustomD] = useState('15');
  const [customSizeNote, setCustomSizeNote] = useState('');

  const [upholsteryStyle, setUpholsteryStyle] = useState(UPHOLSTERY_STYLES[0]);
  const [fabric, setFabric] = useState(FABRICS[0].name);
  const [pickedHex, setPickedHex] = useState('#6E7F29');
  const [useCustomShade, setUseCustomShade] = useState(false);
  const [customColorText, setCustomColorText] = useState('');

  const [timberFinish, setTimberFinish] = useState(TIMBER_FINISHES[0]);
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [extraWebsiteInfo, setExtraWebsiteInfo] = useState('');
  const [referenceImage, setReferenceImage] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<CustomOrder | null>(null);

  const resolvedPiece =
    pieceType === 'Other Piece Not Listed' && customPieceName.trim()
      ? customPieceName.trim().slice(0, 80)
      : pieceType;

  const resolvedDimensions = (() => {
    const baseDim =
      sizeMode === 'standard'
        ? `${standardSize} (${STANDARD_SIZES.find((s) => s.label === standardSize)?.dimensions || ''})`
        : `Custom: ${customW}cm W × ${customH}cm H × ${customD}cm D`;
    if (customSizeNote.trim()) {
      return `${baseDim} · ${customSizeNote.trim()}`.slice(0, 120);
    }
    return baseDim.slice(0, 120);
  })();

  const resolvedColor = (() => {
    if (customColorText.trim()) {
      return `${customColorText.trim()} (${pickedHex})`.slice(0, 80);
    }
    if (useCustomShade) {
      return `Custom Studio Shade (${pickedHex})`.slice(0, 80);
    }
    return fabric.slice(0, 80);
  })();

  const activePreviewHex =
    useCustomShade || customColorText.trim()
      ? pickedHex
      : FABRICS.find((f) => f.name === fabric)?.hex || '#6E7F29';

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 720);
      setReferenceImage(dataUrl);
    } catch {
      pushToast('Could not read reference image. Try a JPG or PNG under 5MB.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2 || !email.includes('@') || phone.trim().length < 7) {
      pushToast('Please complete your name, email, and contact number.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      const id = generateSafeId('cust');
      const customRef = `LKF-C${Math.floor(1000 + Math.random() * 9000)}`;

      const record: CustomOrder = {
        id,
        customRef,
        customerName: customerName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        pieceType: resolvedPiece,
        sizeMode,
        dimensions: resolvedDimensions,
        upholsteryStyle,
        fabricAndColor: resolvedColor,
        timberFinish,
        deliveryMethod,
        notes: extraWebsiteInfo.trim().slice(0, 1400),
        referenceImage: referenceImage || null,
        estimatedPrice: 0,
        status: 'Requested',
        createdAt: now,
        updatedAt: now,
      };

      await setDoc(doc(db, 'customOrders', id), record);
      setSubmittedOrder(record);
      pushToast("Quote requested. You'll be contacted about your quotation.", 'success');
    } catch (error) {
      console.error('Custom order submission error:', error);
      pushToast('Unable to send quote request right now. Please try WhatsApp.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedOrder) {
    const waMsg = `Hello Lokife Furniture Outlets, I have just requested a quote (${submittedOrder.customRef}) for a custom ${submittedOrder.pieceType} in ${submittedOrder.fabricAndColor} (${submittedOrder.dimensions}).`;
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-[#1E1E1C]/12 rounded-2xl p-8 sm:p-10 text-center space-y-6"
        >
          <div className="w-14 h-14 rounded-full bg-[#6E7F29]/12 text-[#6E7F29] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
              Quote Requested · {submittedOrder.customRef}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#1E1E1C]">
              Quote Requested
            </h1>
            <p className="text-base text-[#1E1E1C]/80 max-w-lg mx-auto mt-3 font-medium">
              You&apos;ll be contacted about your quotation.
            </p>
            <p className="text-sm text-[#1E1E1C]/65 max-w-lg mx-auto mt-1.5">
              Our upholstery workshop at {storeSettings.address} has received your custom design
              details and will prepare a tailored quotation for you shortly.
            </p>
          </div>

          <div className="bg-[#EFECE6]/70 rounded-xl p-5 text-left text-sm space-y-2.5 border border-[#1E1E1C]/8">
            <div className="flex justify-between gap-4">
              <span className="text-[#1E1E1C]/65">Piece</span>
              <span className="font-medium text-right">{submittedOrder.pieceType}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#1E1E1C]/65">Size & Measurements</span>
              <span className="font-medium text-right">{submittedOrder.dimensions}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#1E1E1C]/65">Style & Colour</span>
              <span className="font-medium text-right">
                {submittedOrder.upholsteryStyle} · {submittedOrder.fabricAndColor}
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#1E1E1C]/65">Timber / Base</span>
              <span className="font-medium text-right">{submittedOrder.timberFinish}</span>
            </div>
            {submittedOrder.notes && (
              <div className="pt-2 border-t border-[#1E1E1C]/10">
                <span className="text-[#1E1E1C]/65 block mb-1">Additional Details</span>
                <span className="text-xs text-[#1E1E1C]/85">{submittedOrder.notes}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a
              href={buildWhatsAppLink(storeSettings.whatsapp, waMsg)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackAnalyticsEvent('whatsapp_click', {
                  productName: `Quote ${submittedOrder.customRef}`,
                })
              }
              className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21]"
            >
              <img
                src="/assets/aistudio/whatsappicon_013dd74f.png"
                alt="WhatsApp"
                className="w-5 h-5 object-contain"
              />
              <span>Chat About Quote on WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => setSubmittedOrder(null)}
              className="px-6 py-3 border border-[#1E1E1C]/20 text-sm font-medium rounded-lg hover:bg-[#EFECE6] cursor-pointer"
            >
              Request Another Quote
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'shop', category: 'All' })}
              className="px-6 py-3 bg-[#1E1E1C] text-white text-sm font-medium rounded-lg hover:bg-black cursor-pointer"
            >
              Browse Showroom
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-2xl mb-10"
      >
        <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
          Bespoke Furniture Studio
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#1E1E1C] mb-3">
          Create Your Custom Order
        </h1>
        <p className="text-base text-[#1E1E1C]/75 leading-relaxed">
          Select or enter your exact dimensions, shade, and any bespoke details not included on the
          website. Submit your design to request a tailored quotation from our workshop at{' '}
          {storeSettings.address}.
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          {/* Step 1: Piece Type */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#6E7F29]" />
              <h2 className="font-serif text-xl font-medium">1. Choose Your Furniture Piece</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PIECE_TYPES.map((pt) => {
                const active = pieceType === pt.label;
                return (
                  <button
                    key={pt.label}
                    type="button"
                    onClick={() => setPieceType(pt.label)}
                    className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[#6E7F29] bg-[#6E7F29]/8 ring-1 ring-[#6E7F29]'
                        : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/35'
                    }`}
                  >
                    <p className="font-medium text-sm text-[#1E1E1C]">{pt.label}</p>
                    <p className="text-xs text-[#1E1E1C]/65 mt-1">{pt.desc}</p>
                  </button>
                );
              })}
            </div>

            {pieceType === 'Other Piece Not Listed' && (
              <div className="pt-2">
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Specify Furniture Piece Not Listed on Website *
                </label>
                <input
                  type="text"
                  required
                  value={customPieceName}
                  onChange={(e) => setCustomPieceName(e.target.value)}
                  placeholder="e.g. Floating Bedside Pedestals, Custom Daybed, Hallway Bench..."
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/18 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                />
              </div>
            )}
          </motion.section>

          {/* Step 2: Size & Custom Dimensions Input */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Ruler className="w-5 h-5 text-[#6E7F29]" />
                <h2 className="font-serif text-xl font-medium">2. Size & Custom Measurements</h2>
              </div>
              <div className="inline-flex p-1 bg-[#EFECE6] rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setSizeMode('standard')}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    sizeMode === 'standard' ? 'bg-white text-[#1E1E1C] shadow-xs' : 'text-[#1E1E1C]/65'
                  }`}
                >
                  Standard Sizes
                </button>
                <button
                  type="button"
                  onClick={() => setSizeMode('custom')}
                  className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                    sizeMode === 'custom' ? 'bg-white text-[#1E1E1C] shadow-xs' : 'text-[#1E1E1C]/65'
                  }`}
                >
                  Exact cm Inputs
                </button>
              </div>
            </div>

            {sizeMode === 'standard' ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {STANDARD_SIZES.map((sz) => {
                  const active = standardSize === sz.label;
                  return (
                    <button
                      key={sz.label}
                      type="button"
                      onClick={() => setStandardSize(sz.label)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#6E7F29] bg-[#6E7F29]/8 ring-1 ring-[#6E7F29]'
                          : 'border-[#1E1E1C]/15 hover:border-[#1E1E1C]/35'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#1E1E1C]">{sz.label}</p>
                      <p className="text-[11px] text-[#1E1E1C]/60 mt-0.5">{sz.dimensions}</p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1">
                    Width (cm)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={400}
                    value={customW}
                    onChange={(e) => setCustomW(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={300}
                    value={customH}
                    onChange={(e) => setCustomH(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1">
                    Depth (cm)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={250}
                    value={customD}
                    onChange={(e) => setCustomD(e.target.value)}
                    className="w-full px-3 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
              </div>
            )}

            {/* Dedicated Size Input Box for custom measurements not listed */}
            <div>
              <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                Enter Custom Size / Room Measurements (Optional)
              </label>
              <input
                type="text"
                value={customSizeNote}
                onChange={(e) => setCustomSizeNote(e.target.value)}
                placeholder="e.g. 210cm wide headboard with 25cm side wings, or exact wall width..."
                className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/18 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
              />
            </div>
          </motion.section>

          {/* Step 3: Cute & Stylish Colour Studio Box + Custom Inputs */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Palette className="w-5 h-5 text-[#6E7F29]" />
                <h2 className="font-serif text-xl font-medium">3. Colour Box & Upholstery</h2>
              </div>
              <div className="inline-flex items-center gap-2 text-xs text-[#1E1E1C]/70">
                <span
                  className="w-5 h-5 rounded-full border border-[#1E1E1C]/20 shadow-xs"
                  style={{ backgroundColor: activePreviewHex }}
                />
                <span className="font-medium truncate max-w-[170px]">{resolvedColor}</span>
              </div>
            </div>

            {/* Cute & Stylish Colour Swatch Tray */}
            <div className="bg-[#FAF7F2] border border-[#1E1E1C]/10 rounded-2xl p-5 space-y-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#1E1E1C]/65 mb-3">
                  Curated Studio Shades
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {FABRICS.map((f) => {
                    const active = !useCustomShade && !customColorText.trim() && fabric === f.name;
                    return (
                      <motion.button
                        key={f.name}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setFabric(f.name);
                          setPickedHex(f.hex);
                          setUseCustomShade(false);
                          setCustomColorText('');
                        }}
                        className={`group p-3 rounded-xl border text-left transition-all cursor-pointer bg-white ${
                          active
                            ? 'border-[#1E1E1C] ring-2 ring-[#6E7F29]/45 shadow-xs'
                            : 'border-[#1E1E1C]/12 hover:border-[#1E1E1C]/35'
                        }`}
                      >
                        <div
                          className="w-full h-11 rounded-lg border border-black/10 mb-2.5 transition-transform group-hover:scale-[1.02]"
                          style={{ backgroundColor: f.hex }}
                        />
                        <p className="text-xs font-medium text-[#1E1E1C] leading-snug">
                          {f.name}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Cute Interactive Colour Picker Box + Input Box for Colour Not Listed */}
              <div className="pt-4 border-t border-[#1E1E1C]/10 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <label className="sm:col-span-5 flex items-center gap-3 p-3 rounded-xl bg-white border border-[#1E1E1C]/15 hover:border-[#6E7F29] transition-colors cursor-pointer">
                  <div className="relative w-11 h-11 rounded-xl overflow-hidden border border-[#1E1E1C]/15 shrink-0 shadow-xs">
                    <input
                      type="color"
                      aria-label="Pick a custom colour shade"
                      value={pickedHex}
                      onChange={(e) => {
                        setPickedHex(e.target.value);
                        setUseCustomShade(true);
                      }}
                      className="absolute -inset-2 w-16 h-16 cursor-pointer border-0 bg-transparent"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1E1E1C] inline-flex items-center gap-1.5">
                      <Pipette className="w-3.5 h-3.5 text-[#6E7F29]" />
                      <span>Pick Custom Shade</span>
                    </p>
                    <p className="text-[11px] font-mono text-[#1E1E1C]/60 uppercase mt-0.5">
                      {pickedHex}
                    </p>
                  </div>
                </label>

                <div className="sm:col-span-7">
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Enter Colour or Fabric Not Listed on Website
                  </label>
                  <input
                    type="text"
                    value={customColorText}
                    onChange={(e) => setCustomColorText(e.target.value)}
                    placeholder="e.g. Emerald Mohair, Cream Linen, Burnt Mustard..."
                    className="w-full px-3.5 py-2.5 bg-white border border-[#1E1E1C]/15 rounded-xl text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Silhouette / Tufting Style
                </label>
                <select
                  value={upholsteryStyle}
                  onChange={(e) => setUpholsteryStyle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                >
                  {UPHOLSTERY_STYLES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Timber / Base Finish
                </label>
                <select
                  value={timberFinish}
                  onChange={(e) => setTimberFinish(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                >
                  {TIMBER_FINISHES.map((tf) => (
                    <option key={tf} value={tf}>
                      {tf}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Custom Input Box for Additional Info Not Included on Website */}
            <div>
              <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                Additional Information Not Included on the Website
              </label>
              <textarea
                rows={4}
                value={extraWebsiteInfo}
                onChange={(e) => setExtraWebsiteInfo(e.target.value)}
                placeholder="Share any specific details not listed on the website — such as piping colour, wall plug cut-outs, storage base, leg height, fabric code, or room inspiration..."
                className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm mb-3 focus:outline-none focus:border-[#6E7F29]"
              />
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#EFECE6] hover:bg-[#E5E0D7] rounded-lg text-xs font-medium cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Attach Inspiration Photo</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                </label>
                {referenceImage && (
                  <div className="relative w-14 h-12 rounded-lg overflow-hidden border border-[#1E1E1C]/15">
                    <img src={referenceImage} alt="Reference" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setReferenceImage(null)}
                      className="absolute top-0.5 right-0.5 bg-black/70 text-white rounded-full p-0.5 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.section>

          {/* Step 4: Contact & Delivery */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.35 }}
            className="bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h2 className="font-serif text-xl font-medium">4. Your Contact Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  WhatsApp / Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="063 572 5936"
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => setDeliveryMethod('delivery')}
                className={`py-2.5 px-4 rounded-lg border text-xs font-medium cursor-pointer ${
                  deliveryMethod === 'delivery'
                    ? 'border-[#6E7F29] bg-[#6E7F29]/10 text-[#1E1E1C]'
                    : 'border-[#1E1E1C]/15'
                }`}
              >
                Nationwide SA Delivery
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('collection')}
                className={`py-2.5 px-4 rounded-lg border text-xs font-medium cursor-pointer ${
                  deliveryMethod === 'collection'
                    ? 'border-[#6E7F29] bg-[#6E7F29]/10 text-[#1E1E1C]'
                    : 'border-[#1E1E1C]/15'
                }`}
              >
                Collect at 143 Transvaal Rd
              </button>
            </div>
          </motion.section>
        </div>

        {/* Sticky Live Bespoke Summary (No prices shown — Request Quote CTA) */}
        <aside className="lg:col-span-4 bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-serif text-2xl font-medium">Custom Specification</h2>
            <span
              className="w-7 h-7 rounded-full border border-[#1E1E1C]/20 shadow-xs shrink-0"
              style={{ backgroundColor: activePreviewHex }}
              title={resolvedColor}
            />
          </div>

          <dl className="space-y-3 text-sm border-b border-[#1E1E1C]/12 pb-5">
            <div className="flex justify-between gap-3">
              <dt className="text-[#1E1E1C]/65">Piece</dt>
              <dd className="font-medium text-right">{resolvedPiece}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#1E1E1C]/65">Dimensions</dt>
              <dd className="font-medium text-right text-xs">{resolvedDimensions}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#1E1E1C]/65">Style</dt>
              <dd className="font-medium text-right">{upholsteryStyle}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#1E1E1C]/65">Colour & Fabric</dt>
              <dd className="font-medium text-right">{resolvedColor}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#1E1E1C]/65">Timber / Base</dt>
              <dd className="font-medium text-right">{timberFinish}</dd>
            </div>
          </dl>

          <p className="text-xs text-[#1E1E1C]/70 leading-relaxed">
            Every bespoke commission is quoted individually based on your exact dimensions and
            selected upholstery. Submit below and we will contact you with your quotation.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-6 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-55 transition-colors cursor-pointer"
          >
            {submitting ? 'Sending Quote Request...' : 'Request Quote'}
          </button>
        </aside>
      </form>
    </div>
  );
};
