import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Link as LinkIcon, ArrowLeft, Loader2, AlertCircle, Search, Filter, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import AuthModal from '@/components/AuthModal';
import ExtractedPlaceCard from '@/components/ExtractedPlaceCard';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { supabase } from '@/lib/customSupabaseClient';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useLanguage } from '@/contexts/LanguageContext';
import { cn } from '@/lib/utils';

const CATEGORIES = ['All', 'Sightseeing', 'Food & Dining', 'Shopping', 'Lodging', 'Transport', 'Other'];

const ExtractFromLinkPage = () => {
	const [url, setUrl] = useState('');
	const [isExtracting, setIsExtracting] = useState(false);
	const [attractions, setAttractions] = useState([]);
	const [showAuthModal, setShowAuthModal] = useState(false);
	const [errorMsg, setErrorMsg] = useState(null);
	const [hasSearched, setHasSearched] = useState(false);
	const [activeCategory, setActiveCategory] = useState('All');

	const resultsRef = useRef(null);
	const { toast } = useToast();
	const navigate = useNavigate();
	const { t } = useLanguage();

	const handleClear = () => {
		setUrl('');
		setAttractions([]);
		setHasSearched(false);
		setErrorMsg(null);
		setActiveCategory('All');
	};

	const handleExtract = async (e) => {
		e.preventDefault();
		if (!url.trim()) return;

		setIsExtracting(true);
		setErrorMsg(null);
		setAttractions([]);
		setActiveCategory('All');
		setHasSearched(true);

		try {
			// 1. Load Google Maps API
			await loadGoogleMaps();
			const service = new window.google.maps.places.PlacesService(
				document.createElement('div')
			);

			// 2. Call Supabase Edge Function
			const { data, error } = await supabase.functions.invoke('extract-maps', {
  body: { url }
			});

			console.log("extract-maps response:", data);


			if (error) {
				console.error("Supabase Function Error:", error);
				throw new Error(error.message || t('toast.mapErrorDesc'));
			}

			if (!data) {
				throw new Error("Received empty response from server");
			}

			if (data.error) {
				throw new Error(data.error);
			}

			const foundPlaces = [];
			const seenPlaceIds = new Set();

			// Helper to process a place result
			const processPlaceResult = (place, sourceTag, photoUrl = null) => {
				if (!place.place_id && (!place.lat || !place.lng)) return null;

				if (place.place_id && seenPlaceIds.has(place.place_id)) return null;
				if (place.place_id) seenPlaceIds.add(place.place_id);

				return {
					id: place.place_id || `${place.lat}-${place.lng}`,
					name: place.name || t('extract.unknownPlace'),
					rating: place.rating || 0,
					location: place.address || place.formatted_address || t('extract.unknownAddress'),
					coordinates: {
						lat: typeof place.lat === 'function' ? place.lat() : parseFloat(place.lat),
						lng: typeof place.lng === 'function' ? place.lng() : parseFloat(place.lng),
					},
					types: place.types || [],
					source: sourceTag,
					photoUrl: photoUrl
				};
			};

			// 3. Process Server-Side Validated Places - WITH IMAGE HYDRATION
			if (data.places && Array.isArray(data.places)) {
				const placePromises = data.places.map(place => {
					return new Promise(resolve => {
						if (!place.place_id) {
							resolve(processPlaceResult(place, 'Verified'));
							return;
						}

						const request = {
							placeId: place.place_id,
							fields: ['photos']
						};

						service.getDetails(request, (details, status) => {
							let photoUrl = null;
							if (status === window.google.maps.places.PlacesServiceStatus.OK && details && details.photos && details.photos.length > 0) {
								photoUrl = details.photos[0].getUrl({ maxWidth: 800 });
							}
							resolve(processPlaceResult(place, 'Verified', photoUrl));
						});
					});
				});

				const serverResults = await Promise.all(placePromises);
				serverResults.forEach(res => {
					if (res) foundPlaces.push(res);
				});
			}

			// 4. Client-Side Fallback for Candidates
			if (data.candidates && Array.isArray(data.candidates) && data.candidates.length > 0) {
				const candidatePromises = data.candidates.slice(0, 20).map(candidate => {
					return new Promise((resolve) => {
						const request = {
							query: candidate,
							fields: ['name', 'formatted_address', 'geometry', 'rating', 'place_id', 'types', 'photos']
						};
						service.findPlaceFromQuery(request, (results, status) => {
							if (status === window.google.maps.places.PlacesServiceStatus.OK && results && results.length > 0) {
								const p = results[0];
								const photoUrl = p.photos?.[0]?.getUrl({ maxWidth: 800 });

								const flatPlace = {
									place_id: p.place_id,
									name: p.name,
									formatted_address: p.formatted_address,
									rating: p.rating,
									types: p.types,
									lat: p.geometry.location.lat(),
									lng: p.geometry.location.lng()
								};
								resolve(processPlaceResult(flatPlace, 'Found on Page', photoUrl));
							} else {
								resolve(null);
							}
						});
					});
				});

				const clientResults = await Promise.all(candidatePromises);
				clientResults.forEach(res => {
					if (res) foundPlaces.push(res);
				});
			}

			// 5. Finalize
			if (foundPlaces.length > 0) {
				setAttractions(foundPlaces);
				toast({
					title: t('extract.complete'),
					description: t('extract.completeDesc').replace('{count}', foundPlaces.length),
				});

				// Scroll to results for better UX
				setTimeout(() => {
					resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}, 100);
			}

		} catch (error) {
			console.error(error);
			setErrorMsg(error.message || t('toast.mapErrorDesc'));
			toast({
				title: t('common.error'),
				description: error.message || t('toast.loadFailed'),
				variant: "destructive"
			});
		} finally {
			setIsExtracting(false);
		}
	};

	// Helper to categorize types
	const getPlaceCategory = (types) => {
		if (!types || types.length === 0) return 'Sightseeing';

		const typeStr = types.join(' ').toLowerCase();

		if (typeStr.match(/restaurant|food|cafe|bar|bakery|meal/)) return 'Food & Dining';
		if (typeStr.match(/store|shopping|market|mall/)) return 'Shopping';
		if (typeStr.match(/lodging|hotel|hostel|accommodation/)) return 'Lodging';
		if (typeStr.match(/transit|station|airport|train|bus/)) return 'Transport';
		if (typeStr.match(/museum|park|church|worship|tourist|landmark|art|history|point_of_interest|establishment/)) return 'Sightseeing';

		return 'Other';
	};

	// Memoized Filter Logic
	const filteredAttractions = useMemo(() => {
		if (activeCategory === 'All') return attractions;
		return attractions.filter(place => getPlaceCategory(place.types) === activeCategory);
	}, [attractions, activeCategory]);

	// Counts for UI
	const categoryCounts = useMemo(() => {
		const counts = { 'All': attractions.length };
		CATEGORIES.slice(1).forEach(cat => counts[cat] = 0);

		attractions.forEach(place => {
			const cat = getPlaceCategory(place.types);
			if (counts[cat] !== undefined) counts[cat]++;
			else counts['Other']++;
		});
		return counts;
	}, [attractions]);

	return (
		<div className="min-h-screen bg-gray-50">
			<Header onAuthClick={() => setShowAuthModal(true)} />

			<main className="container mx-auto px-4 py-8 max-w-7xl">
				<Button
					variant="ghost"
					onClick={() => navigate('/')}
					className="mb-6 pl-0 hover:bg-transparent hover:text-blue-600 transition-colors"
				>
					<ArrowLeft className="w-4 h-4 mr-2" />
					{t('extract.backButton')}
				</Button>

				<motion.div
					initial={{ opacity: 0, y: 20 }}
					animate={{ opacity: 1, y: 0 }}
					className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-8 border border-gray-100"
				>
					<div className="flex items-center gap-3 mb-6">
						<div className="p-3 bg-blue-100 rounded-lg text-blue-600">
							<LinkIcon className="w-6 h-6" />
						</div>
						<div>
							<h1 className="text-2xl font-bold text-gray-900">{t('extract.title')}</h1>
							<p className="text-gray-500">{t('extract.subtitle')}</p>
						</div>
					</div>

					{/* Form Section */}
					<form onSubmit={handleExtract} className="flex flex-col md:flex-row gap-4 mb-6 items-end relative">
						<div className="flex-grow space-y-2 w-full relative">
							<Label htmlFor="url-input" className="sr-only">{t('extract.urlLabel')}</Label>
							<div className="relative">
								<Input
									id="url-input"
									type="url"
									placeholder={t('extract.urlPlaceholder')}
									value={url}
									onChange={(e) => setUrl(e.target.value)}
									className="h-14 text-lg px-4 pr-10 border-gray-300 focus:ring-2 focus:ring-blue-500 rounded-xl"
									required
								/>
								{url && (
									<button
										type="button"
										onClick={handleClear}
										className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
									>
										<X className="w-5 h-5" />
									</button>
								)}
							</div>
						</div>
						<Button
							type="submit"
							disabled={isExtracting}
							className="h-14 px-8 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-lg min-w-[160px] rounded-xl w-full md:w-auto"
						>
							{isExtracting ? (
								<>
									<Loader2 className="w-5 h-5 mr-2 animate-spin" />
									{t('extract.button.processing')}
								</>
							) : (
								t('extract.button.default')
							)}
						</Button>
					</form>

					<Alert className="bg-blue-50 border-blue-200">
						<AlertCircle className="h-4 w-4 text-blue-600" />
						<AlertTitle className="text-blue-800 font-semibold">{t('extract.alert.title')}</AlertTitle>
						<AlertDescription className="text-blue-700">
							{t('extract.alert.desc')}
						</AlertDescription>
					</Alert>
				</motion.div>

				{/* Results Section */}
				<div ref={resultsRef} className="space-y-6 scroll-mt-24">
					{errorMsg && (
						<Alert variant="destructive" className="bg-red-50 border-red-200 text-red-800">
							<AlertCircle className="h-4 w-4" />
							<AlertTitle>{t('extract.error.failed')}</AlertTitle>
							<AlertDescription>{errorMsg}</AlertDescription>
						</Alert>
					)}

					{isExtracting && (
						<div className="flex flex-col items-center justify-center py-12 text-gray-400">
							<Loader2 className="w-12 h-12 animate-spin mb-4 text-blue-500" />
							<p>{t('extract.analyzing')}</p>
						</div>
					)}

					{/* No Results Empty State */}
					{!isExtracting && hasSearched && attractions.length === 0 && !errorMsg && (
						<div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
							<Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
							<h3 className="text-lg font-semibold text-gray-900">{t('extract.noResults.title')}</h3>
							<p className="text-gray-500 max-w-md mx-auto mt-2">
								{t('extract.noResults.desc')}
							</p>
						</div>
					)}

					{/* Results Grid with Filters */}
					{attractions.length > 0 && (
						<div className="space-y-6">
							{/* Results Header */}
							<div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
								<div>
									<h2 className="text-2xl font-bold text-gray-900">{t('extract.foundPlaces')}</h2>
									<p className="text-gray-500">
										{t('extract.locationsFound').replace('{count}', attractions.length)}
									</p>
								</div>
							</div>

							{/* Filter Bar */}
							<motion.div
								initial={{ opacity: 0, y: 10 }}
								animate={{ opacity: 1, y: 0 }}
								className="flex flex-wrap gap-2 pb-2"
							>
								{CATEGORIES.map(cat => {
									if (categoryCounts[cat] === 0 && cat !== 'All') return null;
									const isSelected = activeCategory === cat;
									return (
										<button
											key={cat}
											onClick={() => setActiveCategory(cat)}
											className={cn(
												"px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border flex items-center gap-2",
												isSelected
													? "bg-blue-600 text-white border-blue-600 shadow-md ring-2 ring-blue-200 ring-offset-1"
													: "bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50"
											)}
										>
											{cat === 'All' && <Filter className="w-3.5 h-3.5" />}
											{t('purpose.' + cat)}
											<span className={cn(
												"px-1.5 py-0.5 rounded-full text-[10px] font-bold",
												isSelected ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
											)}>
												{categoryCounts[cat]}
											</span>
										</button>
									)
								})}
							</motion.div>

							{/* Animated Grid */}
							<motion.div
								layout
								className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
							>
								<AnimatePresence mode="popLayout">
									{filteredAttractions.map((place, idx) => (
										<ExtractedPlaceCard
											key={`${place.id}-${idx}`}
											place={place}
											index={idx}
										/>
									))}
								</AnimatePresence>
							</motion.div>

							{filteredAttractions.length === 0 && (
								<div className="text-center py-12 text-gray-500 bg-white rounded-lg border border-dashed">
									<p>{t('extract.noPlacesInCategory')}</p>
									<Button
										variant="link"
										onClick={() => setActiveCategory('All')}
										className="text-blue-600"
									>
										{t('extract.clearFilters')}
									</Button>
								</div>
							)}
						</div>
					)}
				</div>
			</main>

			<AuthModal
				isOpen={showAuthModal}
				onClose={() => setShowAuthModal(false)}
			/>
		</div>
	);
};

export default ExtractFromLinkPage;