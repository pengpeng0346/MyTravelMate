import React, { useEffect, useState } from 'react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	DialogFooter
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useItinerarySharing } from '@/hooks/useItinerarySharing';
import { Share2, Copy, Check, X, Users, Globe, Loader2, Link as LinkIcon } from 'lucide-react';
import { useToast } from "@/components/ui/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { useLanguage } from '@/contexts/LanguageContext';

const ShareItineraryDialog = ({ plan, trigger }) => {
	const [isOpen, setIsOpen] = useState(false);
	const [copied, setCopied] = useState(false);
	const { toast } = useToast();
    const { t } = useLanguage();

	const {
		loading,
		sharedItinerary,
		requests,
		fetchSharedItinerary,
		generateShareLink,
		updateRequestStatus
	} = useItinerarySharing(plan.id);

	useEffect(() => {
		if (isOpen) {
			fetchSharedItinerary();
		}
	}, [isOpen, fetchSharedItinerary]);

	const handleCopy = () => {
		if (!sharedItinerary) return;
		const url = `${window.location.origin}/share/${sharedItinerary.share_token}`;
		navigator.clipboard.writeText(url);
		setCopied(true);
		toast({
			title: t('common.copied'),
			description: t('common.copiedDesc')
		});
		setTimeout(() => setCopied(false), 2000);
	};

	const shareUrl = sharedItinerary
		? `${window.location.origin}/share/${sharedItinerary.share_token}`
		: '';

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger asChild>
				{trigger || (
					<Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full">
						<Share2 className="w-4 h-4" />
					</Button>
				)}
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						<Share2 className="w-5 h-5 text-blue-600" />
						{t('share.title')}
					</DialogTitle>
					<DialogDescription>
						{t('share.desc')} <span className="font-semibold text-gray-900">{plan.title}</span>.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-6 py-4">
					{!sharedItinerary ? (
						<div className="flex flex-col items-center justify-center p-6 bg-gray-50 rounded-xl border border-dashed border-gray-200">
							<Globe className="w-12 h-12 text-gray-300 mb-3" />
							<p className="text-sm text-gray-500 text-center mb-4">
								{t('share.private')}
							</p>
							<Button
								onClick={generateShareLink}
								disabled={loading}
								className="bg-blue-600 hover:bg-blue-700 text-white"
							>
								{loading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
								{t('share.generateLink')}
							</Button>
						</div>
					) : (
						<div className="space-y-6">
							<div className="space-y-4">
								<div className="space-y-2">
									<Label className="text-sm font-medium text-gray-700">{t('share.appLink')}</Label>
									<div className="flex items-center gap-2">
										<div className="relative flex-1">
											<LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
											<Input
												readOnly
												value={shareUrl}
												className="pl-9 bg-gray-50 text-gray-600 font-mono text-xs"
											/>
										</div>
										<Button
											size="icon"
											variant="outline"
											onClick={handleCopy}
											className={copied ? "text-green-600 border-green-200 bg-green-50" : ""}
										>
											{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
										</Button>
									</div>
									<p className="text-[11px] text-gray-400">{t('share.appLinkDesc')}</p>
								</div>
							</div>

							<div className="space-y-3 pt-4 border-t border-gray-100">
								<div className="flex items-center justify-between">
									<Label className="text-sm font-medium text-gray-700 flex items-center gap-2">
										<Users className="w-4 h-4" />
										{t('share.pendingRequests')}
										{requests.length > 0 && (
											<span className="bg-orange-100 text-orange-700 text-[10px] px-2 py-0.5 rounded-full font-bold">
												{requests.length}
											</span>
										)}
									</Label>
								</div>

								<div className="bg-white border rounded-lg divide-y max-h-[150px] overflow-y-auto">
									<AnimatePresence>
										{requests.length > 0 ? (
											requests.map((req) => (
												<motion.div
													key={req.id}
													initial={{ opacity: 0, height: 0 }}
													animate={{ opacity: 1, height: "auto" }}
													exit={{ opacity: 0, height: 0 }}
													className="p-3 flex items-center justify-between"
												>
													<div className="flex flex-col">
														<span className="text-sm font-medium text-gray-900">{t('share.userRequest')}</span>
														<span className="text-xs text-gray-500">
															{new Date(req.created_at).toLocaleDateString()}
														</span>
													</div>
													<div className="flex items-center gap-2">
														<Button
															size="sm"
															variant="ghost"
															className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-full"
															onClick={() => updateRequestStatus(req.id, 'denied')}
															disabled={loading}
														>
															<X className="w-4 h-4" />
														</Button>
														<Button
															size="sm"
															className="h-8 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full text-xs"
															onClick={() => updateRequestStatus(req.id, 'approved')}
															disabled={loading}
														>
															{t('share.approve')}
														</Button>
													</div>
												</motion.div>
											))
										) : (
											<div className="p-4 text-center text-gray-500 text-xs">
												{t('share.noRequests')}
											</div>
										)}
									</AnimatePresence>
								</div>
							</div>
						</div>
					)}
				</div>

				<DialogFooter className="sm:justify-start">
					<Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>
						{t('common.close')}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default ShareItineraryDialog;