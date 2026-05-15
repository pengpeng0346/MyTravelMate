import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { Lock, Eye, Database, Share2 } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

const PrivacyPolicy = () => {
  const { language } = useLanguage();
  // Force English for all languages except Korean
  const policyLang = language === 'ko' ? 'ko' : 'en';
  const t = (key) => translations[policyLang]?.[key] || key;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{t('privacy.title')} | MyTravelMate</title>
        <meta name="description" content={t('privacy.desc')} />
      </Helmet>

      <Header />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-emerald-600 px-8 py-10 text-white">
            <div className="flex items-center gap-3 mb-4 opacity-80">
              <Lock className="w-6 h-6" />
              <span className="text-sm font-medium uppercase tracking-wider">{t('policies.legal')}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('privacy.title')}</h1>
            <p className="text-emerald-100 text-lg">{t('policies.lastUpdated')}: {new Date().toLocaleDateString()}</p>
          </div>

          <div className="p-8 md:p-12 space-y-8 text-gray-600 leading-relaxed">
            <p className="text-lg">{t('privacy.intro')}</p>

            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-blue-100 p-2 rounded-lg text-blue-600">
                  <Eye className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">{t('privacy.collectTitle')}</h2>
              </div>
              <p className="mb-4">{t('privacy.collectText')}</p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>{t('privacy.collectPersonal')}</strong> {t('privacy.collectPersonalDesc')}</li>
                <li><strong>{t('privacy.collectUsage')}</strong> {t('privacy.collectUsageDesc')}</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-purple-100 p-2 rounded-lg text-purple-600">
                  <Database className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">{t('privacy.useTitle')}</h2>
              </div>
              <p>{t('privacy.useText')}</p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>{t('privacy.useList1')}</li>
                <li>{t('privacy.useList2')}</li>
                <li>{t('privacy.useList3')}</li>
                <li>{t('privacy.useList4')}</li>
                <li>{t('privacy.useList5')}</li>
                <li>{t('privacy.useList6')}</li>
                <li>{t('privacy.useList7')}</li>
              </ul>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-orange-100 p-2 rounded-lg text-orange-600">
                  <Share2 className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900">{t('privacy.thirdPartyTitle')}</h2>
              </div>
              <p>{t('privacy.thirdPartyText')}</p>
              <p className="mt-2 text-sm italic">{t('privacy.thirdPartySpecific')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('privacy.securityTitle')}</h2>
              <p>{t('privacy.securityText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('privacy.rightsTitle')}</h2>
              <p>{t('privacy.rightsText')}</p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicy;