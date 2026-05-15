import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { Cookie, Settings, Info } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

const CookiesPolicy = () => {
  const { language } = useLanguage();
  // Force English for all languages except Korean
  const policyLang = language === 'ko' ? 'ko' : 'en';
  const t = (key) => translations[policyLang]?.[key] || key;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{t('cookies.title')} | MyTravelMate</title>
        <meta name="description" content={t('cookies.desc')} />
      </Helmet>

      <Header />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-amber-600 px-8 py-10 text-white">
            <div className="flex items-center gap-3 mb-4 opacity-80">
              <Cookie className="w-6 h-6" />
              <span className="text-sm font-medium uppercase tracking-wider">{t('policies.legal')}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('cookies.title')}</h1>
            <p className="text-amber-100 text-lg">{t('policies.lastUpdated')}: {new Date().toLocaleDateString()}</p>
          </div>

          <div className="p-8 md:p-12 space-y-8 text-gray-600 leading-relaxed">
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('cookies.whatAreTitle')}</h2>
              <p>{t('cookies.whatAreText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('cookies.howUseTitle')}</h2>
              <div className="grid md:grid-cols-2 gap-6 mt-4">
                <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Settings className="w-5 h-5 text-amber-600" />
                    <h3 className="font-bold text-gray-800">{t('cookies.essentialTitle')}</h3>
                  </div>
                  <p className="text-sm">{t('cookies.essentialText')}</p>
                </div>
                <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                  <div className="flex items-center gap-2 mb-3">
                    <Info className="w-5 h-5 text-amber-600" />
                    <h3 className="font-bold text-gray-800">{t('cookies.analyticsTitle')}</h3>
                  </div>
                  <p className="text-sm">{t('cookies.analyticsText')}</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('cookies.thirdPartyTitle')}</h2>
              <p className="mb-4">{t('cookies.thirdPartyText')}</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Google Analytics:</strong> {t('cookies.thirdPartyGoogle')}
                </li>
                <li>
                  <strong>Supabase:</strong> {t('cookies.thirdPartySupabase')}
                </li>
                <li>
                  <strong>Google Maps:</strong> {t('cookies.thirdPartyMaps')}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('cookies.disablingTitle')}</h2>
              <p>{t('cookies.disablingText')}</p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CookiesPolicy;