import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plane, User, LogOut, Heart, Globe, HelpCircle, Edit3, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useBlogLanguage } from '@/contexts/BlogLanguageContext';
import TutorialPopup from '@/components/TutorialPopup';
import ProfileDialog from '@/components/ProfileDialog';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from '@/lib/utils';

const Header = ({ onAuthClick }) => {
	const { user, profile, signOut } = useAuth();
	const { language, changeLanguage, t } = useLanguage();
    // Only used for blog section
    const { language: blogLanguage, setLanguage: setBlogLanguage } = useBlogLanguage();
	const navigate = useNavigate();
    const location = useLocation();
	const [showTutorial, setShowTutorial] = useState(false);
	const [showProfileDialog, setShowProfileDialog] = useState(false);

    const isBlogSection = location.pathname.startsWith('/blog');

	// Show tutorial automatically for first-time visitors (or you could store a flag)
	useEffect(() => {
		const hasSeenTutorial = localStorage.getItem('hasSeenTutorial');
		if (!hasSeenTutorial) {
			const timer = setTimeout(() => {
				setShowTutorial(true);
				localStorage.setItem('hasSeenTutorial', 'true');
			}, 1000);
			return () => clearTimeout(timer);
		}
	}, []);

	const handleSignOut = async () => {
		await signOut();
		navigate('/');
	};
    
    // Toggle blog language specifically
    const toggleBlogLanguage = () => {
        setBlogLanguage(blogLanguage === 'en' ? 'ko' : 'en');
    };

	const avatarSeed = profile?.avatar_id || user?.email || 'default';
	const displayName = profile?.nickname || user?.email;
	const userInitials = profile?.nickname
		? profile.nickname.substring(0, 2).toUpperCase()
		: user?.email?.substring(0, 2).toUpperCase();

    // Navigation Links Config
    const navLinks = [
        { path: '/blog', label: 'Blog', icon: BookOpen },
    ];

	return (
		<>
			<header className="sticky top-0 z-40 w-full bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
				<div className="container mx-auto px-4 h-16 flex items-center justify-between max-w-7xl">
					<Link to="/" className="flex items-center gap-2 group">
						<div className="bg-gradient-to-tr from-blue-600 to-teal-500 p-2 rounded-lg text-white transform group-hover:scale-110 transition-transform duration-200 shadow-md">
							<Plane className="w-5 h-5" />
						</div>
						<span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-teal-600">
							{t('app.title')}
						</span>
					</Link>

					<nav className="flex items-center gap-2 md:gap-4">
                        {/* Desktop Navigation Links */}
                        <div className="hidden md:flex items-center mr-2">
                             {navLinks.map((link) => (
                                <Link 
                                    key={link.path} 
                                    to={link.path}
                                    className={cn(
                                        "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors",
                                        location.pathname.startsWith(link.path) 
                                            ? "bg-blue-50 text-blue-600" 
                                            : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                                    )}
                                >
                                    <link.icon className="w-4 h-4" />
                                    {link.label}
                                </Link>
                             ))}
                        </div>

						{/* Tutorial Button */}
						<Button
							variant="ghost"
							size="icon"
							className="rounded-full hover:bg-gray-100 text-gray-600 hidden sm:flex"
							onClick={() => setShowTutorial(true)}
							title={t('nav.tutorial')}
						>
							<HelpCircle className="w-5 h-5" />
						</Button>

						{/* Language Selector */}
                        {isBlogSection ? (
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={toggleBlogLanguage}
                                className="min-w-[40px] px-2 font-medium text-xs border-blue-200 text-blue-700 hover:bg-blue-50"
                                title="Switch Blog Language"
                            >
                                {blogLanguage === 'en' ? 'EN' : 'KO'}
                            </Button>
                        ) : (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="rounded-full hover:bg-gray-100 text-gray-600">
                                        <Globe className="w-5 h-5" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => changeLanguage('en')} className={language === 'en' ? 'bg-blue-50 font-medium' : ''}>
                                        🇺🇸 English
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('ko')} className={language === 'ko' ? 'bg-blue-50 font-medium' : ''}>
                                        🇰🇷 한국어
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('fr')} className={language === 'fr' ? 'bg-blue-50 font-medium' : ''}>
                                        🇫🇷 Français
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('de')} className={language === 'de' ? 'bg-blue-50 font-medium' : ''}>
                                        🇩🇪 Deutsch
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('es')} className={language === 'es' ? 'bg-blue-50 font-medium' : ''}>
                                        🇪🇸 Español
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('ja')} className={language === 'ja' ? 'bg-blue-50 font-medium' : ''}>
                                        🇯🇵 日本語
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('zh')} className={language === 'zh' ? 'bg-blue-50 font-medium' : ''}>
                                        🇨🇳 中文
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeLanguage('pt')} className={language === 'pt' ? 'bg-blue-50 font-medium' : ''}>
                                        🇵🇹 Português
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

						{user ? (
							<div className="flex items-center gap-3">
								<Link to="/wishlist">
									<Button variant="ghost" className="hidden md:flex gap-2 text-gray-600 hover:text-blue-600">
										<Heart className="w-4 h-4" />
										{t('nav.myPlan')}
									</Button>
								</Link>

								<DropdownMenu>
									<DropdownMenuTrigger asChild>
										<Button variant="ghost" className="relative h-10 w-10 rounded-full">
											<Avatar className="h-10 w-10 border-2 border-white shadow-sm ring-2 ring-gray-100 cursor-pointer hover:ring-blue-100 transition-all">
												<AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${avatarSeed}`} />
												<AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white font-medium">
													{userInitials}
												</AvatarFallback>
											</Avatar>
										</Button>
									</DropdownMenuTrigger>
									<DropdownMenuContent className="w-60" align="end" forceMount>
										<DropdownMenuLabel className="font-normal">
											<div className="flex flex-col space-y-1">
												<p className="text-sm font-medium leading-none truncate pr-2">{displayName}</p>
												<p className="text-xs leading-none text-muted-foreground truncate">
													{user.email}
												</p>
											</div>
										</DropdownMenuLabel>
										<DropdownMenuSeparator />
										<DropdownMenuItem onClick={() => setShowProfileDialog(true)} className="cursor-pointer">
											<Edit3 className="mr-2 h-4 w-4" />
											<span>{t('nav.editProfile')}</span>
										</DropdownMenuItem>
										<DropdownMenuItem onClick={() => navigate('/wishlist')} className="cursor-pointer">
											<Heart className="mr-2 h-4 w-4" />
											<span>{t('nav.myPlan')}</span>
										</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => navigate('/blog')} className="cursor-pointer md:hidden">
											<BookOpen className="mr-2 h-4 w-4" />
											<span>Blog</span>
										</DropdownMenuItem>
										<DropdownMenuItem onClick={() => setShowTutorial(true)} className="cursor-pointer">
											<HelpCircle className="mr-2 h-4 w-4" />
											<span>{t('nav.tutorial')}</span>
										</DropdownMenuItem>
										<DropdownMenuSeparator />
										<DropdownMenuItem onClick={handleSignOut} className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer">
											<LogOut className="mr-2 h-4 w-4" />
											<span>{t('nav.logout')}</span>
										</DropdownMenuItem>
									</DropdownMenuContent>
								</DropdownMenu>
							</div>
						) : (
							<motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
								<Button
									onClick={onAuthClick}
									className="bg-gray-900 text-white hover:bg-gray-800 shadow-lg hover:shadow-xl transition-all duration-300"
								>
									<User className="w-4 h-4 mr-2" />
									{t('nav.signIn')}
								</Button>
							</motion.div>
						)}
					</nav>
				</div>
			</header>

			<TutorialPopup isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
			<ProfileDialog isOpen={showProfileDialog} onClose={() => setShowProfileDialog(false)} />
		</>
	);
};

export default Header;