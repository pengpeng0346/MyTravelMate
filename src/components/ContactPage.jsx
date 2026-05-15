import React from 'react';
import Header from '@/components/Header';
import { Helmet } from 'react-helmet';
import { Mail, MessageSquare, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
const ContactPage = () => {
  const {
    t
  } = useLanguage();
  return <div className="min-h-screen bg-gray-50">
			<Helmet>
				<title>{t('contact.title')}</title>
				<meta name="description" content={t('contact.metaDesc')} />
			</Helmet>

			<Header />

			<main className="container mx-auto px-4 py-16 max-w-4xl">
				<div className="text-center mb-16">
					<h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">{t('contact.header')}</h1>
					<p className="text-xl text-gray-600 max-w-2xl mx-auto">
						{t('contact.subtitle')}
					</p>
				</div>

				<div className="grid md:grid-cols-2 gap-8">
					<div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
						<h2 className="text-2xl font-bold mb-6">{t('contact.form.title')}</h2>
						<form className="space-y-4" onSubmit={e => e.preventDefault()}>
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<label className="text-sm font-medium text-gray-700">{t('contact.form.firstName')}</label>
									<input className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder={t('contact.form.placeholder.firstName')} />
								</div>
								<div className="space-y-2">
									<label className="text-sm font-medium text-gray-700">{t('contact.form.lastName')}</label>
									<input className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder={t('contact.form.placeholder.lastName')} />
								</div>
							</div>
							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{t('contact.form.email')}</label>
								<input className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" type="email" placeholder={t('contact.form.placeholder.email')} />
							</div>
							<div className="space-y-2">
								<label className="text-sm font-medium text-gray-700">{t('contact.form.message')}</label>
								<textarea className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg h-32 focus:ring-2 focus:ring-blue-500 outline-none resize-none" placeholder={t('contact.form.placeholder.message')} />
							</div>
							<Button className="w-full bg-blue-600 hover:bg-blue-700 text-white h-12">
								{t('contact.form.send')}
							</Button>
						</form>
					</div>

					<div className="space-y-6">
						<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
							<div className="bg-blue-100 p-3 rounded-full text-blue-600">
								<Mail className="w-6 h-6" />
							</div>
							<div>
								<h3 className="font-bold text-gray-900 text-lg">{t('contact.info.emailTitle')}</h3>
								<p className="text-gray-500 mb-2">{t('contact.info.emailDesc')}</p>
								<a href="mailto:support@mytravelmate.com" className="text-blue-600 font-medium hover:underline">pengpeng0346@gmail.com</a>
							</div>
						</div>

						<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
							<div className="bg-purple-100 p-3 rounded-full text-purple-600">
								<MessageSquare className="w-6 h-6" />
							</div>
							<div>
								<h3 className="font-bold text-gray-900 text-lg">{t('contact.info.chatTitle')}</h3>
								<p className="text-gray-500 mb-2">{t('contact.info.chatDesc')}</p>
								<span className="text-gray-400 font-medium cursor-not-allowed">{t('contact.info.chatOffline')}</span>
							</div>
						</div>

						<div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
							<div className="bg-green-100 p-3 rounded-full text-green-600">
								<Phone className="w-6 h-6" />
							</div>
							<div>
								<h3 className="font-bold text-gray-900 text-lg">{t('contact.info.phoneTitle')}</h3>
								<p className="text-gray-500 mb-2">{t('contact.info.phoneDesc')}</p>
								<a href="tel:+15550000000" className="text-blue-600 font-medium hover:underline">+1 (555) 111-1111</a>
							</div>
						</div>
					</div>
				</div>
			</main>
		</div>;
};
export default ContactPage;