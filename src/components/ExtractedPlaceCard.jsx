import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from "@/components/ui/button";
import { Star, MapPin, Plus, Copy, Navigation, ExternalLink, Heart } from 'lucide-react';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CreatePlanDialog from '@/components/CreatePlanDialog';
import { useLanguage } from '@/contexts/LanguageContext';

const ExtractedPlaceCard = ({ place, index = 0 }) => {
	const { isSaved, addToWishlist, removeFromWishlist, plans } = useWishlist();
	const { user } = useAuth();
	const { toast } = useToast();
	const { t } = useLanguage();
	const [showCreatePlan, setShowCreatePlan] = useState(false);

	const saved = isSaved(place.id);

	const handleCopyCoordinates = () => {
		const coords = `${place.coordinates.lat}, ${place.coordinates.lng}`;
		navigator.clipboard.writeText(coords);
		toast({
			description: "Coordinates copied to clipboard",
		});
	};

	const handleAddToPlan = (planId) => {
		addToWishlist(place, planId);
	};

	const handleHeartClick = (e) => {
		if (!user) {
			e.preventDefault();
			e.stopPropagation();
			toast({
				title: t('toast.guestView'),
				description: t('toast.guestViewDesc'),
				variant: "destructive"
			});
		}
	};

	const handleMapClick = () => {
		const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}&query_place_id=${place.id}`;
		window.open(url, '_blank');
	};

	const handleMoreInfoClick = () => {
		const url = `https://www.google.com/search?q=${encodeURIComponent(place.name + " " + place.location)}`;
		window.open(url, '_blank');
	};

	return (
		<>
			<motion.div
				layout
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: index * 0.05 }}
				className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 group border border-gray-100 transform hover:-translate-y-1 relative flex flex-col h-full w-full"
			>
				<div className="absolute top-3 left-3 z-10">
					{!user ? (
						<button
							onClick={handleHeartClick}
							className="p-2 rounded-full bg-white/90 backdrop-blur-sm shadow-md hover:scale-110 transition-transform duration-200 border border-gray-100 group/btn"
						>
							<Heart className="w-5 h-5 text-gray-400 group-hover/btn:text-red-400" />
						</button>
					) : saved ? (
						<button
							onClick={() => removeFromWishlist(place.id)}
							className="p-2 rounded-full bg-white/90 backdrop-blur-sm shadow-md hover:scale-110 transition-transform duration-200 border border-gray-100 group/btn"
							title={t('card.removeFromPlan')}
						>
							<Heart
								className="w-5 h-5 transition-colors duration-300 fill-red-500 text-red-500"
							/>
						</button>
					) : (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<button
									className="p-2 rounded-full bg-white/90 backdrop-blur-sm shadow-md hover:scale-110 transition-transform duration-200 border border-gray-100 group/btn"
									title={t('card.addToPlan')}
								>
									<Heart className="w-5 h-5 text-gray-400 group-hover/btn:text-red-400 transition-colors duration-300" />
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-56">
								<DropdownMenuLabel>{t('card.saveToPlan')}</DropdownMenuLabel>
								<DropdownMenuSeparator />
								{plans.length > 0 ? (
									plans.map(plan => (
										<DropdownMenuItem key={plan.id} onClick={() => handleAddToPlan(plan.id)}>
											<span>{plan.title}</span>
										</DropdownMenuItem>
									))
								) : (
									<div className="px-2 py-2 text-xs text-gray-500 text-center">
										{t('card.noPlans')}
									</div>
								)}
								<DropdownMenuSeparator />
								<DropdownMenuItem onSelect={() => setShowCreatePlan(true)} className="text-blue-600 font-medium cursor-pointer">
									<Plus className="mr-2 h-4 w-4" />
									{t('card.createNewPlan')}
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					)}
				</div>

				<div className="relative h-48 sm:h-52 overflow-hidden flex-shrink-0 bg-gray-100 flex items-center justify-center">
					{place.photoUrl ? (
						<img
							src={place.photoUrl}
							alt={place.name}
							className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
						/>
					) : (
						<MapPin className="w-16 h-16 text-gray-300" />
					)}

					{place.rating > 0 && (
						<div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full flex items-center gap-1.5 shadow-md border border-gray-200">
							<Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-400 text-yellow-400" />
							<span className="font-semibold text-xs sm:text-sm text-gray-800">{place.rating}</span>
						</div>
					)}
				</div>

				<div className="p-4 sm:p-5 space-y-3 flex flex-col flex-grow">
					<div className="flex justify-between items-start gap-2">
						<h3 className="text-lg sm:text-xl font-bold text-gray-900 line-clamp-1 mb-1 flex-grow leading-tight">
							{place.name}
						</h3>
					</div>

					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-500 pt-1">
						<div className="flex items-center gap-1.5 min-w-0 w-full">
							<MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500 flex-shrink-0" />
							<span className="line-clamp-2">{place.location}</span>
						</div>
					</div>

					<div className="flex flex-wrap gap-1 pt-2">
						{place.types && place.types.slice(0, 3).map((type, i) => (
							<span
								key={i}
								className="bg-blue-50 text-blue-700 px-2 py-0.5 h-auto min-h-[1.25rem] flex items-center rounded-full text-[10px] sm:text-xs font-medium border border-blue-100 whitespace-nowrap capitalize"
							>
								{type.replace(/_/g, ' ')}
							</span>
						))}
					</div>

					{/* Coordinates Section */}
					<div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100 mt-2">
						<div className="flex items-center justify-between mb-1.5">
							<span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t('card.coordinates')}</span>
							<button
								className="text-slate-400 hover:text-blue-600 transition-colors"
								onClick={handleCopyCoordinates}
								title="Copy coordinates"
							>
								<Copy className="h-3 w-3" />
							</button>
						</div>
						<div className="flex gap-4 text-xs font-mono text-slate-600">
							<div>
								<span className="text-slate-400 mr-1">LAT</span>
								<span>{place.coordinates.lat.toFixed(5)}</span>
							</div>
							<div>
								<span className="text-slate-400 mr-1">LNG</span>
								<span>{place.coordinates.lng.toFixed(5)}</span>
							</div>
						</div>
					</div>

					<div className="mt-auto pt-4 flex flex-row gap-3">
						<Button
							onClick={handleMapClick}
							className="flex-1 bg-gradient-to-r from-teal-500 to-green-600 hover:from-teal-600 hover:to-green-700 text-white font-semibold py-2 sm:py-2.5 rounded-lg transition-all duration-300 transform hover:scale-[1.01] shadow-md hover:shadow-lg text-xs sm:text-sm h-9 sm:h-10"
						>
							<Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
							{t('card.map')}
						</Button>
						<Button
							variant="outline"
							onClick={handleMoreInfoClick}
							className="flex-1 border-blue-200 hover:bg-blue-50 text-blue-700 hover:text-blue-800 font-semibold py-2 sm:py-2.5 rounded-lg transition-all duration-300 hover:shadow-sm text-xs sm:text-sm h-9 sm:h-10"
						>
							<ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
							{t('results.moreInfo')}
						</Button>
					</div>
				</div>
			</motion.div>

			<CreatePlanDialog
				open={showCreatePlan}
				onOpenChange={setShowCreatePlan}
			/>
		</>
	);
};

export default ExtractedPlaceCard;