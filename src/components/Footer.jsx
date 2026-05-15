import React from 'react';
import { Link } from 'react-router-dom';
import { Plane, Facebook, Twitter, Instagram, Linkedin, Mail } from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

const Footer = () => {
	const { t } = useLanguage();
	const currentYear = new Date().getFullYear();

	return (
		<footer className="bg-white border-t border-gray-100 pt-16 pb-8 mt-auto">
			<div className="container mx-auto px-4 max-w-7xl">
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
					{/* Brand Column */}
					<div className="space-y-4">
						<Link to="/" className="flex items-center gap-2 group w-fit">
							<div className="bg-gradient-to-tr from-blue-600 to-teal-500 p-2 rounded-lg text-white transform group-hover:scale-110 transition-transform duration-200 shadow-md">
								<Plane className="w-5 h-5" />
							</div>
							<span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-teal-600">
								MyTravelMate
							</span>
						</Link>
						<p className="text-gray-500 text-sm leading-relaxed">
							Your intelligent travel companion. Discover, plan, and experience the world's best destinations with personalized itineraries tailored just for you.
						</p>
						<div className="flex items-center gap-4 pt-2">
							<a href="#" className="text-gray-400 hover:text-blue-600 transition-colors bg-gray-50 p-2 rounded-full hover:bg-blue-50">
								<Facebook className="w-4 h-4" />
							</a>
							<a href="#" className="text-gray-400 hover:text-blue-400 transition-colors bg-gray-50 p-2 rounded-full hover:bg-blue-50">
								<Twitter className="w-4 h-4" />
							</a>
							<a href="#" className="text-gray-400 hover:text-pink-600 transition-colors bg-gray-50 p-2 rounded-full hover:bg-pink-50">
								<Instagram className="w-4 h-4" />
							</a>
							<a href="#" className="text-gray-400 hover:text-blue-700 transition-colors bg-gray-50 p-2 rounded-full hover:bg-blue-50">
								<Linkedin className="w-4 h-4" />
							</a>
						</div>
					</div>

					{/* Quick Links */}
					<div>
						<h3 className="font-bold text-gray-900 mb-6">Company</h3>
						<ul className="space-y-3 text-sm">
							<li>
								<Link to="/about" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									About Us
								</Link>
							</li>
							<li>
								<Link to="/contact" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Contact
								</Link>
							</li>
							<li>
								<Link to="/" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Explore Destinations
								</Link>
							</li>
							<li>
								<Link to="/wishlist" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									My Plans
								</Link>
							</li>
						</ul>
					</div>

					{/* Legal */}
					<div>
						<h3 className="font-bold text-gray-900 mb-6">Legal</h3>
						<ul className="space-y-3 text-sm">
							<li>
								<Link to="/privacy" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Privacy Policy
								</Link>
							</li>
							<li>
								<Link to="/terms" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Terms of Service
								</Link>
							</li>
							<li>
								<Link to="/refund" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Refund Policy
								</Link>
							</li>
							<li>
								<Link to="/cookies" className="text-gray-500 hover:text-blue-600 transition-colors inline-block">
									Cookies & Data Usage
								</Link>
							</li>
						</ul>
					</div>

					{/* Contact Info */}
					<div>
						<h3 className="font-bold text-gray-900 mb-6">Get in Touch</h3>
						<ul className="space-y-4 text-sm">
							<li className="flex items-start gap-3 text-gray-500">
								<Mail className="w-5 h-5 text-blue-600 shrink-0" />
								<span>pengpeng0346@gmail.com</span>
							</li>
						</ul>
					</div>
				</div>

				<div className="border-t border-gray-100 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-gray-400">
					<p>© {currentYear} MyTravelMate. All rights reserved.</p>
					<div className="flex gap-6">
						<Link to="/privacy" className="hover:text-gray-600">Privacy</Link>
						<Link to="/terms" className="hover:text-gray-600">Terms</Link>
						<Link to="/cookies" className="hover:text-gray-600">Cookies</Link>
					</div>
				</div>
			</div>
		</footer>
	);
};

export default Footer;