'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import SiteHeader from '@/components/home/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { company, whatsappUrl } from '@/config/company';
import { track } from '@/lib/analytics';

const SUBJECT_OPTIONS = [
  "Audit digital",
  "Automatisation & intégration IA",
  "Formation à l'intelligence hybride",
  "ERP, outils de gestion & infrastructure",
  "Financement de formations (GIAC, CSF)",
  "Autre (Préciser)"
];

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subjectType: '',
    customSubject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.subjectType) {
      alert("Veuillez sélectionner un sujet de demande.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        throw new Error("Erreur lors de l'envoi");
      }

      track('generate_lead', { form: 'contact', subject: formData.subjectType });
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData({ name: '', email: '', subjectType: '', customSubject: '', message: '' });
      setTimeout(() => setIsSubmitted(false), 5000);
    } catch (error) {
      console.error(error);
      alert("Une erreur est survenue lors de l'envoi de votre message. Veuillez réessayer.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0B0C0E] text-white flex flex-col relative overflow-hidden">
      <SiteHeader />
      
      {/* Background ambient glow matching the main site aesthetic */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[800px] h-[500px] bg-[#EFBF04] opacity-[0.03] blur-[120px] rounded-full pointer-events-none" />

      <section className="flex-grow flex items-center justify-center px-6 py-32 sm:py-40 relative z-10">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-32 items-center">
          
          {/* LEFT COLUMN: TEXT & GRAPHICS */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col justify-center items-center lg:items-start text-center lg:text-left"
          >
            {/* Organic Wireframe Shape */}
            <svg className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[140%] max-w-[600px] h-auto pointer-events-none opacity-[0.10]" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
              <path fill="none" stroke="#EFBF04" strokeWidth="0.5" d="M45.7,-76.4C58.7,-69.3,68.4,-55.5,77.5,-41.6C86.6,-27.6,95.1,-13.8,94.9,-0.1C94.8,13.6,86,27.2,76.6,40.1C67.3,53,57.4,65.2,44.7,73.5C31.9,81.9,15.9,86.5,0.8,85.1C-14.3,83.7,-28.6,76.4,-42.6,68.5C-56.5,60.5,-70.1,51.9,-78.9,39.4C-87.7,26.9,-91.7,10.6,-88.9,-4.3C-86.1,-19.1,-76.4,-32.4,-65.4,-42.9C-54.4,-53.4,-41.9,-61.2,-29.3,-68.5C-16.7,-75.8,-4,-82.7,5.9,-77.2Z" transform="translate(100 100)" />
            </svg>

            <h1 
              className="text-5xl sm:text-7xl lg:text-[5rem] font-bold tracking-tight mb-8 relative z-10 leading-[1.1]"
            >
              Planifier un <br />
              <span className="text-[#EFBF04]">échange</span>
            </h1>
            
            <p className="text-[#A1A1AA] text-sm sm:text-base max-w-sm font-medium tracking-wide relative z-10 leading-relaxed mx-auto lg:mx-0">
              Une question, un projet, une formation à financer ? Écrivez-nous, appelez-nous, ou commencez par le Radar Digital pour arriver au rendez-vous avec un état des lieux.
            </p>

            <ul className="mt-10 space-y-3 text-[15px] relative z-10 w-full max-w-sm mx-auto lg:mx-0 text-left">
              <li>
                <a href={`tel:${company.phone.e164}`} className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 border border-white/10 hover:border-[#EFBF04]/50 transition-colors">
                  <span className="text-[#A1A1AA]">Téléphone</span>
                  <span className="font-semibold tabular-nums">{company.phone.display}</span>
                </a>
              </li>
              <li>
                <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 border border-white/10 hover:border-[#25D366]/60 transition-colors">
                  <span className="text-[#A1A1AA]">WhatsApp</span>
                  <span className="font-semibold">Écrire sur WhatsApp →</span>
                </a>
              </li>
              <li>
                <a href={`mailto:${company.email}`} className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 border border-white/10 hover:border-[#EFBF04]/50 transition-colors">
                  <span className="text-[#A1A1AA]">E-mail</span>
                  <span className="font-semibold">{company.email}</span>
                </a>
              </li>
              <li className="px-4 pt-1 text-[13px] text-[#71717A]">Rendez-vous en visio, ou en présentiel {company.presence.summary}.</li>
            </ul>
          </motion.div>

          {/* RIGHT COLUMN: FORM */}
          <motion.form
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            onSubmit={handleSubmit}
            className="space-y-10 w-full max-w-md mx-auto lg:mx-0 lg:ml-auto"
          >
            <div className="space-y-2">
              <label htmlFor="name" className="block text-xs uppercase tracking-widest text-[#71717A] font-semibold mb-2">Nom complet</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white placeholder-white/20 focus:outline-none focus:border-[#EFBF04] transition-colors duration-300 rounded-none"
                placeholder="Jean Dupont"
              />
            </div>
            
            <div className="space-y-2">
              <label htmlFor="email" className="block text-xs uppercase tracking-widest text-[#71717A] font-semibold mb-2">Email professionnel</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white placeholder-white/20 focus:outline-none focus:border-[#EFBF04] transition-colors duration-300 rounded-none"
                placeholder="jean@entreprise.com"
              />
            </div>

            {/* Custom Subject Selection Dropdown */}
            <div className="space-y-2 relative" ref={dropdownRef}>
              <label className="block text-xs uppercase tracking-widest text-[#71717A] font-semibold mb-2">Sujet de la demande</label>
              
              <div 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className={`w-full bg-transparent border-b ${isDropdownOpen ? 'border-[#EFBF04]' : 'border-white/20'} px-0 py-3 flex items-center justify-between cursor-pointer transition-colors duration-300`}
              >
                <span className={formData.subjectType ? 'text-white' : 'text-white/40'}>
                  {formData.subjectType || "Sélectionnez un sujet..."}
                </span>
                <motion.div 
                  animate={{ rotate: isDropdownOpen ? 180 : 0 }} 
                  transition={{ duration: 0.3 }}
                  className="text-white/40"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="6 9 12 15 18 9"></polyline>
                  </svg>
                </motion.div>
              </div>

              <motion.div
                initial={false}
                animate={{ 
                  opacity: isDropdownOpen ? 1 : 0, 
                  y: isDropdownOpen ? 0 : -10,
                  pointerEvents: isDropdownOpen ? 'auto' : 'none'
                }}
                transition={{ duration: 0.2 }}
                className="absolute top-full left-0 w-full mt-2 bg-[#050505] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <div
                    key={opt}
                    onClick={() => {
                      setFormData(prev => ({ ...prev, subjectType: opt }));
                      setIsDropdownOpen(false);
                    }}
                    className={`px-4 py-3.5 text-sm cursor-pointer transition-colors flex items-center justify-between ${
                      formData.subjectType === opt 
                        ? 'bg-transparent text-[#EFBF04]' 
                        : 'text-white/80 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {opt}
                    {formData.subjectType === opt && (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    )}
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Conditional Input for 'Autre' */}
            {formData.subjectType === 'Autre (Préciser)' && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="space-y-2 overflow-hidden"
              >
                <label htmlFor="customSubject" className="block text-xs uppercase tracking-widest text-[#71717A] font-semibold mb-2 mt-4">Précisez le sujet</label>
                <input
                  type="text"
                  id="customSubject"
                  name="customSubject"
                  value={formData.customSubject}
                  onChange={handleChange}
                  required={formData.subjectType === 'Autre (Préciser)'}
                  className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white placeholder-white/20 focus:outline-none focus:border-[#EFBF04] transition-colors duration-300 rounded-none"
                  placeholder="Ex: Partenariat stratégique..."
                />
              </motion.div>
            )}

            <div className="space-y-2">
              <label htmlFor="message" className="block text-xs uppercase tracking-widest text-[#71717A] font-semibold mb-2">Votre message</label>
              <textarea
                id="message"
                name="message"
                value={formData.message}
                onChange={handleChange}
                required
                rows={4}
                className="w-full bg-transparent border-b border-white/20 px-0 py-3 text-white placeholder-white/20 focus:outline-none focus:border-[#EFBF04] transition-colors duration-300 resize-none rounded-none"
                placeholder="Décrivez brièvement vos besoins..."
              />
            </div>

            <div className="pt-8 flex flex-col items-start justify-between gap-4">
              <button
                type="submit"
                disabled={isSubmitting || !formData.subjectType}
                className="flex items-center justify-center w-full px-8 py-5 bg-[#EFBF04] text-black font-semibold text-sm tracking-[0.2em] uppercase transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110"
                style={{ boxShadow: "-4px 4px 0px rgba(255,255,255,0.1)" }}
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></span>
                    Envoi en cours...
                  </span>
                ) : (
                  'Envoyer la demande'
                )}
              </button>

              {isSubmitted && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="text-[#EFBF04] text-sm font-medium mt-4"
                >
                  Message envoyé avec succès. Nous vous contacterons sous peu.
                </motion.span>
              )}
            </div>
          </motion.form>

        </div>
      </section>

      <SiteFooter />
    </main>
  );
}