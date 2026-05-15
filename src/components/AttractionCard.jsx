import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Clock, MapPin, Star, Navigation, Heart, DollarSign, ExternalLink, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import MapModal from '@/components/MapModal';
import { useWishlist } from '@/contexts/WishlistContext';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { cn } from '@/lib/utils';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { useLanguage } from '@/contexts/LanguageContext';
import { useGooglePlacePhoto } from '@/hooks/useGooglePlacePhoto';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import CreatePlanDialog from '@/components/CreatePlanDialog';
import { useToast } from '@/components/ui/use-toast';

// Helper to format Google Place types - defined outside to be stable
const formatPlaceType = (type) => {
	if (!type) return '';
	return type
		.replace(/_/g, ' ')
		.replace(/\b\w/g, (char) => char.toUpperCase());
};

const AttractionCard = ({ attraction, index }) => {
	const [showMap, setShowMap] = useState(false);
	const [showCreatePlan, setShowCreatePlan] = useState(false);
	const [googleSummary, setGoogleSummary] = useState(null);
	const { isSaved, plans, addToWishlist, removeFromWishlist } = useWishlist();
	const { user } = useAuth();
	const { toast } = useToast();
	const { t } = useLanguage();
	const saved = isSaved(attraction.id);
	const saveCount = attraction.saveCount || 0;
	
	// Use the new hook for fetching photos consistently
	const photoUrl = useGooglePlacePhoto(attraction);

	useEffect(() => {
		let isMounted = true;

		// Reset summary when attraction changes to prevent stale data
		setGoogleSummary(null);

		const fetchGoogleDetails = async () => {
			// If no ID, we can't fetch anything.
			// This runs for ALL attractions regardless of type (Restaurant, Tourist Attraction, etc.)
			if (!attraction.id) return;

			try {
				const google = await loadGoogleMaps();
				const service = new google.maps.places.PlacesService(document.createElement('div'));

				// Skip if it looks like a static ID (e.g. paris-1) unless we want to do text search here too,
				// but googleSummary is mostly for "editorial summary" which comes from real Google Place IDs
				if (attraction.id.includes && (attraction.id.includes('-') && attraction.id.length < 15)) {
					return; 
				}

				service.getDetails(
					{
						placeId: attraction.id,
						fields: ['editorial_summary']
					},
					(place, status) => {
						if (
							isMounted &&
							status === google.maps.places.PlacesServiceStatus.OK &&
							place?.editorial_summary?.overview
						) {
							setGoogleSummary(place.editorial_summary.overview);
						}
					}
				);
			} catch (error) {
				console.error("Error fetching place details:", error);
			}
		};

		fetchGoogleDetails();

		return () => {
			isMounted = false;
		};
	}, [attraction.id]);

	const handleAddToPlan = (planId) => {
		addToWishlist(attraction, planId);
	};

	const handleRemoveFromPlan = async (e) => {
		e.preventDefault();
		e.stopPropagation();
		await removeFromWishlist(attraction.id);
	};

	const handleHeartClick = (e) => {
		if (!user) {
			e.preventDefault();
			e.stopPropagation();
			toast({
				title: "Sign in required",
				description: "Please sign in to save attractions to your plans.",
				variant: "destructive"
			});
		}
	};

	const handleMapClick = () => {
		const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(attraction.name)}&query_place_id=${attraction.id}`;
		window.open(url, '_blank');
	};

	const handleMoreInfoClick = () => {
		const url = `https://www.google.com/search?q=${encodeURIComponent(attraction.name + " " + attraction.location)}`;
		window.open(url, '_blank');
	};

	const renderPriceLevel = (level) => {
		if (typeof level === 'undefined' || level === null) return null;
		if (level === 0) return <span className="text-green-600 font-medium text-xs">Free</span>;

		return (
			<div className="flex text-gray-400" title={`Price Level: ${level}/4`}>
				{[...Array(4)].map((_, i) => (
					<DollarSign
						key={i}
						className={cn(
							"w-3 h-3 sm:w-3.5 sm:h-3.5",
							i < level ? "text-green-600 fill-green-600" : "text-gray-300"
						)}
					/>
				))}
			</div>
		);
	};

	// Determine tags to display
	const displayTags = useMemo(() => {
		const googleTypes = attraction.types
			? attraction.types
				.filter(t => !['point_of_interest', 'establishment', 'tourist_attraction'].includes(t))
				.slice(0, 2)
				.map(formatPlaceType)
			: [];

		const combinedTags = new Set([...googleTypes, ...(attraction.tags || [])]);
		return Array.from(combinedTags).slice(0, 3);
	}, [attraction.types, attraction.tags]);

	// Compute a smart description fallback
	// If Google's editorial summary is missing (common for smaller restaurants/shops),
	// we generate a helpful description instead of just showing the address.
	const displayDescription = useMemo(() => {
		if (googleSummary) return googleSummary;

		// Fallback: If no google summary, try to create a better description than just address
		if (attraction.types && attraction.types.length > 0) {
			// Filter out generic types to find something specific like "Italian Restaurant" or "Park"
			const interestingTypes = attraction.types
				.filter(t => !['point_of_interest', 'establishment', 'tourist_attraction', 'food'].includes(t));

			if (interestingTypes.length > 0) {
				const typeStr = formatPlaceType(interestingTypes[0]);
				const locationPart = attraction.location ? attraction.location.split(',')[0] : t('card.description.area');
				const ratingPart = attraction.rating && attraction.rating > 4.0 ? `${t('card.description.highlyRated')} ` : '';

				return t('card.description.template')
					.replace('{rating}', ratingPart)
					.replace('{type}', typeStr.toLowerCase())
					.replace('{location}', locationPart);
			}
		}

		// Final fallback: original description (which is often formatted_address in search results)
		return attraction.description;
	}, [googleSummary, attraction.description, attraction.types, attraction.location, attraction.rating, t]);

	return (
		<>
			<motion.div
				layout
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: index * 0.05 }}
				className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300 group border border-gray-100 transform hover:-translate-y-1 relative flex flex-col h-full w-full"
			>
				<div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
					{!user ? (
						<button
							onClick={handleHeartClick}
							className="p-2 rounded-full bg-white/90 backdrop-blur-sm shadow-md hover:scale-110 transition-transform duration-200 border border-gray-100 group/btn"
						>
							<Heart className="w-5 h-5 text-gray-400 group-hover/btn:text-red-400" />
						</button>
					) : saved ? (
						<button
							onClick={handleRemoveFromPlan}
							className="p-2 rounded-full bg-white/90 backdrop-blur-sm shadow-md hover:scale-110 transition-transform duration-200 border border-gray-100 group/btn"
							title="Remove from Travel Plan"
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
									title="Add to Travel Plan"
								>
									<Heart className="w-5 h-5 text-gray-400 group-hover/btn:text-red-400 transition-colors duration-300" />
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="start" className="w-56">
								<DropdownMenuLabel>Save to Plan</DropdownMenuLabel>
								<DropdownMenuSeparator />
								{plans.length > 0 ? (
									plans.map(plan => (
										<DropdownMenuItem key={plan.id} onClick={() => handleAddToPlan(plan.id)}>
											<span>{plan.title}</span>
										</DropdownMenuItem>
									))
								) : (
									<div className="px-2 py-2 text-xs text-gray-500 text-center">
										No plans created yet
									</div>
								)}
								<DropdownMenuSeparator />
								<DropdownMenuItem onSelect={() => setShowCreatePlan(true)} className="text-blue-600 font-medium cursor-pointer">
									<Plus className="mr-2 h-4 w-4" />
									Create New Plan
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					)}

					{saveCount > 0 && (
						<span className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full text-xs font-bold text-gray-700 shadow-md border border-gray-100 flex items-center gap-1">
							<Heart className="w-3 h-3 fill-gray-400 text-gray-400" />
							{saveCount}
						</span>
					)}
				</div>

				<div className="relative h-48 sm:h-52 overflow-hidden flex-shrink-0">
					<img
						alt={attraction.name}
						className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-in-out"
						src={photoUrl}
					/>
					<div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 sm:px-3.5 sm:py-1.5 rounded-full flex items-center gap-1.5 shadow-md border border-gray-200">
						<Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-yellow-400 text-yellow-400" />
						<span className="font-semibold text-xs sm:text-sm text-gray-800">{attraction.rating}</span>
					</div>
				</div>

				<div className="p-4 sm:p-5 space-y-3 flex flex-col flex-grow">
					<div className="flex justify-between items-start gap-2">
						<h3 className="text-lg sm:text-xl font-bold text-gray-900 line-clamp-1 mb-1 flex-grow leading-tight">
							{attraction.name}
						</h3>
						{(attraction.priceLevel !== undefined && attraction.priceLevel !== null) && (
							<div className="mt-1 flex-shrink-0">
								{renderPriceLevel(attraction.priceLevel)}
							</div>
						)}
					</div>

					<p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">
						{displayDescription}
					</p>

					<div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-gray-500 pt-1">
						<div className="flex items-center gap-1.5 flex-shrink-0">
							<Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500" />
							<span>{attraction.travelTime}</span>
						</div>
						<div className="flex items-center gap-1.5 min-w-0">
							<MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500 flex-shrink-0" />
							<span className="line-clamp-1">{attraction.location}</span>
						</div>
					</div>

					<div className="flex flex-wrap gap-1 pt-2">
						{displayTags.map((tag, i) => (
							<span
								key={i}
								className="bg-blue-50 text-blue-700 px-2 py-0.5 h-auto min-h-[1.25rem] flex items-center rounded-full text-[10px] sm:text-xs font-medium border border-blue-100 whitespace-nowrap"
							>
								{tag}
							</span>
						))}
					</div>

					<div className="mt-auto pt-4 flex flex-row gap-3">
						<Button
							onClick={handleMapClick}
							className="flex-1 bg-gradient-to-r from-teal-500 to-green-600 hover:from-teal-600 hover:to-green-700 text-white font-semibold py-2 sm:py-2.5 rounded-lg transition-all duration-300 transform hover:scale-[1.01] shadow-md hover:shadow-lg text-xs sm:text-sm h-9 sm:h-10"
						>
							<Navigation className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
							Map
						</Button>
						<Button
							variant="outline"
							onClick={handleMoreInfoClick}
							className="flex-1 border-blue-200 hover:bg-blue-50 text-blue-700 hover:text-blue-800 font-semibold py-2 sm:py-2.5 rounded-lg transition-all duration-300 hover:shadow-sm text-xs sm:text-sm h-9 sm:h-10"
						>
							<ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 sm:mr-2" />
							More Info
						</Button>
					</div>
				</div>
			</motion.div>

			<MapModal
				isOpen={showMap}
				onClose={() => setShowMap(false)}
				attraction={attraction}
			/>

			<CreatePlanDialog
				open={showCreatePlan}
				onOpenChange={setShowCreatePlan}
			/>
		</>
	);
};

export default AttractionCard;