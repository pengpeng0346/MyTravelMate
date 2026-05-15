import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mail, Lock, User } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

const AuthModal = ({ isOpen, onClose }) => {
	const { signIn, signUp } = useAuth();
	const { toast } = useToast();
	const { t } = useLanguage();
	const [isSignUp, setIsSignUp] = useState(false);
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [isLoading, setIsLoading] = useState(false);

	const handleSubmit = async (e) => {
		e.preventDefault();

		if (isLoading) return;

		setIsLoading(true);

		try {
			const { error } = isSignUp
				? await signUp(email, password)
				: await signIn(email, password);

			if (!error) {
				if (isSignUp) {
					toast({
						title: t("auth.verifyEmailTitle"),
						description: t("auth.verifyEmailDesc"),
						duration: 10000,
					});
				} else {
					toast({
						title: t("auth.signedIn"),
						description: t("auth.signedInDesc"),
					});
				}

				// Reset form
				setEmail('');
				setPassword('');

				// Close modal
				onClose();
			}
		} catch (error) {
			console.error('Auth error:', error);
			toast({
				title: t('common.error'),
				description: error.message || "An unexpected error occurred",
				variant: "destructive"
			});
		} finally {
			setIsLoading(false);
		}
	};

	// Reset state when modal opens/closes
	React.useEffect(() => {
		if (!isOpen) {
			setIsLoading(false);
		}
	}, [isOpen]);

	if (!isOpen) return null;

	return (
		<AnimatePresence>
			{isOpen && (
				<div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-white/80 backdrop-blur-sm"
						onClick={onClose}
					/>

					<motion.div
						initial={{ opacity: 0, scale: 0.95, y: 20 }}
						animate={{ opacity: 1, scale: 1, y: 0 }}
						exit={{ opacity: 0, scale: 0.95, y: 20 }}
						transition={{ duration: 0.2 }}
						className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl z-50 p-6 overflow-hidden"
					>
						<div className="flex items-center justify-between mb-6">
							<h2 className="text-2xl font-bold text-gray-900">
								{isSignUp ? t('auth.createAccountTitle') : t('auth.welcomeBackTitle')}
							</h2>
							<Button
								onClick={onClose}
								variant="ghost"
								size="icon"
								className="rounded-full hover:bg-gray-100"
							>
								<X className="w-5 h-5 text-gray-500" />
							</Button>
						</div>

						<form onSubmit={handleSubmit} className="space-y-5">
							<div className="space-y-2">
								<Label htmlFor="email" className="flex items-center gap-2 text-gray-700">
									<Mail className="w-4 h-4 text-gray-500" />
									{t('auth.email')}
								</Label>
								<input
									id="email"
									type="email"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									placeholder={t('auth.emailPlaceholder')}
									className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none bg-gray-50 hover:bg-white"
									required
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor="password" className="flex items-center gap-2 text-gray-700">
									<Lock className="w-4 h-4 text-gray-500" />
									{t('auth.password')}
								</Label>
								<input
									id="password"
									type="password"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									placeholder={t('auth.passwordPlaceholder')}
									className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none bg-gray-50 hover:bg-white"
									required
									minLength={6}
								/>
							</div>

							<Button
								type="submit"
								disabled={isLoading}
								className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold py-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300"
							>
								{isLoading ? (
									<div className="flex items-center justify-center gap-2">
										<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
										{isSignUp ? t('auth.creating') : t('auth.signingIn')}
									</div>
								) : (
									<div className="flex items-center justify-center gap-2">
										<User className="w-5 h-5" />
										{isSignUp ? t('auth.signUp') : t('auth.signIn')}
									</div>
								)}
							</Button>
						</form>

						<div className="mt-6 pt-4 border-t border-gray-100 text-center">
							<p className="text-gray-500 text-sm mb-2">
								{isSignUp ? t('auth.alreadyHaveAccount') : t('auth.dontHaveAccount')}
							</p>
							<button
								type="button"
								onClick={() => setIsSignUp(!isSignUp)}
								className="text-blue-600 hover:text-blue-700 font-semibold text-sm transition-colors hover:underline"
							>
								{isSignUp ? t('auth.signIn') : t('auth.createAccountTitle')}
							</button>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
};

export default AuthModal;