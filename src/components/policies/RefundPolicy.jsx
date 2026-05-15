import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { CreditCard, HelpCircle, CheckCircle } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';
import { translations } from '@/lib/translations';

const RefundPolicy = () => {
  const { language } = useLanguage();
  // Force English for all languages except Korean
  const policyLang = language === 'ko' ? 'ko' : 'en';
  const t = (key) => translations[policyLang]?.[key] || key;

  return (
    <div className="min-h-screen bg-gray-50">
      <Helmet>
        <title>{t('refund.title')} | MyTravelMate</title>
        <meta name="description" content={t('refund.desc')} />
      </Helmet>

      <Header />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="bg-indigo-600 px-8 py-10 text-white">
            <div className="flex items-center gap-3 mb-4 opacity-80">
              <CreditCard className="w-6 h-6" />
              <span className="text-sm font-medium uppercase tracking-wider">{t('policies.legal')}</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">{t('refund.title')}</h1>
            <p className="text-indigo-100 text-lg">{t('policies.lastUpdated')}: {new Date().toLocaleDateString()}</p>
          </div>

          <div className="p-8 md:p-12 space-y-8 text-gray-600 leading-relaxed">
            <section className="bg-blue-50 p-6 rounded-xl border border-blue-100">
              <div className="flex items-start gap-4">
                <CheckCircle className="w-6 h-6 text-blue-600 mt-1" />
                <div>
                  <h2 className="text-xl font-bold text-blue-900 mb-2">{t('refund.freeTitle')}</h2>
                  <p className="text-blue-800">{t('refund.freeText')}</p>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('refund.premiumTitle')}</h2>
              <p>{t('refund.premiumText')}</p>
              <ul className="list-disc pl-6 space-y-3 mt-4">
                <li>
                  <strong>{t('refund.premiumList1Title')}</strong> {t('refund.premiumList1Text')}
                </li>
                <li>
                  <strong>{t('refund.premiumList2Title')}</strong> {t('refund.premiumList2Text')}
                </li>
                <li>
                  <strong>{t('refund.premiumList3Title')}</strong> {t('refund.premiumList3Text')}
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">{t('refund.billingTitle')}</h2>
              <p className="mb-4">{t('refund.billingText')}</p>
              <div className="flex items-center gap-2 text-indigo-600 font-medium">
                <HelpCircle className="w-5 h-5" />
                <a href="mailto:billing@mytravelmate.com" className="hover:underline">pengpeng0346@gmail.com</a>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default RefundPolicy;