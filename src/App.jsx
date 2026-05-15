import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { AuthProvider } from '@/contexts/SupabaseAuthContext';
import { WishlistProvider } from '@/contexts/WishlistContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { BlogLanguageProvider } from '@/contexts/BlogLanguageContext';
import TravelRecommendations from '@/components/TravelRecommendations';
import WishlistPage from '@/components/WishlistPage';
import PlanMapPage from '@/components/PlanMapPage';
import PlanSchedulePage from '@/components/PlanSchedulePage';
import ExtractFromLinkPage from '@/components/ExtractFromLinkPage';
import SharedItineraryPage from '@/components/SharedItineraryPage';
import EmailVerifiedPage from '@/components/EmailVerifiedPage';
import GlobalScheduleValidation from '@/components/GlobalScheduleValidation';
import Footer from '@/components/Footer';
import TermsOfService from '@/components/policies/TermsOfService';
import PrivacyPolicy from '@/components/policies/PrivacyPolicy';
import RefundPolicy from '@/components/policies/RefundPolicy';
import CookiesPolicy from '@/components/policies/CookiesPolicy';
import AboutPage from '@/components/AboutPage';
import ContactPage from '@/components/ContactPage';
import BlogListPage from '@/components/BlogListPage';
import BlogDetailPage from '@/components/BlogDetailPage';
import BlogAdminPage from '@/components/BlogAdminPage';
import SitemapPage from '@/components/SitemapPage';
import { Helmet } from 'react-helmet';

function App() {
	return (
		<BrowserRouter>
			<LanguageProvider>
                <BlogLanguageProvider>
                    <AuthProvider>
                        <WishlistProvider>
                            <Helmet>
                                <title>MyTravelMate - Discover Your Perfect Journey</title>
                                <meta name="description" content="Get personalized travel recommendations based on your preferences. Discover famous attractions, plan your journey, and explore the world with MyTravelMate." />
                            </Helmet>
                            <div className="min-h-screen flex flex-col bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
                                <div className="flex-grow">
                                    <Routes>
                                        <Route path="/" element={<TravelRecommendations />} />
                                        <Route path="/extract" element={<ExtractFromLinkPage />} />
                                        <Route path="/wishlist" element={<WishlistPage />} />
                                        <Route path="/plan/:planId/schedule" element={<PlanSchedulePage />} />
                                        <Route path="/plan/:planId/map" element={<PlanMapPage />} />
                                        <Route path="/share/:shareToken" element={<SharedItineraryPage />} />
                                        <Route path="/email-verified" element={<EmailVerifiedPage />} />
                                        
                                        {/* Blog Routes */}
                                        <Route path="/blog" element={<BlogListPage />} />
                                        <Route path="/blog/admin" element={<BlogAdminPage />} />
                                        <Route path="/blog/:id" element={<BlogDetailPage />} />

                                        {/* SEO / Utility */}
                                        <Route path="/sitemap.xml" element={<SitemapPage />} />

                                        {/* Policy & Info Pages */}
                                        <Route path="/terms" element={<TermsOfService />} />
                                        <Route path="/privacy" element={<PrivacyPolicy />} />
                                        <Route path="/refund" element={<RefundPolicy />} />
                                        <Route path="/cookies" element={<CookiesPolicy />} />
                                        <Route path="/about" element={<AboutPage />} />
                                        <Route path="/contact" element={<ContactPage />} />
                                    </Routes>
                                </div>
                                <Footer />
                                <Toaster />
                                <GlobalScheduleValidation />
                            </div>
                        </WishlistProvider>
                    </AuthProvider>
                </BlogLanguageProvider>
			</LanguageProvider>
		</BrowserRouter>
	);
}

export default App;