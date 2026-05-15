import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { Users, Globe, Heart } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const AboutPage = () => {
	const { t } = useLanguage();

	return (
		<div className="min-h-screen bg-gray-50">
			<Helmet>
				<title>{t('about.title')}</title>
				<meta name="description" content={t('about.metaDesc')} />
			</Helmet>

			<Header />

			<main className="container mx-auto px-4 py-16 max-w-5xl">
				<div className="text-center mb-16">
					<h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">{t('about.header')}</h1>
					<p className="text-xl text-gray-600 max-w-2xl mx-auto">
						{t('about.subtitle')}
					</p>
				</div>

				<div className="grid md:grid-cols-3 gap-8 mb-16">
					<div className="bg-white p-8 rounded-2xl shadow-sm text-center">
						<div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center mx-auto mb-6">
							<Globe className="w-6 h-6" />
						</div>
						<h3 className="text-xl font-bold mb-3">{t('about.explore.title')}</h3>
						<p className="text-gray-500">
							{t('about.explore.desc')}
						</p>
					</div>
					<div className="bg-white p-8 rounded-2xl shadow-sm text-center">
						<div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center mx-auto mb-6">
							<Users className="w-6 h-6" />
						</div>
						<h3 className="text-xl font-bold mb-3">{t('about.community.title')}</h3>
						<p className="text-gray-500">
							{t('about.community.desc')}
						</p>
					</div>
					<div className="bg-white p-8 rounded-2xl shadow-sm text-center">
						<div className="w-12 h-12 bg-pink-100 text-pink-600 rounded-xl flex items-center justify-center mx-auto mb-6">
							<Heart className="w-6 h-6" />
						</div>
						<h3 className="text-xl font-bold mb-3">{t('about.love.title')}</h3>
						<p className="text-gray-500">
							{t('about.love.desc')}
						</p>
					</div>
				</div>
			</main>
		</div>
	);
};

export default AboutPage;