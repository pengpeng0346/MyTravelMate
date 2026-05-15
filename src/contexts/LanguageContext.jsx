import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '@/lib/translations';

const LanguageContext = createContext(undefined);

export const LanguageProvider = ({ children }) => {
	// Initialize from localStorage if available, otherwise default to 'en'
	const [language, setLanguage] = useState(() => {
		const savedLanguage = localStorage.getItem('travelwise_language');
		// Verify the saved language is valid in our translations
		return savedLanguage && translations[savedLanguage] ? savedLanguage : 'en';
	});

	const t = (key) => {
		return translations[language][key] || key;
	};

	const changeLanguage = (lang) => {
		if (translations[lang]) {
			setLanguage(lang);
			localStorage.setItem('travelwise_language', lang);
		}
	};

	// Sync with localStorage on mount just in case (optional but safe)
	useEffect(() => {
		localStorage.setItem('travelwise_language', language);
	}, [language]);

	return (
		<LanguageContext.Provider value={{ language, changeLanguage, t }}>
			{children}
		</LanguageContext.Provider>
	);
};

export const useLanguage = () => {
	const context = useContext(LanguageContext);
	if (context === undefined) {
		throw new Error('useLanguage must be used within a LanguageProvider');
	}
	return context;
};