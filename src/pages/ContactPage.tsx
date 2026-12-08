import React, { useState } from 'react';
import { motion } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import { CheckCircle2, Clock, ExternalLink, MapPin, Phone } from 'lucide-react';
import { SHOWROOM_IMAGE } from '../data/seedCatalog';
import { useStore } from '../context/StoreContext';
import { db } from '../lib/firebase';
import { buildWhatsAppLink, generateSafeId } from '../lib/utils';

export const ContactPage: React.FC = () => {
  const { storeSettings, trackAnalyticsEvent, pushToast } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !email.includes('@') || message.trim().length < 5) {
      pushToast('Please complete your name, email, and message.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const id = generateSafeId('enq');
      await setDoc(doc(db, 'enquiries', id), {
        id,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message: message.trim(),
        status: 'New',
        createdAt: new Date().toISOString(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      pushToast('Your showroom enquiry has been sent.', 'success');
    } catch {
      pushToast('Unable to send enquiry right now. Please reach us via WhatsApp.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDirect = buildWhatsAppLink(
    storeSettings.whatsapp,
    'Hello Lokife Furniture Outlets, I would like to visit the showroom or enquire about furniture.'
  );
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    storeSettings.address
  )}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-2xl mb-12"
      >
        <p className="text-xs tracking-[0.18em] uppercase text-[#6E7F29] font-semibold mb-2">
          Showroom & Personal Service
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#1E1E1C] mb-4">
          Visit Us at {storeSettings.address}
        </h1>
        <p className="text-base text-[#1E1E1C]/75 leading-relaxed">
          Visit our showroom at 143 Transvaal Road · Nationwide SA delivery. Experience our
          upholstery fabrics, frame proportions, and finishes in person, or message our specialists
          directly for sizing and delivery guidance.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Showroom Details & Directions Card */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 space-y-6"
        >
          <div className="bg-[#EFECE6] border border-[#1E1E1C]/10 rounded-2xl overflow-hidden">
            <div className="aspect-[16/10]">
              <img
                src={SHOWROOM_IMAGE}
                alt="Lokife Furniture Outlets Showroom"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-4.5 h-4.5 text-[#6E7F29] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1E1E1C]">Showroom Address</p>
                  <p className="text-[#1E1E1C]/75">{storeSettings.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4.5 h-4.5 text-[#6E7F29] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1E1E1C]">Operating Hours</p>
                  <p className="text-[#1E1E1C]/75">{storeSettings.operatingHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4.5 h-4.5 text-[#6E7F29] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#1E1E1C]">Direct Phone & WhatsApp</p>
                  <a
                    href={`tel:${storeSettings.phone.replace(/\s+/g, '')}`}
                    className="font-mono text-[#1E1E1C] hover:text-[#6E7F29] font-medium"
                  >
                    {storeSettings.phone}
                  </a>
                </div>
              </div>

              <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href={whatsappDirect}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackAnalyticsEvent('whatsapp_click', { productName: 'Contact Page' })}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#6E7F29] text-white text-xs font-medium rounded-lg hover:bg-[#5c6b21]"
                >
                  <img
                    src="/assets/aistudio/whatsappicon_013dd74f.png"
                    alt="WhatsApp"
                    className="w-4.5 h-4.5 object-contain shrink-0"
                  />
                  <span>WhatsApp Us</span>
                </a>
                <a
                  href={mapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-[#1E1E1C]/20 bg-white text-[#1E1E1C] text-xs font-medium rounded-lg hover:bg-[#F8F6F2]"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right: Customer Enquiry Form */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 bg-white border border-[#1E1E1C]/10 rounded-2xl p-6 sm:p-9"
        >
          <h2 className="font-serif text-2xl font-medium mb-2">Send a Showroom Enquiry</h2>
          <p className="text-sm text-[#1E1E1C]/70 mb-6">
            Ask about custom headboard heights, upholstery swatches, or bulk residential orders.
          </p>

          {sent ? (
            <div className="p-6 rounded-xl bg-[#EFECE6] border border-[#6E7F29]/30 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 text-[#6E7F29] mx-auto" />
              <h3 className="font-serif text-xl font-medium">Message Received</h3>
              <p className="text-sm text-[#1E1E1C]/75">
                Our showroom team will respond shortly via email or WhatsApp.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="px-5 py-2 bg-[#1E1E1C] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                Send Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm font-mono focus:outline-none focus:border-[#6E7F29]"
                  />
                </div>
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
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1E1E1C]/75 mb-1.5">
                  How can we help? *
                </label>
                <textarea
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us which piece, size, or fabric you have in mind..."
                  className="w-full px-3.5 py-2.5 bg-[#F8F6F2] border border-[#1E1E1C]/15 rounded-lg text-sm focus:outline-none focus:border-[#6E7F29]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] disabled:opacity-55 cursor-pointer"
              >
                {submitting ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
};
