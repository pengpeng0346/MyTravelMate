import React, { useState, useEffect } from 'react';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
	DialogDescription
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from "@/components/ui/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Calendar, AlertCircle, CheckCircle2 } from 'lucide-react';
import { format, addWeeks, isAfter, differenceInDays } from 'date-fns';
import { cn } from '@/lib/utils';

// Pre-made avatars list (using DiceBear for variety)
const PREMADE_AVATARS = [
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Simba",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Coco",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Willow",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Jack",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Milo",
	"https://api.dicebear.com/7.x/avataaars/svg?seed=Luna"
];

const AccountSettingsModal = ({ isOpen, onClose }) => {
	const { user } = useAuth();
	const { toast } = useToast();

	const [nickname, setNickname] = useState('');
	const [selectedAvatar, setSelectedAvatar] = useState('');
	const [lastUpdated, setLastUpdated] = useState(null);
	const [isLoading, setIsLoading] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [error, setError] = useState('');

	// Initial Data Load
	useEffect(() => {
		if (isOpen && user) {
			loadUserData();
		}
	}, [isOpen, user]);

	const loadUserData = async () => {
		setIsLoading(true);
		try {
			const { data, error } = await supabase
				.from('user_preferences')
				.select('nickname, avatar_url, nickname_last_updated')
				.eq('user_id', user.id)
				.maybeSingle();

			if (error) throw error;

			if (data) {
				setNickname(data.nickname || '');
				// If user hasn't set an avatar yet, default to their email seed
				setSelectedAvatar(data.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`);
				setLastUpdated(data.nickname_last_updated);
			} else {
				// If no preferences exist at all yet (should be rare due to AuthContext ensure)
				setSelectedAvatar(`https://api.dicebear.com/7.x/avataaars/svg?seed=${user.email}`);
			}
		} catch (err) {
			console.error("Error loading profile:", err);
			toast({
				title: "Error",
				description: "Failed to load profile data.",
				variant: "destructive"
			});
		} finally {
			setIsLoading(false);
		}
	};

	// Validation Logic
	const canUpdateNickname = () => {
		if (!lastUpdated) return true;
		const cooldownEnd = addWeeks(new Date(lastUpdated), 2);
		return isAfter(new Date(), cooldownEnd);
	};

	const daysRemaining = () => {
		if (!lastUpdated) return 0;
		const cooldownEnd = addWeeks(new Date(lastUpdated), 2);
		const today = new Date();
		if (isAfter(today, cooldownEnd)) return 0;
		return differenceInDays(cooldownEnd, today) + 1; // +1 to be safe/conservative
	};

	const handleNicknameChange = (e) => {
		const val = e.target.value;
		// Allow only English letters, numbers, spaces, and basic punctuation
		if (!/^[a-zA-Z0-9\s._-]*$/.test(val)) {
			return;
		}
		setNickname(val);

		if (val.length > 20) {
			setError("Nickname cannot exceed 20 characters.");
		} else {
			setError("");
		}
	};

	const handleSave = async () => {
		if (nickname.length > 20) {
			setError("Nickname is too long.");
			return;
		}

		setIsSaving(true);
		try {
			const updates = {
				avatar_url: selectedAvatar,
				updated_at: new Date().toISOString()
			};

			// Only include nickname in update if it actually changed
			const { data: currentData } = await supabase
				.from('user_preferences')
				.select('nickname')
				.eq('user_id', user.id)
				.single();

			const isNicknameChanged = currentData?.nickname !== nickname;

			if (isNicknameChanged) {
				if (!canUpdateNickname()) {
					throw new Error(`You can change your nickname again in ${daysRemaining()} days.`);
				}
				if (nickname.trim()) {
					updates.nickname = nickname.trim();
					updates.nickname_last_updated = new Date().toISOString();
				}
			}

			const { error } = await supabase
				.from('user_preferences')
				.update(updates)
				.eq('user_id', user.id);

			if (error) throw error;

			toast({
				title: "Profile Updated",
				description: "Your account settings have been saved successfully."
			});
			onClose();
		} catch (err) {
			console.error("Save error:", err);
			toast({
				title: "Update Failed",
				description: err.message || "Could not save profile changes.",
				variant: "destructive"
			});
		} finally {
			setIsSaving(false);
		}
	};

	const isCooldownActive = !canUpdateNickname();

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-[500px] bg-white">
				<DialogHeader>
					<DialogTitle>Account Settings</DialogTitle>
					<DialogDescription>
						Update your profile picture and nickname.
					</DialogDescription>
				</DialogHeader>

				{isLoading ? (
					<div className="flex items-center justify-center py-8">
						<Loader2 className="w-8 h-8 animate-spin text-blue-600" />
					</div>
				) : (
					<div className="grid gap-6 py-4">
						{/* Avatar Section */}
						<div className="space-y-4">
							<Label className="text-base font-medium">Choose Avatar</Label>
							<div className="flex justify-center mb-4">
								<Avatar className="w-24 h-24 ring-4 ring-blue-100 shadow-lg">
									<AvatarImage src={selectedAvatar} />
									<AvatarFallback>You</AvatarFallback>
								</Avatar>
							</div>
							<div className="grid grid-cols-4 gap-3">
								{PREMADE_AVATARS.map((url, idx) => (
									<button
										key={idx}
										onClick={() => setSelectedAvatar(url)}
										className={cn(
											"relative rounded-full overflow-hidden aspect-square border-2 transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2",
											selectedAvatar === url ? "border-blue-600 ring-2 ring-blue-100" : "border-transparent hover:border-gray-200"
										)}
									>
										<img src={url} alt={`Avatar option ${idx + 1}`} className="w-full h-full object-cover" />
										{selectedAvatar === url && (
											<div className="absolute inset-0 bg-black/10 flex items-center justify-center">
												<CheckCircle2 className="w-6 h-6 text-blue-600 bg-white rounded-full p-0.5" />
											</div>
										)}
									</button>
								))}
							</div>
						</div>

						<div className="h-[1px] bg-gray-100" />

						{/* Nickname Section */}
						<div className="space-y-3">
							<Label htmlFor="nickname" className="text-base font-medium">Nickname</Label>
							<div className="relative">
								<Input
									id="nickname"
									value={nickname}
									onChange={handleNicknameChange}
									placeholder="Enter nickname (English only)"
									maxLength={20}
									className={cn(
										error ? "border-red-300 focus-visible:ring-red-200" : ""
									)}
									disabled={isCooldownActive && nickname !== ''}
								/>
								<div className="text-xs text-gray-500 mt-1 flex justify-between">
									<span>{nickname.length}/20 characters</span>
									<span>English letters & numbers only</span>
								</div>
							</div>

							{error && (
								<p className="text-sm text-red-500 flex items-center gap-1">
									<AlertCircle className="w-3 h-3" /> {error}
								</p>
							)}

							{isCooldownActive && (
								<div className="bg-orange-50 text-orange-700 text-sm p-3 rounded-md border border-orange-200 flex items-start gap-2">
									<Calendar className="w-4 h-4 mt-0.5 shrink-0" />
									<div>
										<p className="font-semibold mb-0.5">Cooldown Active</p>
										<p className="text-xs opacity-90">
											You changed your nickname recently. You can change it again in <strong>{daysRemaining()} days</strong>.
										</p>
									</div>
								</div>
							)}
						</div>
					</div>
				)}

				<DialogFooter>
					<Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
					<Button onClick={handleSave} disabled={isSaving || isLoading || (!!error)}>
						{isSaving ? (
							<>
								<Loader2 className="w-4 h-4 mr-2 animate-spin" /> Saving...
							</>
						) : "Save Changes"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default AccountSettingsModal;