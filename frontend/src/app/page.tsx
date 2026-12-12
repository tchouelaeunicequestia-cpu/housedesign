'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getTranslator } from '@/lib/translations';
import { MapPin, Phone, Mail, Calendar, ArrowRight, Building2, Wrench, ShieldCheck, Loader2, Lock } from 'lucide-react';
import GoogleTranslate from '@/components/GoogleTranslate';
import api from '@/lib/api';
import HeroVideoBackground from '@/components/HeroVideoBackground';
import { toast } from 'sonner';

interface PublicProfile {
  name?: string;
  title?: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contactLocation?: string | null;
  facebookUrl?: string | null;
  tiktokUrl?: string | null;
  instagramUrl?: string | null;
}

// Shows "facebook.com/housedesign" instead of the full address; only http(s) links are used
function socialLabel(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}
function isWebUrl(url?: string | null): url is string {
  return !!url && /^https?:\/\//i.test(url);
}

export default function Home() {
  const t = getTranslator('HomePage');

  // Contact details and social links are edited by the engineer in the admin area
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  useEffect(() => {
    api.get('/engineer-profile')
      .then((res) => setProfile(res.data || null))
      .catch((err) => console.error('Failed to load profile:', err));
  }, []);
  const socials = [
    { name: 'Facebook', url: profile?.facebookUrl },
    { name: 'TikTok', url: profile?.tiktokUrl },
    { name: 'Instagram', url: profile?.instagramUrl },
  ].filter((n) => isWebUrl(n.url));

  // Appointment Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appointmentDate, setAppointmentDate] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleAppointmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await api.post('/appointment', {
        name,
        email,
        phone,
        appointmentDate,
        serviceType,
        notes,
      });

      toast.success(t('rendezvous.successAlert'));
      setName('');
      setEmail('');
      setPhone('');
      setAppointmentDate('');
      setServiceType('');
      setNotes('');
    } catch (error: any) {
      console.error('Failed to book appointment:', error);
      const apiMessage = error?.response?.data?.message;
      const status = error?.response?.status;
      toast.error(
        (status === 409 || status === 400) && typeof apiMessage === 'string'
          ? apiMessage
          : t('rendezvous.errorAlert'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col justify-between font-sans">
      <div>
        {/* Navigation Header */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-md">
          <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
            <Link href="/" className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="House Design Logo"
                className="h-10 w-auto object-contain"
              />
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900">House Design</h1>
                <p className="text-[10px] text-blue-700 font-semibold tracking-widest uppercase">
                  {t('tagline')}
                </p>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-700">
              <Link href="/" className="text-blue-700 font-bold transition-colors">{t('nav.home')}</Link>
              <Link href="/portfolio" className="hover:text-slate-900 transition-colors">{t('nav.portfolio')}</Link>
              <Link href="/about" className="hover:text-slate-900 transition-colors">{t('nav.about')}</Link>
              <Link href="/marketplace" className="hover:text-slate-900 transition-colors">{t('nav.marketplace')}</Link>
            </nav>

            <div className="flex items-center gap-3">
              <GoogleTranslate />
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-blue-50 to-white text-slate-900 py-20 px-6 text-center border-b border-slate-200">
          <HeroVideoBackground />
          <div className="relative max-w-3xl mx-auto bg-white/85 rounded-2xl p-6 md:p-10">
            <span className="text-blue-700 text-xs uppercase tracking-widest font-bold bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full inline-block mb-4">
              {t('hero.eyebrow')}
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-slate-900">
              {t('hero.title')}
            </h2>
            <p className="text-slate-600 text-base md:text-lg mb-8 leading-relaxed">
              {t('hero.description')}
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a
                href="#rendezvous"
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-6 py-3 rounded-lg transition-colors shadow-lg flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" /> {t('hero.bookButton')}
              </a>
              <a
                href="#services"
                className="bg-slate-50 hover:bg-slate-100 border border-slate-300 text-slate-800 text-sm font-medium px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
              >
                {t('hero.servicesButton')} <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section id="services" className="max-w-7xl mx-auto px-6 py-16 border-b border-slate-200">
          <div className="text-center mb-12">
            <h3 className="text-3xl font-bold text-slate-900 mb-2">{t('services.title')}</h3>
            <p className="text-slate-600 text-sm">{t('services.subtitle')}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-50 border border-slate-200 p-8 rounded-xl shadow-sm hover:border-slate-300 transition-all">
              <div className="w-12 h-12 bg-red-50 border border-red-200 rounded-lg flex items-center justify-center text-red-500 mb-6">
                <Building2 className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">{t('services.structural.title')}</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                {t('services.structural.description')}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-8 rounded-xl shadow-sm hover:border-slate-300 transition-all">
              <div className="w-12 h-12 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-center text-blue-700 mb-6">
                <Wrench className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">{t('services.supervision.title')}</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                {t('services.supervision.description')}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-8 rounded-xl shadow-sm hover:border-slate-300 transition-all">
              <div className="w-12 h-12 bg-emerald-50/60 border border-emerald-200 rounded-lg flex items-center justify-center text-emerald-700 mb-6">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="text-lg font-bold text-slate-900 mb-2">{t('services.consultation.title')}</h4>
              <p className="text-slate-600 text-sm leading-relaxed">
                {t('services.consultation.description')}
              </p>
            </div>
          </div>
        </section>

        {/* Rendezvous / Appointment Section */}
        <section id="rendezvous" className="bg-white border-b border-slate-200 py-16 px-6">
          <div className="max-w-4xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 md:p-12 shadow-xl">
            <div className="text-center max-w-xl mx-auto mb-8">
              <span className="text-blue-700 text-xs uppercase tracking-widest font-bold bg-blue-50 border border-blue-200 px-3.5 py-1.5 rounded-full inline-block mb-3">
                {t('rendezvous.eyebrow')}
              </span>
              <h3 className="text-2xl md:text-3xl font-bold text-slate-900">{t('rendezvous.title')}</h3>
              <p className="text-slate-600 text-sm mt-2">
                {t('rendezvous.description')}
              </p>
            </div>

            <form onSubmit={handleAppointmentSubmit} className="space-y-4 max-w-lg mx-auto">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.nameLabel')} *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('rendezvous.namePlaceholder')}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.emailLabel')} *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('rendezvous.emailPlaceholder')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.phoneLabel')}</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('rendezvous.phonePlaceholder')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.dateLabel')} *</label>
                  <input
                    type="datetime-local"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.serviceTypeLabel')}</label>
                  <input
                    type="text"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    placeholder={t('rendezvous.serviceTypePlaceholder')}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{t('rendezvous.notesLabel')}</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('rendezvous.notesPlaceholder')}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-2 py-3 text-sm font-bold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('rendezvous.submitting')}</span>
                  </>
                ) : (
                  <span>{t('rendezvous.submitButton')}</span>
                )}
              </button>
            </form>
          </div>
        </section>

        {/* Engineer Contact & Location Info Section */}
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-8 md:p-12 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="text-red-500 text-xs uppercase tracking-widest font-bold bg-red-50 border border-red-200 px-3.5 py-1.5 rounded-full inline-block mb-3">
                {t('contact.eyebrow')}
              </span>
              <h3 className="text-2xl md:text-3xl font-bold text-slate-900 mb-1">{profile?.name || t('contact.title')}</h3>
              {profile?.title && <p className="text-sm font-semibold text-blue-700 mb-4">{profile.title}</p>}
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                {t('contact.description')}
              </p>

              <div className="space-y-4 text-sm text-slate-700">
                {profile?.contactLocation && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-blue-700">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">{t('contact.locationLabel')}</p>
                      <a
                        href={`https://maps.google.com/?q=${encodeURIComponent(profile.contactLocation)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-slate-900 hover:text-blue-700 transition-colors"
                      >
                        {profile.contactLocation}
                      </a>
                    </div>
                  </div>
                )}

                {profile?.contactPhone && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-blue-700">
                      <Phone className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">{t('contact.phoneLabel')}</p>
                      <p className="font-medium text-slate-900">{profile.contactPhone}</p>
                    </div>
                  </div>
                )}

                {profile?.contactEmail && (
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-blue-700">
                      <Mail className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold">{t('contact.emailLabel')}</p>
                      <a href={`mailto:${profile.contactEmail}`} className="font-medium text-slate-900 hover:text-blue-700 transition-colors">
                        {profile.contactEmail}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 p-8 rounded-xl">
              <h4 className="text-lg font-bold text-slate-900 mb-4">{t('social.title')}</h4>
              <p className="text-slate-600 text-sm mb-6">{t('social.description')}</p>

              <div className="flex flex-col gap-3">
                {socials.map((n) => (
                  <a key={n.name} href={n.url as string} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 hover:border-slate-300 transition-colors">
                    <span className="font-medium">{n.name}</span>
                    <span className="text-xs text-blue-700 font-semibold">{socialLabel(n.url as string)} ↗</span>
                  </a>
                ))}
                {socials.length === 0 && <p className="text-sm text-slate-500">—</p>}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="bg-slate-50 border-t border-slate-200 py-8 text-center text-xs text-slate-500">
        <p>
          {t('footer.copyright', { year: new Date().getFullYear() })}
          {/* Discreet engineer login: a faint padlock in the footer, no label */}
          <Link
            href="/login"
            aria-label="Engineer login"
            title=" "
            className="ml-2 inline-flex align-middle text-slate-300 hover:text-slate-500 transition-colors"
          >
            <Lock className="w-3.5 h-3.5" />
          </Link>
        </p>
      </footer>
    </div>
  );
}