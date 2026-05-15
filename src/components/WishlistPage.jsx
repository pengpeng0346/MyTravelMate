import React, { useState, useRef, useEffect } from 'react';
import { MapPin, Search, Trash2, Plus, Calendar, MoreVertical, CalendarDays, FileText, Plane, ArrowRight, Eye, FileImage as ImageIcon, Home, Loader2, X, Share2, FileDown, Info, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
	CardDescription
} from '@/components/ui/card';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
} from "@/components/ui/dialog";
import { useWishlist } from '@/contexts/WishlistContext';
import { useNavigate } from 'react-router-dom';
import CreatePlanDialog from './CreatePlanDialog';
import CreateItineraryDialog from './CreateItineraryDialog';
import EditItineraryDialog from './EditItineraryDialog';
import ShareItineraryDialog from './ShareItineraryDialog';
import { Helmet } from 'react-helmet';
import { motion, AnimatePresence } from 'framer-motion';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import AttractionCard from '@/components/AttractionCard';
import { useToast } from '@/components/ui/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';
import { generateItineraryPDF } from '@/lib/pdfGenerator';
import { useGooglePlacePhoto } from '@/hooks/useGooglePlacePhoto';

// Custom hook to handle touch interactions vs scrolling
const useTouchActions = (onTap, threshold = 10) => {
    const startRef = useRef(null);
    const isScrollingRef = useRef(false);

    const handleTouchStart = (e) => {
        startRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        isScrollingRef.current = false;
    };

    const handleTouchMove = (e) => {
        if (!startRef.current) return;
        const currentX = e.touches[0].clientX;
        const currentY = e.touches[0].clientY;
        const diffX = Math.abs(currentX - startRef.current.x);
        const diffY = Math.abs(currentY - startRef.current.y);

        // If movement exceeds threshold, mark as scrolling/drag
        // This allows horizontal/vertical scrolling to occur naturally
        // while preventing the 'tap' action at the end
        if (diffX > threshold || diffY > threshold) {
            isScrollingRef.current = true;
        }
    };

    const handleTouchEnd = (e) => {
        if (!isScrollingRef.current && startRef.current) {
            // Only trigger tap if minimal movement occurred
            if (onTap) onTap(e);
        }
        // Reset state
        startRef.current = null;
        isScrollingRef.current = false;
    };

    return {
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd
    };
};

// Subcomponent to handle individual place items in the modal with image fetching
const SavedPlaceItem = ({ item, viewingPlan, removeFromWishlist }) => {
    const photoUrl = useGooglePlacePhoto(item);

    // Handler for intended tap (not scroll)
    const handleCardTap = (e) => {
        // Placeholder for future navigation logic or expanding details
        // console.log("Valid tap on card:", item.place_name);
    };

    // Attach touch logic
    const touchHandlers = useTouchActions(handleCardTap);

    return (
        <div
            className="group bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 flex overflow-hidden h-20 md:h-24 relative select-none"
            {...touchHandlers}
        >
            <div className="w-20 md:w-24 h-full relative flex-shrink-0 bg-gray-100">
                <img
                    src={photoUrl}
                    alt={item.place_name}
                    className="w-full h-full object-cover"
                />
            </div>
            <div className="flex-1 p-2 md:p-3 flex flex-col justify-center min-w-0">
                <h4 className="font-semibold text-gray-900 truncate pr-4 text-sm md:text-base" title={item.place_name}>
                    {item.place_name}
                </h4>
                <p className="text-xs text-gray-500 mb-0.5 md:mb-1 flex items-center gap-1">
                    {item.category || 'Attraction'}
                </p>
                <div className="flex items-center gap-1 text-[10px] md:text-xs text-gray-400 truncate">
                    <MapPin className="w-3 h-3" />
                    {item.location || viewingPlan?.city}
                </div>
            </div>
            <div className="pr-1 md:pr-2 flex flex-col justify-center relative z-10">
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                        e.stopPropagation(); // Prevent bubbling to card tap handler
                        removeFromWishlist(item.id);
                    }}
                    className="h-7 w-7 md:h-8 md:w-8 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                    title="Remove from plan"
                >
                    <Trash2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </Button>
            </div>
        </div>
    );
};

const WishlistPage = () => {
	const navigate = useNavigate();
	const {
		plans,
		wishlist,
		deletePlan,
		removeFromWishlist,
		itineraries
	} = useWishlist();
	const { toast } = useToast();
	const { t } = useLanguage();

	const [searchTerm, setSearchTerm] = useState('');
	const [viewingPlan, setViewingPlan] = useState(null); // State for the "View Places" modal

	// Search States
	const [isSearching, setIsSearching] = useState(false);
	const [searchResults, setSearchResults] = useState([]);
	const [hasSearched, setHasSearched] = useState(false);
	const placesServiceRef = useRef(null);
	const mapDivRef = useRef(null);

    // Download state
    const [downloadingPlanId, setDownloadingPlanId] = useState(null);

	// Info Section State
	const [showInfo, setShowInfo] = useState(true);

	useEffect(() => {
		const savedState = localStorage.getItem('wishlist_info_expanded');
		if (savedState !== null) {
			setShowInfo(JSON.parse(savedState));
		}
	}, []);

	const toggleInfo = () => {
		const newState = !showInfo;
		setShowInfo(newState);
		localStorage.setItem('wishlist_info_expanded', JSON.stringify(newState));
	};

	// Filter Logic for Plans (Local)
	const filteredPlans = plans.filter(plan =>
		plan.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
		plan.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
		plan.country?.toLowerCase().includes(searchTerm.toLowerCase())
	);

	// Get places for the currently viewing plan
	const selectedPlanPlaces = viewingPlan
		? wishlist.filter(item => item.plan_id === viewingPlan.id)
		: [];

	const handleSearchPlaces = async () => {
		if (!searchTerm.trim()) return;

		setIsSearching(true);
		setHasSearched(true);
		setSearchResults([]);

		try {
			const google = await loadGoogleMaps();

			if (!placesServiceRef.current) {
				// Create a dummy div for the service if it doesn't exist
				if (!mapDivRef.current) {
					mapDivRef.current = document.createElement('div');
				}
				const map = new google.maps.Map(mapDivRef.current, { center: { lat: 0, lng: 0 }, zoom: 1 });
				placesServiceRef.current = new google.maps.places.PlacesService(map);
			}

			const request = {
				query: searchTerm,
				fields: ['place_id', 'name', 'formatted_address', 'geometry', 'rating', 'photos', 'types']
			};

			placesServiceRef.current.textSearch(request, (results, status) => {
				if (status === google.maps.places.PlacesServiceStatus.OK && results) {
					// Map Google Results to AttractionCard format
					const mappedResults = results.map(place => ({
						id: place.place_id,
						name: place.name,
						description: place.formatted_address, // Use address as description
						location: place.formatted_address,
						rating: place.rating || 'N/A',
						photoUrl: place.photos && place.photos.length > 0
							? place.photos[0].getUrl({ maxWidth: 400 })
							: null,
						coordinates: {
							lat: place.geometry.location.lat(),
							lng: place.geometry.location.lng()
						},
						types: place.types, // Important for context categorization
						travelTime: 'N/A', // Not available from basic search
						tags: place.types ? place.types.slice(0, 3).map(t => t.replace(/_/g, ' ')) : []
					}));
					setSearchResults(mappedResults);
				} else {
					toast({
						title: t("wishlist.noPlacesFound") + " " + searchTerm,
						description: t("toast.tryAnother"),
						variant: "destructive"
					});
				}
				setIsSearching(false);
			});

		} catch (error) {
			console.error("Search error:", error);
			toast({
				title: t("toast.searchFailed"),
				description: t("toast.googleMapsError"),
				variant: "destructive"
			});
			setIsSearching(false);
		}
	};

	const handleKeyDown = (e) => {
		if (e.key === 'Enter') {
			handleSearchPlaces();
		}
	};

	const clearSearch = () => {
		setSearchTerm('');
		setSearchResults([]);
		setHasSearched(false);
	};

	const handleDownloadPDF = async (plan, itinerary) => {
        setDownloadingPlanId(plan.id);
        toast({
            title: t('toast.downloadPDF'),
            description: t('toast.downloadPDFDesc'),
        });

		try {
			const planActivities = wishlist.filter(item => item.plan_id === plan.id);
			await generateItineraryPDF(plan, itinerary, planActivities);
			toast({
				title: t('toast.downloadComplete'),
				description: t('toast.downloadCompleteDesc'),
			});
		} catch (error) {
			console.error("PDF Generation Error:", error);
			toast({
				title: t('toast.downloadFailed'),
				description: t('toast.downloadFailedDesc'),
				variant: "destructive"
			});
		} finally {
            setDownloadingPlanId(null);
        }
	};

	return (
		<div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/50 pb-20">
			<Helmet>
				<title>{t('wishlist.title')} - MyTravelMate</title>
			</Helmet>

			{/* Hidden div for Google Places Service */}
			<div ref={mapDivRef} style={{ display: 'none' }} />

			{/* Hero Header Section */}
			<div className="bg-white/80 backdrop-blur-md sticky top-0 z-30 border-b border-gray-100 shadow-sm transition-all duration-300">
				<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
					<div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-6">
						<div className="space-y-1">
							<h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">{t('wishlist.title')}</h1>
							<p className="text-gray-500 font-medium flex items-center gap-2 text-sm md:text-base">
								<Plane className="w-4 h-4 text-blue-500" />
								{t('wishlist.subtitle')}
							</p>
						</div>
						<div className="flex items-center gap-3 w-full md:w-auto">
							{/* Home Button */}
							<Button
								variant="outline"
								size="icon"
								className="bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-blue-600 hover:border-blue-200 transition-all duration-300 shadow-sm rounded-full h-10 w-10 md:h-11 md:w-11 shrink-0"
								onClick={() => navigate('/')}
								title="Go to Home"
							>
								<Home className="w-5 h-5" />
							</Button>
							<div className="flex-grow md:flex-grow-0 w-full md:w-auto">
								<CreatePlanDialog
									trigger={
										<Button className="w-full md:w-auto gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-200 hover:shadow-blue-300 transition-all duration-300 rounded-full px-6 h-10 md:h-11 text-sm md:text-base">
											<Plus className="w-5 h-5" />
											{t('wishlist.newAdventure')}
										</Button>
									}
								/>
							</div>
						</div>
					</div>

					{/* Search Bar */}
					<div className="mt-6 md:mt-8 max-w-2xl mx-auto md:mx-0">
						<div className="relative group flex gap-2">
							<div className="relative flex-grow">
								<Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-blue-500 transition-colors" />
								<Input
									placeholder={t('wishlist.searchPlaceholder')}
									className="pl-10 h-11 bg-gray-50 border-gray-200 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 rounded-xl transition-all text-base md:text-sm"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
									onKeyDown={handleKeyDown}
								/>
								{searchTerm && (
									<button
										onClick={clearSearch}
										className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
									>
										<X className="w-4 h-4" />
									</button>
								)}
							</div>
							<Button
								onClick={handleSearchPlaces}
								disabled={isSearching || !searchTerm}
								className="h-11 px-4 md:px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100 shrink-0"
							>
								{isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : t('wishlist.searchButton')}
							</Button>
						</div>
						<p className="text-xs text-gray-400 mt-2 pl-2 hidden sm:block">
							{t('wishlist.tip')}
						</p>
					</div>
				</div>
			</div>

			{/* Main Content */}
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
				
        {/* Wishlist Info Section (Translated) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden mb-12"
        >
          <button
            onClick={toggleInfo}
            className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors duration-200 focus:outline-none"
          >
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <Lightbulb className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">
                {t('wishlist.about.title')}
              </h2>
            </div>
            {showInfo ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>

          <AnimatePresence initial={false}>
            {showInfo && (
              <motion.div
                initial="collapsed"
                animate="open"
                exit="collapsed"
                variants={{
                  open: { opacity: 1, height: "auto" },
                  collapsed: { opacity: 0, height: 0 }
                }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
              >
                <div className="px-6 pb-6 pt-1 text-gray-600 leading-relaxed border-t border-gray-50 text-sm md:text-base">
                  <p className="mb-3">
                    {t('wishlist.about.p1')}
                  </p>

                  <p className="mb-3">
                    {t('wishlist.about.p2')}
                  </p>

                  <p className="mb-3">
                    {t('wishlist.about.p3')}
                  </p>

                  <p className="mb-3">
                    {t('wishlist.about.p4')}
                  </p>

                  <p>
                    {t('wishlist.about.p5')}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>


				{/* Search Results Section */}
				{hasSearched && (
					<div className="mb-8 md:mb-12">
						<div className="flex items-center justify-between mb-4 md:mb-6">
							<h2 className="text-lg md:text-xl font-bold text-gray-900 flex items-center gap-2">
								<Search className="w-5 h-5 text-blue-500" />
								{t('wishlist.searchResults')}
							</h2>
							<Button variant="ghost" size="sm" onClick={clearSearch} className="text-gray-500 hover:text-gray-700">
								{t('wishlist.clearResults')}
							</Button>
						</div>

						{isSearching ? (
							<div className="flex flex-col items-center justify-center py-20">
								<Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
								<p className="text-gray-500">{t('wishlist.searchingGoogle')}</p>
							</div>
						) : searchResults.length > 0 ? (
							<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
								{searchResults.map((place, index) => (
									<AttractionCard
										key={place.id}
										attraction={place}
										index={index}
									/>
								))}
							</div>
						) : (
							<div className="text-center py-10 bg-white rounded-xl border border-dashed border-gray-300">
								<p className="text-gray-500">{t('wishlist.noPlacesFound')} "{searchTerm}".</p>
							</div>
						)}

						<div className="my-8 border-b border-gray-200" />
					</div>
				)}

				{/* Existing Plans Grid */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-8">
					<AnimatePresence>
						{filteredPlans.length > 0 ? (
							filteredPlans.map((plan, index) => {
								const planItinerary = itineraries.find(i => i?.plan_id === plan.id);
								const itemCount = wishlist.filter(i => i.plan_id === plan.id).length;

								return (
									<motion.div
										key={plan.id}
										layout
										initial={{ opacity: 0, y: 20 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0, scale: 0.95 }}
										transition={{ duration: 0.3, delay: index * 0.05 }}
									>
										<Card className="group h-full flex flex-col overflow-hidden hover:shadow-2xl hover:shadow-blue-100/50 transition-all duration-500 border-gray-100/80 bg-white/70 backdrop-blur-sm rounded-xl md:rounded-2xl">
											<div className="h-1.5 md:h-2 w-full bg-gradient-to-r from-blue-400 via-indigo-500 to-purple-500" />
											<CardHeader className="pb-3 md:pb-4 relative pt-5 md:pt-6 px-4 md:px-6">
												<div className="flex justify-between items-start gap-4">
													<div className="space-y-1.5 md:space-y-2">
														<CardTitle className="text-lg md:text-xl font-bold text-gray-900 group-hover:text-blue-700 transition-colors line-clamp-1">
															{plan.title}
														</CardTitle>
														<CardDescription className="flex items-center gap-1.5 text-gray-500 font-medium text-sm">
															<MapPin className="w-3.5 h-3.5 md:w-4 md:h-4 text-rose-500" />
															{plan.city}, {plan.country}
														</CardDescription>
													</div>

													<div className="flex items-center gap-1">
														<ShareItineraryDialog plan={plan} />
														<Button 
															variant="ghost" 
															size="icon" 
															className="h-8 w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full"
															title="Download PDF"
															onClick={() => handleDownloadPDF(plan, planItinerary)}
                                                            disabled={downloadingPlanId === plan.id}
														>
                                                            {downloadingPlanId === plan.id ? (
                                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                            ) : (
															    <FileDown className="w-4 h-4" />
                                                            )}
														</Button>
														<EditItineraryDialog plan={plan} itinerary={planItinerary} />

														<DropdownMenu>
															<DropdownMenuTrigger asChild>
																<Button variant="ghost" size="icon" className="h-8 w-8 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full">
																	<MoreVertical className="w-4 h-4" />
																</Button>
															</DropdownMenuTrigger>
															<DropdownMenuContent align="end" className="w-48">
																<DropdownMenuItem
																	className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
																	onClick={() => deletePlan(plan.id)}
																>
																	<Trash2 className="w-4 h-4 mr-2" />
																	Delete Plan
																</DropdownMenuItem>
															</DropdownMenuContent>
														</DropdownMenu>
													</div>
												</div>
											</CardHeader>

											<CardContent className="pb-4 md:pb-6 flex-grow px-4 md:px-6">
												<div className="flex flex-wrap gap-2">
													<div className="bg-blue-50/80 text-blue-700 px-2.5 py-1 md:px-3 md:py-1.5 rounded-full text-[10px] md:text-xs font-semibold flex items-center border border-blue-100 shadow-sm">
														<FileText className="w-3 h-3 md:w-3.5 md:h-3.5 mr-1.5" />
														{itemCount} {t('wishlist.places')}
													</div>
													{planItinerary ? (
														<div className="bg-green-50/80 text-green-700 px-2.5 py-1 md:px-3 md:py-1.5 rounded-full text-[10px] md:text-xs font-semibold flex items-center border border-green-100 shadow-sm">
															<CalendarDays className="w-3 h-3 md:w-3.5 md:h-3.5 mr-1.5" />
															{new Date(planItinerary.start_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
															<span className="mx-1">-</span>
															{new Date(planItinerary.end_date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
														</div>
													) : (
														<div className="bg-orange-50/80 text-orange-700 px-2.5 py-1 md:px-3 md:py-1.5 rounded-full text-[10px] md:text-xs font-semibold flex items-center border border-orange-100 shadow-sm">
															<Calendar className="w-3 h-3 md:w-3.5 md:h-3.5 mr-1.5" />
															{t('wishlist.noDates')}
														</div>
													)}
												</div>

												<div className="mt-3 md:mt-4 h-1 w-full bg-gray-100 rounded-full overflow-hidden">
													<div
														className="h-full bg-blue-400 rounded-full"
														style={{ width: `${Math.min((itemCount / 10) * 100, 100)}%` }}
													/>
												</div>
											</CardContent>

											<CardFooter className="pt-0 p-4 md:p-6 grid grid-cols-2 gap-2 md:gap-3">
												{/* Row 1: View Places & Schedule */}
												<Button
													variant="outline"
													size="sm"
													className="w-full bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-blue-600 hover:border-blue-200 transition-all duration-300 h-9 md:h-10 text-xs md:text-sm"
													onClick={() => setViewingPlan(plan)}
												>
													<Eye className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1.5 md:mr-2" />
													{t('wishlist.viewAttractions')}
												</Button>

												<Button
													variant="outline"
													size="sm"
													className="w-full bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:text-blue-600 hover:border-blue-200 transition-all duration-300 h-9 md:h-10 text-xs md:text-sm"
													onClick={() => navigate(`/plan/${plan.id}/schedule`)}
												>
													<Calendar className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1.5 md:mr-2" />
													{t('wishlist.viewSchedule')}
												</Button>

												{/* Row 2: Full width Map/Dates button */}
												<div className="col-span-2">
													{!planItinerary ? (
														<CreateItineraryDialog
															planId={plan.id}
															planTitle={plan.title}
															trigger={
																<Button size="sm" className="w-full bg-gray-900 hover:bg-gray-800 text-white font-medium shadow-md transition-all h-9 md:h-10 text-xs md:text-sm">
																	{t('wishlist.setDates')} <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 ml-2" />
																</Button>
															}
														/>
													) : (
														<Button
															size="sm"
															className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-200 hover:shadow-lg transition-all h-9 md:h-10 text-xs md:text-sm"
															onClick={() => navigate(`/plan/${plan.id}/map`)}
														>
															{t('wishlist.viewMap')} <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 ml-2" />
														</Button>
													)}
												</div>
											</CardFooter>
										</Card>
									</motion.div>
								);
							})
						) : (
							!hasSearched && (
								<div className="col-span-full flex flex-col items-center justify-center py-12 md:py-20 text-center bg-white rounded-2xl md:rounded-3xl border border-dashed border-gray-300 shadow-sm mx-4 md:mx-0">
									<div className="bg-blue-50 p-4 md:p-5 rounded-full mb-4 md:mb-6 animate-pulse">
										<Plane className="w-8 h-8 md:w-10 md:h-10 text-blue-500" />
									</div>
									<h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">{t('wishlist.emptyTitle')}</h3>
									<p className="text-gray-500 max-w-xs md:max-w-sm mx-auto mb-6 md:mb-8 text-sm md:text-base px-2">
										{t('wishlist.emptyDesc')}
									</p>
									<CreatePlanDialog
										trigger={
											<Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-6 md:px-8 shadow-xl shadow-blue-200 hover:shadow-2xl transition-all hover:-translate-y-1 text-sm md:text-base h-10 md:h-12">
												<Plus className="w-4 h-4 md:w-5 md:h-5 mr-2" />
												{t('wishlist.createFirst')}
											</Button>
										}
									/>
								</div>
							)
						)}
					</AnimatePresence>
				</div>
			</div>

			{/* Saved Places Modal */}
			<Dialog open={!!viewingPlan} onOpenChange={(open) => !open && setViewingPlan(null)}>
				<DialogContent className="w-full h-full md:h-auto md:w-full md:max-w-3xl md:max-h-[80vh] flex flex-col p-0 gap-0 overflow-hidden bg-white sm:rounded-lg rounded-none sm:border">
					<DialogHeader className="p-4 md:p-6 pb-2 border-b border-gray-100 bg-white sticky top-0 z-10 shrink-0">
						<div className="flex justify-between items-start">
							<div className="space-y-1">
								<DialogTitle className="text-xl md:text-2xl flex items-center gap-2 pr-6">
									<span className="bg-blue-100 p-1.5 md:p-2 rounded-lg shrink-0">
										<MapPin className="w-4 h-4 md:w-5 md:h-5 text-blue-600" />
									</span>
									<span className="truncate max-w-[180px] md:max-w-sm">{viewingPlan?.title}</span>
								</DialogTitle>
								<DialogDescription className="text-sm">
									{selectedPlanPlaces.length} {t('wishlist.placesSaved')}
								</DialogDescription>
							</div>
							{/* Close button is handled by DialogPrimitive but on full screen mobile sometimes better to have custom or rely on top right X */}
						</div>
					</DialogHeader>

					<div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-50/50">
						{selectedPlanPlaces.length > 0 ? (
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
								{selectedPlanPlaces.map((item) => (
                                    <SavedPlaceItem 
                                        key={item.id} 
                                        item={item} 
                                        viewingPlan={viewingPlan} 
                                        removeFromWishlist={removeFromWishlist} 
                                    />
								))}
							</div>
						) : (
							<div className="flex flex-col items-center justify-center py-10 md:py-12 text-center text-gray-500 h-full">
								<div className="bg-gray-100 p-3 md:p-4 rounded-full mb-3">
									<MapPin className="w-6 h-6 md:w-8 h-8 text-gray-400" />
								</div>
								<p className="font-medium text-gray-900 text-sm md:text-base">{t('wishlist.noSavedPlaces')}</p>
								<p className="text-xs md:text-sm mt-1 max-w-xs mx-auto">
									{t('wishlist.noSavedPlacesDesc')}
								</p>
								<Button
									className="mt-4"
									variant="outline"
									size="sm"
									onClick={() => {
										setViewingPlan(null);
										navigate('/');
									}}
								>
									{t('wishlist.explorePlaces')}
								</Button>
							</div>
						)}
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
};

export default WishlistPage;