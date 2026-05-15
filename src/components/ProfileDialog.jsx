import React, { useState, useEffect } from 'react';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
	DialogDescription
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, AlertCircle, CalendarClock, User, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { differenceInDays, format, addDays } from 'date-fns';
import { useLanguage } from '@/contexts/LanguageContext';

// Pre-made avatar seeds
const AVATAR_SEEDS = [
	'Felix', 'Aneka', 'Willow', 'Bella', 'Bob',
	'Jack', 'Milo', 'Luna', 'Leo', 'Zoe',
	'Max', 'Sam', 'Mia', 'Rocky', 'Buddy'
];

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

const ProfileDialog = ({ isOpen, onClose }) => {
	const { user, profile, refreshProfile } = useAuth();
	const { toast } = useToast();
	const { t } = useLanguage();

	const [nickname, setNickname] = useState('');
	const [selectedAvatar, setSelectedAvatar] = useState('');
	const [isSaving, setIsSaving] = useState(false);
	const [validationError, setValidationError] = useState('');
	const [cooldownRemaining, setCooldownRemaining] = useState(null);

	useEffect(() => {
		if (isOpen) {
			setNickname(profile?.nickname || '');
			setSelectedAvatar(profile?.avatar_id || user?.email || 'default');
			setValidationError('');

			// Check cooldown
			if (profile?.nickname_last_updated_at) {
				const lastUpdate = new Date(profile.nickname_last_updated_at);
				const now = new Date();
				const diffTime = now - lastUpdate;

				if (diffTime < TWO_WEEKS_MS) {
					const daysRemaining = Math.ceil((TWO_WEEKS_MS - diffTime) / (1000 * 60 * 60 * 24));
					const nextUpdateDate = addDays(lastUpdate, 14);
					setCooldownRemaining({
						days: daysRemaining,
						date: format(nextUpdateDate, 'MMM d, yyyy')
					});
				} else {
					setCooldownRemaining(null);
				}
			} else {
				setCooldownRemaining(null);
			}
		}
	}, [isOpen, profile, user]);

	const handleNicknameChange = (e) => {
		const value = e.target.value;

		// Validation: English letters, numbers, spaces, max 20
		if (value.length > 20) {
			return;
		}

		// Regex for English alphanumeric and spaces only
		if (value && !/^[a-zA-Z0-9\s]*$/.test(value)) {
			setValidationError(t('profile.error.invalidChars'));
		} else {
			setValidationError('');
		}

		setNickname(value);
	};

	const handleSave = async () => {
		if (!user) return;

		// Final Validation
		if (validationError) return;
		if (nickname.trim().length === 0) {
			setValidationError(t('profile.error.empty'));
			return;
		}

		setIsSaving(true);

		try {
			const updates = {
				user_id: user.id, // Required for insert/update
				avatar_id: selectedAvatar,
				updated_at: new Date().toISOString()
			};

			// Only update nickname and timestamp if it actually changed
			const currentNickname = profile?.nickname || '';
			if (nickname.trim() !== currentNickname) {

				// Cooldown check again (double security)
				if (cooldownRemaining) {
					toast({
						title: t('profile.toast.cooldownActive'),
						description: t('profile.toast.cooldownActiveDesc').replace('{date}', cooldownRemaining.date),
						variant: "destructive"
					});
					setIsSaving(false);
					return;
				}

				updates.nickname = nickname.trim();
				updates.nickname_last_updated_at = new Date().toISOString();
			}

			// Check if user preferences record exists
			const { data: existing, error: fetchError } = await supabase
				.from('user_preferences')
				.select('id')
				.eq('user_id', user.id)
				.maybeSingle();

			if (fetchError) throw fetchError;

			let error;
			
			if (existing) {
				// Update existing record
				const { error: updateError } = await supabase
					.from('user_preferences')
					.update(updates)
					.eq('user_id', user.id);
				error = updateError;
			} else {
				// Insert new record (country/city will be null, which is now allowed)
				const { error: insertError } = await supabase
					.from('user_preferences')
					.insert(updates);
				error = insertError;
			}

			if (error) throw error;

			await refreshProfile();
			toast({
				title: t('profile.toast.updated'),
				description: t('profile.toast.updatedDesc')
			});
			onClose();

		} catch (err) {
			console.error("Profile update error:", err);
			toast({
				title: t('profile.toast.failed'),
				description: t('profile.toast.failedDesc'),
				variant: "destructive"
			});
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-md bg-white">
				<DialogHeader>
					<DialogTitle>{t('profile.title')}</DialogTitle>
					<DialogDescription>
						{t('profile.desc')}
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-6 py-4">
					{/* Avatar Selection */}
					<div className="space-y-3">
						<Label>{t('profile.chooseAvatar')}</Label>
						<div className="grid grid-cols-5 gap-2">
							{AVATAR_SEEDS.map((seed) => (
								<button
									key={seed}
									onClick={() => setSelectedAvatar(seed)}
									className={cn(
										"relative rounded-full p-1 transition-all hover:scale-110 focus:outline-none",
										selectedAvatar === seed ? "ring-2 ring-blue-600 ring-offset-2" : "ring-1 ring-gray-200"
									)}
								>
									<Avatar className="h-12 w-12">
										<AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} />
										<AvatarFallback>{seed[0]}</AvatarFallback>
									</Avatar>
									{selectedAvatar === seed && (
										<div className="absolute -bottom-1 -right-1 bg-blue-600 text-white rounded-full p-0.5">
											<Check className="w-3 h-3" />
										</div>
									)}
								</button>
							))}
						</div>
					</div>

					{/* Nickname Input */}
					<div className="space-y-3">
						<Label htmlFor="nickname">{t('profile.nickname')}</Label>

						{cooldownRemaining ? (
							<div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 flex items-start gap-2">
								<CalendarClock className="w-4 h-4 mt-0.5 shrink-0" />
								<div>
									<p className="font-medium">{t('profile.cooldownTitle')}</p>
									<p className="text-amber-700/80 text-xs mt-1">
										{t('profile.cooldownDesc').replace('{days}', cooldownRemaining.days).replace('{date}', cooldownRemaining.date)}
									</p>
									<div className="mt-2 font-semibold text-gray-700 bg-white/50 px-2 py-1 rounded inline-block">
										{profile?.nickname}
									</div>
								</div>
							</div>
						) : (
							<div className="space-y-1">
								<div className="relative">
									<Input
										id="nickname"
										value={nickname}
										onChange={handleNicknameChange}
										placeholder={t('profile.enterNickname')}
										maxLength={20}
										className={cn(
											validationError ? "border-red-300 focus-visible:ring-red-200" : ""
										)}
									/>
									<div className="absolute right-3 top-2.5 text-xs text-gray-400 pointer-events-none">
										{nickname.length}/20
									</div>
								</div>
								{validationError ? (
									<p className="text-xs text-red-500 flex items-center gap-1">
										<AlertCircle className="w-3 h-3" /> {validationError}
									</p>
								) : (
									<p className="text-xs text-gray-500">
										{t('profile.nicknameHelper')}
									</p>
								)}
								{/* Warning about cooldown */}
								<p className="text-[10px] text-orange-600 pt-1">
									{t('profile.cooldownWarning')}
								</p>
							</div>
						)}
					</div>
				</div>

				<DialogFooter>
					<Button variant="outline" onClick={onClose} disabled={isSaving}>{t('common.cancel')}</Button>
					<Button onClick={handleSave} disabled={isSaving || (!!validationError && !cooldownRemaining)}>
						{isSaving ? (
							<>
								<Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t('profile.saving')}
							</>
						) : (
							t('profile.saveChanges')
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default ProfileDialog;