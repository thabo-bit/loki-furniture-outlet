import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Award, HeartHandshake, Sparkles } from 'lucide-react';
import { HERO_IMAGE, IMG_OLIVE_HEADBOARD, SHOWROOM_IMAGE } from '../data/seedCatalog';
import { useStore } from '../context/StoreContext';

export const AboutPage: React.FC = () => {
  const { storeSettings, navigate } = useStore();

  return (
    <div>
      {/* Editorial Header */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs tracking-[0.2em] uppercase text-[#6E7F29] font-semibold">
              Our Heritage & Atelier
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#1E1E1C] leading-[1.12]">
              Crafted Quietly for Homes That Value Rest
            </h1>
            <p className="text-base text-[#1E1E1C]/80 leading-relaxed">
              Lokife Furniture Outlets began with a simple belief: South African homes deserve
              tailored, heirloom-grade upholstered furniture without inflated retail markups or
              cold warehouse experiences.
            </p>
            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed">
              From our showroom at <strong>{storeSettings.address}</strong>, our team pairs
              kiln-dried local timber framing with Belgian cotton velvets, stonewashed flax linens,
              and tactile bouclé weaves—creating headboards, beds, and lounge pieces made to live
              with grace.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate({ page: 'shop', category: 'All' })}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#6E7F29] text-white text-sm font-medium rounded-lg hover:bg-[#5c6b21] cursor-pointer"
              >
                <span>Explore the Showroom Collection</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#EFECE6]">
              <img
                src={SHOWROOM_IMAGE}
                alt="Lokife Furniture Outlets showroom gallery"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </motion.section>

      {/* Craftsmanship Values */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="bg-[#EFECE6] py-16 sm:py-20 border-y border-[#1E1E1C]/8"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <Award className="w-6 h-6 text-[#6E7F29]" />
            <h2 className="font-serif text-2xl font-medium">Kiln-Dried Timber Bones</h2>
            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed">
              Every headboard and platform frame starts with seasoned hardwood and reinforced corner
              blocks so your bed remains silent and level year after year.
            </p>
          </div>
          <div className="space-y-3">
            <Sparkles className="w-6 h-6 text-[#6E7F29]" />
            <h2 className="font-serif text-2xl font-medium">Upholstery Selected by Hand</h2>
            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed">
              We test rub-counts, weave breathability, and natural daylight tone across every olive
              velvet, warm sand linen, and ivory bouclé batch before it reaches the floor.
            </p>
          </div>
          <div className="space-y-3">
            <HeartHandshake className="w-6 h-6 text-[#6E7F29]" />
            <h2 className="font-serif text-2xl font-medium">Human Service First</h2>
            <p className="text-sm text-[#1E1E1C]/75 leading-relaxed">
              Whether you shop online from your phone or walk into 143 Transvaal Road, our team
              stays directly reachable on WhatsApp from order placement to room setup.
            </p>
          </div>
        </div>
      </motion.section>

      {/* Editorial Pair */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-6"
      >
        <div className="aspect-[16/10] rounded-2xl overflow-hidden">
          <img
            src={HERO_IMAGE}
            alt="Lokife signature olive upholstered suite"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="aspect-[16/10] rounded-2xl overflow-hidden">
          <img
            src={IMG_OLIVE_HEADBOARD}
            alt="Tailored vertical channel headboard detail"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </motion.section>
    </div>
  );
};
