import React, { createContext, useContext, useState, useEffect } from 'react';
import { blogTranslations } from '@/lib/blogTranslations';
import { format } from 'date-fns';
import { ko, enUS } from 'date-fns/locale';

const BlogLanguageContext = createContext();

export const BlogLanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Try to get from localStorage, default to 'en'
    return localStorage.getItem('blog_language') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('blog_language', language);
  }, [language]);

  const t = (key) => {
    const keys = key.split('.');
    let value = blogTranslations[language];
    
    for (const k of keys) {
      if (value && value[k]) {
        value = value[k];
      } else {
        // Fallback to English if translation missing
        let fallback = blogTranslations['en'];
        for (const fk of keys) {
            if (fallback && fallback[fk]) {
                fallback = fallback[fk];
            } else {
                return key; // Return key if not found in fallback either
            }
        }
        return fallback;
      }
    }
    return value;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const locale = language === 'ko' ? ko : enUS;
    const formatStr = blogTranslations[language].blog.dateFormat;
    return format(date, formatStr, { locale });
  };

  return (
    <BlogLanguageContext.Provider value={{ language, setLanguage, t, formatDate }}>
      {children}
    </BlogLanguageContext.Provider>
  );
};

export const useBlogLanguage = () => {
  const context = useContext(BlogLanguageContext);
  if (!context) {
    throw new Error('useBlogLanguage must be used within a BlogLanguageProvider');
  }
  return context;
};