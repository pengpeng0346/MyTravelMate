import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { FileText, Shield, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

const TermsOfService = () => {
  const { language } = useLanguage();
  // Force English for all languages except Korean
  const policyLang = language === 'ko' ? 'ko' : 'en';
  const t = (key) => translations[policyLang]?.[key] || key;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{t('terms.title')} | MyTravelMate</title>
        <meta name="description" content={t('terms.desc')} />
      </Helmet>

      <Header />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-blue-600 px-8 py-10 text-white">
            <div className="flex items-center gap-3 mb-4 opacity-80">
              <FileText className="w-6 h-6" />
              <span className="text-sm font-medium uppercase tracking-wider">{t('policies.legal')}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('terms.title')}</h1>
            <p className="text-blue-100 text-lg">{t('policies.lastUpdated')}: {new Date().toLocaleDateString()}</p>
          </div>

          <div className="p-8 md:p-12 space-y-8 text-gray-600 leading-relaxed">
            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">1. {t('terms.acceptanceTitle')}</h2>
              <p>{t('terms.acceptanceText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">2. {t('terms.useTitle')}</h2>
              <p className="mb-4">{t('terms.useText')}</p>
              <ul className="list-disc pl-6 space-y-2">
                <li>{t('terms.useList1')}</li>
                <li>{t('terms.useList2')}</li>
                <li>{t('terms.useList3')}</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">3. {t('terms.contentTitle')}</h2>
              <p>{t('terms.contentText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">4. {t('terms.ipTitle')}</h2>
              <p>{t('terms.ipText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">5. {t('terms.thirdPartyTitle')}</h2>
              <p>{t('terms.thirdPartyText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">6. {t('terms.disclaimerTitle')}</h2>
              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                <div className="flex gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 shrink-0" />
                  <p className="text-sm text-yellow-800 italic">{t('terms.disclaimerText')}</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">7. {t('terms.terminationTitle')}</h2>
              <p>{t('terms.terminationText')}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">8. {t('terms.changesTitle')}</h2>
              <p>{t('terms.changesText')}</p>
            </section>

            <section className="pt-8 border-t border-gray-100">
              <h3 className="font-bold text-gray-900 mb-2">{t('policies.contact')}</h3>
              <p>
                {t('policies.contactText')} <a href="mailto:legal@mytravelmate.com" className="text-blue-600 hover:underline">legal@mytravelmate.com</a>.
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TermsOfService;