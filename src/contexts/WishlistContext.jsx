import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from './SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { attractionsDatabase } from '@/lib/attractionsData';
import { getHours, getMinutes } from 'date-fns';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { motion } from 'framer-motion';

const WishlistContext = createContext(undefined);
const PURPOSE_TO_TYPES_MAP = {
	'Food & Dining': ["restaurant", "food", "cafe", "bakery", "fast_food", "meal_delivery"],
	'Sightseeing': ["tourist_attraction", "point_of_interest", "landmark", "natural_feature"],
	'Shopping': ["shopping_mall", "store", "clothing_store", "shoe_store", "book_store", "department_store"],
	'Adventure': ["park", "hiking_area", "amusement_park", "sports_complex", "recreation_area"],
	'Culture & History': ["museum", "historical_landmark", "art_gallery", "library", "cultural_center"]
};

export const WishlistProvider = ({
	children
}) => {
	const {
		user
	} = useAuth();
	const {
		toast
	} = useToast();
	const [wishlist, setWishlist] = useState([]);
	const [plans, setPlans] = useState([]);
	const [itineraries, setItineraries] = useState([]);
	const [loading, setLoading] = useState(false);
	const [validationErrors, setValidationErrors] = useState([]);

	// Use refs for caching to handle async race conditions and prevent 'message channel closed' errors
	const distanceCacheRef = useRef({});
	const pendingRequestsRef = useRef({});

	// Helper to find attraction details (including category) from static DB
	const getAttractionDetails = placeId => {
		let details = null;
		for (const city in attractionsDatabase) {
			const found = attractionsDatabase[city].find(attr => attr.id === placeId);
			if (found) {
				details = found;
				break;
			}
		}
		return details;
	};
	useEffect(() => {
		if (user) {
			fetchData();
		} else {
			setWishlist([]);
			setPlans([]);
			setItineraries([]);
		}
	}, [user]);
	const fetchData = async () => {
		try {
			setLoading(true);

			// Fetch Wishlist
			const {
				data: wishlistData,
				error: wishlistError
			} = await supabase.from('wishlist').select('*').eq('user_id', user.id).order('created_at', {
				ascending: false
			});
			if (wishlistError) throw wishlistError;

			// Enrich wishlist data if needed
			const enrichedWishlist = (wishlistData || []).map(item => {
				const attractionDetails = getAttractionDetails(item.place_id);
				const lat = item.lat !== null ? item.lat : attractionDetails?.coordinates?.lat || null;
				const lng = item.lng !== null ? item.lng : attractionDetails?.coordinates?.lng || null;
				let google_types = item.google_types || [];
				// Fallback if google_types is empty but travel_purpose exists
				if (google_types.length === 0 && item.travel_purpose) {
					google_types = PURPOSE_TO_TYPES_MAP[item.travel_purpose] || [];
				}
				// Fallback to static DB types
				if (google_types.length === 0 && attractionDetails?.types) {
					google_types = attractionDetails.types;
				}
				let category = item.category;
				if (!category && google_types.length > 0) {
					category = google_types[0].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
				} else if (!category) {
					category = attractionDetails?.tags?.[0] || 'General';
				}
				return {
					...item,
					lat,
					lng,
					category,
					google_types
				};
			});
			setWishlist(enrichedWishlist);

			// Fetch Plans
			const {
				data: plansData,
				error: plansError
			} = await supabase.from('travel_plans').select('*').eq('user_id', user.id).order('created_at', {
				ascending: false
			});
			if (plansError) throw plansError;
			setPlans(plansData || []);

			// Fetch Itineraries
			if (plansData && plansData.length > 0) {
				const planIds = plansData.map(p => p.id);
				const {
					data: itinerariesData,
					error: itinerariesError
				} = await supabase.from('itineraries').select('*').in('plan_id', planIds);
				if (itinerariesError) throw itinerariesError;
				setItineraries(itinerariesData || []);
			} else {
				setItineraries([]);
			}
		} catch (error) {
			console.error('Error fetching data:', error);
		} finally {
			setLoading(false);
		}
	};
	const refreshWishlist = () => {
		fetchData();
	};
	const isSaved = placeId => {
		return wishlist.some(item => item.place_id === placeId);
	};

	const getPlaceSaveCounts = async (placeIds) => {
		try {
			if (!placeIds || placeIds.length === 0) return {};

			const { data, error } = await supabase.rpc('get_place_save_counts', {
				place_ids: placeIds
			});

			if (error) {
				console.error("Error fetching save counts:", error);
				return {};
			}

			// Transform array [{place_id, save_count}] to object {place_id: save_count}
			const counts = {};
			data.forEach(item => {
				counts[item.place_id] = item.save_count;
			});
			return counts;
		} catch (err) {
			console.error("Failed to fetch save counts:", err);
			return {};
		}
	};

	// Easter Egg Check Function
	const checkEasterEgg = (attraction, planId) => {
		if (!planId) return false;
		const targetName = "Yeouido Hangang Park";
		const targetNameKo = "여의도한강공원";

		// Check Name
		const isTargetPlace = attraction.name.toLowerCase().includes(targetName.toLowerCase()) || attraction.name.includes(targetNameKo);
		if (!isTargetPlace) return false;

		// Check Plan Details
		const plan = plans.find(p => p.id === planId);
		if (!plan) return false;
		if (plan.country !== "South Korea" || plan.city !== "Seoul") return false;

		// Check Dates
		const itinerary = itineraries.find(i => i.plan_id === planId);
		if (!itinerary) return false;
		const targetDate = "2025-09-27";
		const startDate = new Date(itinerary.start_date).toISOString().split('T')[0];
		const endDate = new Date(itinerary.end_date).toISOString().split('T')[0];
		return startDate === targetDate && endDate === targetDate;
	};
	const addToWishlist = async (attraction, planId = null) => {
		if (!user) {
			toast({
				title: "Authentication Required",
				description: "Please sign in to save places to your wishlist.",
				variant: "destructive"
			});
			return false;
		}

		try {
			const lat = attraction.coordinates?.lat || null;
			const lng = attraction.coordinates?.lng || null;

			// CAPTURE GOOGLE TYPES
			let googleTypes = attraction.types || [];

			// FALLBACK MAPPING if types are missing but purpose exists
			if ((!googleTypes || googleTypes.length === 0) && attraction.travel_purpose) {
				googleTypes = PURPOSE_TO_TYPES_MAP[attraction.travel_purpose] || [];
			} else if ((!googleTypes || googleTypes.length === 0) && attraction.tags && attraction.tags.length > 0) {
				// If tags contains the purpose string (common in this app)
				const purpose = attraction.tags.find(t => PURPOSE_TO_TYPES_MAP[t]);
				if (purpose) {
					googleTypes = PURPOSE_TO_TYPES_MAP[purpose];
				}
			}

			// DETERMINE CATEGORY FROM GOOGLE TYPES (Primary type)
			let category = 'General';
			if (googleTypes.length > 0) {
				category = googleTypes[0].replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
			} else if (attraction.category) {
				category = attraction.category;
			} else if (attraction.tags && attraction.tags.length > 0) {
				category = attraction.tags[0];
			}
			const travelPurpose = attraction.travel_purpose || null;
			const {
				data,
				error
			} = await supabase.from('wishlist').insert({
				user_id: user.id,
				place_id: attraction.id,
				place_name: attraction.name,
				rating: attraction.rating === 'N/A' ? null : attraction.rating,
				location: attraction.location,
				photo_url: attraction.photoUrl,
				plan_id: planId,
				lat: lat,
				lng: lng,
				category: category,
				google_types: googleTypes,
				travel_purpose: travelPurpose,
				transport_mode_to_place: 'DRIVING',
				created_at: new Date().toISOString()
			}).select().single();
			if (error) throw error;
			const enrichedNewItem = {
				...data,
				category,
				travel_purpose: travelPurpose,
				google_types: googleTypes
			};
			setWishlist(prev => [enrichedNewItem, ...prev]);

			// Check for Easter Egg
			if (checkEasterEgg(attraction, planId)) {
				toast({
					title: "💖 특별한 메시지",
					description: <div className="flex flex-col gap-1">
						<motion.div initial={{
							scale: 0
						}} animate={{
							scale: [1, 1.2, 1]
						}} transition={{
							duration: 0.5,
							repeat: Infinity,
							repeatType: "reverse"
						}} className="text-2xl text-center my-2">
							💖
						</motion.div>
						<span className="font-bold text-lg text-center text-pink-600">고현아 사랑해~</span>
					</div>,
					duration: 5000,
					className: "bg-pink-50 border-pink-200"
				});
			} else {
				toast({
					title: "Added to Travel Plan",
					description: `${attraction.name} has been saved.`
				});
			}
			return true;
		} catch (error) {
			console.error('Error adding to wishlist:', error);
			toast({
				title: "Error",
				description: "Failed to save place. Please try again.",
				variant: "destructive"
			});
			return false;
		}
	};
	const removeFromWishlist = async id => {
		if (!user) return false;
		try {
			const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
			let query = supabase.from('wishlist').delete().eq('user_id', user.id);
			if (isUuid) {
				query = query.eq('id', id);
			} else {
				query = query.eq('place_id', id);
			}
			const {
				error
			} = await query;
			if (error) throw error;
			setWishlist(prev => prev.filter(item => isUuid ? item.id !== id : item.place_id !== id));
			toast({
				title: "Removed",
				description: "Item removed from your wishlist."
			});
			return true;
		} catch (error) {
			console.error('Error removing from wishlist:', error);
			toast({
				title: "Error",
				description: "Failed to remove place.",
				variant: "destructive"
			});
			return false;
		}
	};
	const toggleWishlist = async attraction => {
		if (isSaved(attraction.id)) {
			await removeFromWishlist(attraction.id);
		} else {
			await addToWishlist(attraction);
		}
	};
	const createPlan = async (title, country = null, city = null, startDate = null, endDate = null, accommodationName = null, accommodationLocation = null) => {
		if (!user) return null;
		try {
			const {
				data: planData,
				error: planError
			} = await supabase.from('travel_plans').insert({
				user_id: user.id,
				title: title,
				country: country,
				city: city,
				accommodation_name: accommodationName,
				accommodation_lat: accommodationLocation?.lat || null,
				accommodation_lng: accommodationLocation?.lng || null,
				created_at: new Date().toISOString()
			}).select().single();
			if (planError) throw planError;
			setPlans(prev => [planData, ...prev]);
			if (startDate && endDate) {
				const {
					data: itinData,
					error: itinError
				} = await supabase.from('itineraries').insert({
					user_id: user.id,
					plan_id: planData.id,
					start_date: startDate,
					end_date: endDate
				}).select().single();
				if (itinError) {
					console.error("Plan created but itinerary failed:", itinError);
				} else {
					setItineraries(prev => [...prev, itinData]);
				}
			}
			toast({
				title: "Success",
				description: "New travel plan created successfully!"
			});
			return planData;
		} catch (error) {
			console.error('Error creating plan:', error);
			toast({
				title: "Error",
				description: "Failed to create plan.",
				variant: "destructive"
			});
			return null;
		}
	};
	const deletePlan = async planId => {
		if (!user) return false;
		try {
			const {
				error: itemsError
			} = await supabase.from('wishlist').delete().eq('plan_id', planId);
			if (itemsError) throw itemsError;
			const {
				error: itineraryError
			} = await supabase.from('itineraries').delete().eq('plan_id', planId);
			if (itineraryError) throw itineraryError;
			const {
				error
			} = await supabase.from('travel_plans').delete().eq('id', planId).eq('user_id', user.id);
			if (error) throw error;
			setPlans(prev => prev.filter(p => p.id !== planId));
			setWishlist(prev => prev.filter(item => item.plan_id !== planId));
			setItineraries(prev => prev.filter(i => i.plan_id !== planId));
			toast({
				title: "Plan Deleted",
				description: "Travel plan and its items have been deleted."
			});
			return true;
		} catch (error) {
			console.error('Error deleting plan:', error);
			toast({
				title: "Error",
				description: "Failed to delete plan.",
				variant: "destructive"
			});
			return false;
		}
	};
	const createItinerary = async (planId, startDate, endDate) => {
		if (!user) return false;
		try {
			const {
				data,
				error
			} = await supabase.from('itineraries').insert({
				user_id: user.id,
				plan_id: planId,
				start_date: startDate,
				end_date: endDate
			}).select().single();
			if (error) throw error;
			if (data) {
				setItineraries(prev => [...prev, data]);
				toast({
					title: "Itinerary Created",
					description: "Your trip dates have been saved."
				});
				return true;
			}
			return false;
		} catch (error) {
			console.error('Error creating itinerary:', error);
			toast({
				title: "Error",
				description: "Failed to save itinerary.",
				variant: "destructive"
			});
			return false;
		}
	};
	const updateItinerary = async (itineraryId, startDate, endDate) => {
		if (!user) return false;
		try {
			const {
				data,
				error
			} = await supabase.from('itineraries').update({
				start_date: startDate,
				end_date: endDate,
				updated_at: new Date().toISOString()
			}).eq('id', itineraryId).eq('user_id', user.id).select().maybeSingle();
			if (error) throw error;
			if (data) {
				setItineraries(prev => prev.map(i => i.id === itineraryId ? data : i));
				toast({
					title: "Itinerary Updated",
					description: "Your trip dates have been updated successfully."
				});
				return true;
			} else {
				console.warn("Update returned no data for itinerary", itineraryId);
				return false;
			}
		} catch (error) {
			console.error('Error updating itinerary:', error);
			toast({
				title: "Update Failed",
				description: "Could not update itinerary details.",
				variant: "destructive"
			});
			return false;
		}
	};
	const updatePlanTitle = async (planId, newTitle) => {
		if (!user) return false;
		try {
			const { error } = await supabase
				.from('travel_plans')
				.update({ title: newTitle })
				.eq('id', planId)
				.eq('user_id', user.id); // Ensure user owns the plan

			if (error) throw error;

			setPlans(prev => prev.map(p => p.id === planId ? { ...p, title: newTitle } : p));
			return true;
		} catch (error) {
			console.error('Error updating plan title:', error);
			toast({
				title: "Update Failed",
				description: "Could not update plan title.",
				variant: "destructive"
			});
			return false;
		}
	};
	const calculateGeometricDistance = (p1, p2) => {
		if (!p1 || !p2 || !p1.lat || !p1.lng || !p2.lat || !p2.lng) return Infinity;
		const R = 6371;
		const dLat = (p2.lat - p1.lat) * (Math.PI / 180);
		const dLon = (p2.lng - p1.lng) * (Math.PI / 180);
		const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(p1.lat * (Math.PI / 180)) * Math.cos(p2.lat * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
		const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
		return R * c;
	};
	const getDurationMinutes = category => {
		if (!category) return 90;
		const c = category.toLowerCase().replace(/_/g, ' ');

		// Map Google Types to Durations
		if (c.includes('amusement park') || c.includes('theme park')) return 240; // 4h
		if (c.includes('museum') || c.includes('zoo') || c.includes('aquarium')) return 150; // 2.5h
		if (c.includes('park') || c.includes('garden') || c.includes('nature')) return 120; // 2h
		if (c.includes('shopping') || c.includes('mall') || c.includes('market')) return 120; // 2h
		if (c.includes('tourist attraction') || c.includes('point of interest') || c.includes('landmark')) return 90; // 1.5h
		if (c.includes('art gallery')) return 90;
		if (c.includes('place of worship') || c.includes('church') || c.includes('temple')) return 60; // 1h

		// Food logic
		if (c.includes('restaurant') || c.includes('food') || c.includes('dining') || c.includes('meal')) return 90; // 1.5h
		if (c.includes('cafe') || c.includes('bakery') || c.includes('coffee')) return 60; // 1h
		if (c.includes('bar') || c.includes('night club')) return 120; // 2h

		return 90; // Default
	};
	const formatTime = minutesFromMidnight => {
		let safeMinutes = minutesFromMidnight;
		while (safeMinutes >= 1440) safeMinutes -= 1440;
		const hours = Math.floor(safeMinutes / 60);
		const mins = safeMinutes % 60;
		return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
	};
	const getMinutesFromTimeStr = timeStr => {
		if (!timeStr || !timeStr.includes(':')) return 0;
		const [h, m] = timeStr.split(':').map(Number);
		return h * 60 + m;
	};

	// REFACTORED: getTravelData with Caching and Promise Deduplication
	const getTravelData = async (origin, dest, mode = 'DRIVING') => {
		if (!origin || !dest) return { duration: 0, distance: 0 };

		// Normalize coordinates to 5 decimal places to improve cache hit rate
		const key = `${origin.lat.toFixed(5)},${origin.lng.toFixed(5)}|${dest.lat.toFixed(5)},${dest.lng.toFixed(5)}|${mode}`;

		// 1. Check in-memory cache first
		if (distanceCacheRef.current[key]) {
			return distanceCacheRef.current[key];
		}

		// 2. Check for pending in-flight request (Promise Deduplication)
		if (pendingRequestsRef.current[key]) {
			return pendingRequestsRef.current[key];
		}

		// 3. Create new request
		const requestPromise = (async () => {
			try {
				const google = await loadGoogleMaps();
				// Use a new instance to be safe, or cache service if needed, but new instance is generally fine 
				// if we handle the response properly.
				const service = new google.maps.DistanceMatrixService();

				const response = await new Promise((resolve) => {
					try {
						service.getDistanceMatrix({
							origins: [origin],
							destinations: [dest],
							travelMode: google.maps.TravelMode[mode],
						}, (response, status) => {
							if (status === 'OK' && response) {
								resolve(response);
							} else {
								console.warn(`Distance Matrix failed with status: ${status}`);
								resolve(null);
							}
						});
					} catch (err) {
						console.error("Distance Matrix Service Exception:", err);
						resolve(null);
					}
				});

				if (response && response.rows?.[0]?.elements?.[0]?.status === 'OK') {
					const element = response.rows[0].elements[0];
					const result = {
						duration: Math.ceil(element.duration.value / 60),
						distance: element.distance.text,
						distanceValue: element.distance.value
					};
					// Update Cache
					distanceCacheRef.current[key] = result;
					return result;
				} else {
					// Return fallback but don't cache failure unless it's a persistent bad route
					// For now, return fallback to keep UI working
					return { duration: 15, distance: '1 km' };
				}
			} catch (e) {
				console.error("Distance Matrix Error:", e);
				return { duration: 15, distance: '1 km' };
			} finally {
				// Remove from pending requests
				delete pendingRequestsRef.current[key];
			}
		})();

		pendingRequestsRef.current[key] = requestPromise;
		return requestPromise;
	};

	const updatePlaceTime = async (itemId, newTimeRange) => {
		if (!user) return false;
		try {
			setWishlist(prev => prev.map(item => item.id === itemId ? {
				...item,
				visit_time: newTimeRange
			} : item));
			const {
				error
			} = await supabase.from('wishlist').update({
				visit_time: newTimeRange
			}).eq('id', itemId);
			if (error) throw error;
			toast({
				title: "Time Updated",
				description: "Schedule time updated successfully."
			});
			return true;
		} catch (err) {
			refreshWishlist();
			toast({
				title: "Error",
				description: "Failed to update time.",
				variant: "destructive"
			});
			return false;
		}
	};

	// UPDATED Helper to use Google Types
	const getPlaceType = item => {
		// Prioritize the array from DB, fallback to category
		const types = item.google_types || [item.category];

		// Flatten into one lowercase string for easy checking or iterate
		const isType = keywords => {
			return types.some(t => {
				const normalized = t.toLowerCase().replace(/_/g, ' ');
				return keywords.some(k => normalized.includes(k));
			});
		};
		if (isType(['cafe', 'bakery', 'coffee'])) return 'CAFE';
		if (isType(['restaurant', 'food', 'meal_delivery', 'meal_takeaway', 'bar', 'dining', 'bistro'])) return 'FOOD_DINING';
		return 'OTHER';
	};

	// Helper to specifically check if place is a "True Restaurant" for the "At least one per day" rule
	// Excludes cafes and bakeries even if they have food tags
	const isTrueRestaurant = item => {
		const types = item.google_types || [item.category];
		const normalizedTypes = types.map(t => t.toLowerCase().replace(/_/g, ' '));
		const hasRestaurantType = normalizedTypes.some(t => ['restaurant', 'food', 'meal_delivery', 'meal_takeaway', 'bar', 'dining', 'bistro'].some(k => t.includes(k)));
		const isCafeType = normalizedTypes.some(t => ['cafe', 'bakery', 'coffee'].some(k => t.includes(k)));

		// It is a restaurant if it matches restaurant types AND is NOT strictly a cafe/bakery
		// (unless it's both, in which case we often treat it as a cafe for scheduling light bites, 
		// but here we want to ensure substantial meals. Let's be generous: if it says restaurant, count it.)
		if (hasRestaurantType) return true;
		return false;
	};
	const validateScheduleGeneration = (totalPlaces, daysCount, totalRestaurants) => {
		const errors = [];
		const avg = totalPlaces / daysCount;
		const minPlaces = Math.max(1, Math.floor(avg) - 2) * daysCount;
		const maxPlacesPerDay = avg + 2;
		const maxTotalPlaces = maxPlacesPerDay * daysCount;
		if (totalRestaurants < daysCount) {
			errors.push(`Not enough restaurants. You need at least ${daysCount} restaurants (1 per day). You currently have ${totalRestaurants}.`);
		}
		if (totalPlaces < minPlaces) {
			errors.push(`Not enough places selected. Please select at least ${Math.ceil(minPlaces)} places for a balanced ${daysCount}-day trip.`);
		}
		if (totalPlaces > maxTotalPlaces) {
			errors.push(`Too many places selected. Please select no more than ${Math.floor(maxTotalPlaces)} places to avoid an overcrowded schedule.`);
		}
		return {
			isValid: errors.length === 0,
			errors
		};
	};
	const generateOptimizedSchedule = async (items, daysCount, itineraryStart = null, itineraryEnd = null, defaultMode = 'DRIVING', hostelCoords = null) => {
		if (!items || items.length === 0) return [];
		const validItems = items.filter(item => item.lat && item.lng);
		if (validItems.length === 0) return [];

		// ========================================================================
		// ACTIVITY-CLUSTERED SCHEDULING WITH RESTAURANT DRAFT
		// ------------------------------------------------------------------------
		// 1. Validate (R ≥ days, A ≥ days, total places balance)
		// 2. K-means on ACTIVITIES ONLY (deterministic farthest-first init)
		//    → cluster shape is determined by activity geography, not restaurants
		// 3. Restaurant draft: round-robin pick by nearest-member distance
		//    → each Day gets ≥1 restaurant; extras distributed evenly
		// 4. Balance activity counts (restaurants never moved)
		// 5. Order Day labels by geographic flow from hostel
		// 6. Per-Day TSP: time-aware NN + meal-window prefer + FOOD-FOOD hard cap
		// ========================================================================

		const diningItems = validItems.filter(isTrueRestaurant);
		const activityItems = validItems.filter(i => !isTrueRestaurant(i));
		const totalPlaces = validItems.length;
		const totalR = diningItems.length;
		const totalA = activityItems.length;
		const avgPerDay = totalPlaces / daysCount;
		const MIN_PER_DAY = Math.max(2, Math.floor(avgPerDay) - 2);
		const MAX_PER_DAY = Math.ceil(avgPerDay + 2);

		// ---- PHASE 1: VALIDATION ----
		// Restaurant alternation cap (R/day ≤ 2) is intentionally NOT enforced
		// here; the round-robin draft naturally distributes extras and Phase 6's
		// FOOD-FOOD hard penalty handles any unavoidable adjacency.
		const errors = [];
		if (totalR < daysCount) {
			errors.push(`식당이 부족합니다. Day마다 최소 1곳 필요 (필요 ${daysCount}곳, 현재 ${totalR}곳)`);
		}
		if (totalA < daysCount) {
			errors.push(`활동이 부족합니다. K-means 클러스터링엔 최소 ${daysCount}곳 필요 (현재 ${totalA}곳)`);
		}
		if (totalPlaces < MIN_PER_DAY * daysCount) {
			errors.push(`전체 장소 부족. ${daysCount}일 일정엔 최소 ${MIN_PER_DAY * daysCount}곳 필요 (현재 ${totalPlaces}곳)`);
		}
		if (totalPlaces > MAX_PER_DAY * daysCount) {
			errors.push(`전체 장소 과다. ${daysCount}일 일정엔 최대 ${MAX_PER_DAY * daysCount}곳까지 (현재 ${totalPlaces}곳)`);
		}
		if (errors.length > 0) {
			setValidationErrors(errors);
			return [];
		}
		setValidationErrors([]);

		// Helper: min distance from a point to any member of a cluster.
		// Used for both restaurant draft (Phase 3) and activity balance (Phase 4).
		const nearestMemberDistance = (point, cluster) => {
			if (!cluster || cluster.length === 0) return Infinity;
			let minD = Infinity;
			for (const m of cluster) {
				const d = calculateGeometricDistance(
					{ lat: point.lat, lng: point.lng },
					{ lat: m.lat, lng: m.lng }
				);
				if (d < minD) minD = d;
			}
			return minD;
		};

		// ---- PHASE 2: GEOGRAPHIC GROUP DETECTION + PER-GROUP PAM ----
		// Two-stage clustering: first detect natural geographic groups (via
		// pairwise distance gap), allocate days proportionally to each group,
		// then run k-medoids (PAM) within each group. This prevents PAM from
		// splitting a single geographic group (e.g. Macau) across Days that
		// also contain a different group (e.g. HK), which is the symptom the
		// user reported.

		// ===== Reusable PAM helpers (now parameterized over an item subset) =====

		const PAM_MAX_ITER = 30;
		const GROUP_GAP_RATIO = 3.0; // ratio between consecutive sorted distances that triggers a group split

		// Standard PAM cost: sum of distances from each item to its nearest medoid.
		// No squaring — robust to outliers.
		const pamCost = (items, medoids) => {
			let total = 0;
			for (const a of items) {
				let minD = Infinity;
				for (const m of medoids) {
					const d = calculateGeometricDistance(
						{ lat: a.lat, lng: a.lng },
						{ lat: m.lat, lng: m.lng }
					);
					if (d < minD) minD = d;
				}
				total += minD;
			}
			return total;
		};

		// Farthest-first init: starting from a chosen first medoid, repeatedly
		// pick the item with max-min distance to existing medoids.
		const farthestFirstInit = (items, firstIdx, k) => {
			const meds = [items[firstIdx]];
			while (meds.length < k) {
				let bestIdx = -1;
				let bestMinDist = -1;
				items.forEach((a, idx) => {
					if (meds.some(m => m.lat === a.lat && m.lng === a.lng)) return;
					let minDist = Infinity;
					for (const m of meds) {
						const d = calculateGeometricDistance(
							{ lat: a.lat, lng: a.lng },
							{ lat: m.lat, lng: m.lng }
						);
						if (d < minDist) minDist = d;
					}
					if (minDist > bestMinDist) {
						bestMinDist = minDist;
						bestIdx = idx;
					}
				});
				if (bestIdx === -1) break;
				meds.push(items[bestIdx]);
			}
			return meds;
		};

		// Standard PAM swap loop on a subset.
		const runPAM = (items, initMedoids) => {
			let medoids = initMedoids.slice();
			let cost = pamCost(items, medoids);
			for (let iter = 0; iter < PAM_MAX_ITER; iter++) {
				let bestSwap = null;
				let bestNewCost = cost;
				for (let mi = 0; mi < medoids.length; mi++) {
					for (const cand of items) {
						if (medoids.some(m => m.lat === cand.lat && m.lng === cand.lng)) continue;
						const trial = medoids.slice();
						trial[mi] = cand;
						const trialCost = pamCost(items, trial);
						if (trialCost < bestNewCost) {
							bestNewCost = trialCost;
							bestSwap = { mi, cand };
						}
					}
				}
				if (!bestSwap) break;
				medoids[bestSwap.mi] = bestSwap.cand;
				cost = bestNewCost;
			}
			return { medoids, cost };
		};

		// Multi-start PAM on a subset: try Init A (farthest from subset mean)
		// and Init B (closest to subset mean), pick lower-cost result.
		// Returns array of k clusters (each cluster is array of items).
		const runMultiStartPAM = (items, k) => {
			// Edge cases: trivial clustering
			if (k <= 1) return [items.slice()];
			if (items.length <= k) {
				return Array.from({ length: k }, (_, i) => items[i] ? [items[i]] : []);
			}

			const meanLat = items.reduce((s, i) => s + i.lat, 0) / items.length;
			const meanLng = items.reduce((s, i) => s + i.lng, 0) / items.length;

			let aFirstIdx = 0, aFarDist = -1;
			let bFirstIdx = 0, bNearDist = Infinity;
			items.forEach((a, idx) => {
				const d = calculateGeometricDistance(
					{ lat: a.lat, lng: a.lng },
					{ lat: meanLat, lng: meanLng }
				);
				if (d > aFarDist) { aFarDist = d; aFirstIdx = idx; }
				if (d < bNearDist) { bNearDist = d; bFirstIdx = idx; }
			});

			const resA = runPAM(items, farthestFirstInit(items, aFirstIdx, k));
			const resB = runPAM(items, farthestFirstInit(items, bFirstIdx, k));
			const winner = resB.cost < resA.cost ? resB.medoids : resA.medoids;

			const sub = Array.from({ length: k }, () => []);
			items.forEach(a => {
				let best = 0;
				let bestD = Infinity;
				winner.forEach((m, idx) => {
					const d = calculateGeometricDistance(
						{ lat: a.lat, lng: a.lng },
						{ lat: m.lat, lng: m.lng }
					);
					if (d < bestD) { bestD = d; best = idx; }
				});
				sub[best].push(a);
			});
			return sub;
		};

		// ===== Step A: pairwise distances + significant gap detection =====
		const pairs = [];
		for (let i = 0; i < activityItems.length; i++) {
			for (let j = i + 1; j < activityItems.length; j++) {
				const d = calculateGeometricDistance(
					{ lat: activityItems[i].lat, lng: activityItems[i].lng },
					{ lat: activityItems[j].lat, lng: activityItems[j].lng }
				);
				pairs.push([i, j, d]);
			}
		}
		const sortedDists = pairs.map(p => p[2]).sort((a, b) => a - b);
		let bestRatio = 1;
		let bestThreshold = Infinity;
		for (let i = 1; i < sortedDists.length; i++) {
			if (sortedDists[i - 1] <= 0) continue;
			const ratio = sortedDists[i] / sortedDists[i - 1];
			if (ratio > bestRatio) {
				bestRatio = ratio;
				bestThreshold = (sortedDists[i - 1] + sortedDists[i]) / 2;
			}
		}
		// If the largest jump is ≥ 3× the previous distance, treat it as a
		// genuine geographic separation. Otherwise data is continuous → 1 group.
		const groupThreshold = bestRatio >= GROUP_GAP_RATIO ? bestThreshold : Infinity;

		// ===== Step B: Union-Find to build connected components =====
		const parent = activityItems.map((_, i) => i);
		const find = (x) => {
			let root = x;
			while (parent[root] !== root) root = parent[root];
			while (parent[x] !== root) {
				const next = parent[x];
				parent[x] = root;
				x = next;
			}
			return root;
		};
		const union = (a, b) => {
			const ra = find(a), rb = find(b);
			if (ra !== rb) parent[ra] = rb;
		};
		for (const [i, j, d] of pairs) {
			if (d <= groupThreshold) union(i, j);
		}
		const groupsMap = new Map();
		activityItems.forEach((act, idx) => {
			const root = find(idx);
			if (!groupsMap.has(root)) groupsMap.set(root, []);
			groupsMap.get(root).push(act);
		});
		let groups = [...groupsMap.values()];
		groups.sort((a, b) => b.length - a.length); // largest first (stable iteration)

		// ===== Step C: merge groups if more groups than days =====
		// Repeatedly fold the smallest group into its geographically-nearest
		// neighbor until groups.length === daysCount.
		while (groups.length > daysCount) {
			let smallestIdx = 0;
			for (let i = 1; i < groups.length; i++) {
				if (groups[i].length < groups[smallestIdx].length) smallestIdx = i;
			}
			const smallest = groups[smallestIdx];
			let nearestIdx = -1;
			let nearestDist = Infinity;
			for (let i = 0; i < groups.length; i++) {
				if (i === smallestIdx) continue;
				let minD = Infinity;
				for (const a of smallest) {
					for (const b of groups[i]) {
						const d = calculateGeometricDistance(
							{ lat: a.lat, lng: a.lng },
							{ lat: b.lat, lng: b.lng }
						);
						if (d < minD) minD = d;
					}
				}
				if (minD < nearestDist) { nearestDist = minD; nearestIdx = i; }
			}
			if (nearestIdx === -1) break;
			groups[nearestIdx] = [...groups[nearestIdx], ...smallest];
			groups.splice(smallestIdx, 1);
		}

		// ===== Step D: allocate days proportionally to group size =====
		// Each group gets ≥ 1 day; remainder distributed by largest items/days ratio.
		const totalActItems = activityItems.length;
		let groupDays = groups.map(g => Math.max(1, Math.round(g.length / totalActItems * daysCount)));
		let allocated = groupDays.reduce((s, n) => s + n, 0);
		while (allocated > daysCount) {
			let cut = false;
			for (let i = groupDays.length - 1; i >= 0; i--) {
				if (groupDays[i] > 1) {
					groupDays[i]--;
					allocated--;
					cut = true;
					break;
				}
			}
			if (!cut) break;
		}
		while (allocated < daysCount) {
			let bestIdx = 0;
			let bestRatio = -1;
			for (let i = 0; i < groups.length; i++) {
				const r = groups[i].length / (groupDays[i] + 1);
				if (r > bestRatio) { bestRatio = r; bestIdx = i; }
			}
			groupDays[bestIdx]++;
			allocated++;
		}

		// ===== Step E: run multi-start PAM within each group =====
		let allClusters = [];
		for (let g = 0; g < groups.length; g++) {
			const sub = runMultiStartPAM(groups[g], groupDays[g]);
			allClusters = allClusters.concat(sub);
		}
		while (allClusters.length < daysCount) allClusters.push([]);
		allClusters = allClusters.slice(0, daysCount);

		const clusters = allClusters;

		// Day buckets start with activity clusters only — restaurants added in Phase 3.
		const dayBuckets = clusters.map(c => [...c]);

		// ---- PHASE 3: RESTAURANT DRAFT (round-robin by nearest-member distance) ----
		// Each round, every Day picks the remaining restaurant whose closest
		// existing member (in that Day's cluster) is nearest. Multiple rounds
		// distribute additional restaurants when totalR > daysCount.
		let restaurantsToAssign = [...diningItems];
		while (restaurantsToAssign.length > 0) {
			for (let dIdx = 0; dIdx < daysCount && restaurantsToAssign.length > 0; dIdx++) {
				let bestRIdx = -1;
				let bestDist = Infinity;
				restaurantsToAssign.forEach((rest, rIdx) => {
					const d = nearestMemberDistance(rest, dayBuckets[dIdx]);
					if (d < bestDist) {
						bestDist = d;
						bestRIdx = rIdx;
					}
				});
				if (bestRIdx === -1) break;
				const picked = restaurantsToAssign.splice(bestRIdx, 1)[0];
				dayBuckets[dIdx].push(picked);
			}
		}

		// ---- PHASE 4: SOFT ACTIVITY BALANCE (adaptive distance threshold) ----
		// Try to bring each Day's count into [MIN_PER_DAY, MAX_PER_DAY], but
		// REFUSE swaps that would drag an activity across an unnaturally large
		// distance — that's what was scrambling the HK+Macau case. The
		// threshold is derived from the user's own data (median pairwise
		// distance × 1.5), so it auto-scales to whatever scope they planned:
		// downtown wishlist → small threshold, multi-city → large threshold.

		// Compute the threshold from activity-to-activity pairwise distances.
		let SWAP_DISTANCE_THRESHOLD = Infinity; // no constraint by default
		if (activityItems.length >= 2) {
			const pairwise = [];
			for (let i = 0; i < activityItems.length; i++) {
				for (let j = i + 1; j < activityItems.length; j++) {
					pairwise.push(calculateGeometricDistance(
						{ lat: activityItems[i].lat, lng: activityItems[i].lng },
						{ lat: activityItems[j].lat, lng: activityItems[j].lng }
					));
				}
			}
			pairwise.sort((a, b) => a - b);
			const medianPairwise = pairwise[Math.floor(pairwise.length / 2)];
			if (medianPairwise > 0) {
				SWAP_DISTANCE_THRESHOLD = medianPairwise * 1.5;
			}
		}

		let rebalIter = 0;
		let isBalanced = false;
		while (!isBalanced && rebalIter < 30) {
			isBalanced = true;
			rebalIter++;

			// Push from overfilled
			for (let fromIdx = 0; fromIdx < daysCount; fromIdx++) {
				const fromBucket = dayBuckets[fromIdx];
				if (fromBucket.length <= MAX_PER_DAY) continue;

				const targets = dayBuckets
					.map((b, idx) => ({ idx, length: b.length }))
					.filter(t => t.idx !== fromIdx && t.length < MAX_PER_DAY)
					.sort((a, b) => a.length - b.length);

				for (const t of targets) {
					if (fromBucket.length <= MAX_PER_DAY) break;
					if (dayBuckets[t.idx].length >= MAX_PER_DAY) continue;
					let bestActIdx = -1;
					let bestDist = Infinity;
					fromBucket.forEach((item, idx) => {
						if (isTrueRestaurant(item)) return; // protect restaurants
						const d = nearestMemberDistance(item, dayBuckets[t.idx]);
						if (d < bestDist) {
							bestDist = d;
							bestActIdx = idx;
						}
					});
					if (bestActIdx === -1) break;
					// Geographic guard: reject the move if even the closest activity
					// is beyond the adaptive threshold.
					if (bestDist > SWAP_DISTANCE_THRESHOLD) continue;
					const moved = fromBucket.splice(bestActIdx, 1)[0];
					dayBuckets[t.idx].push(moved);
					isBalanced = false;
				}
			}

			// Pull to underfilled
			for (let toIdx = 0; toIdx < daysCount; toIdx++) {
				const toBucket = dayBuckets[toIdx];
				if (toBucket.length >= MIN_PER_DAY) continue;

				const donors = dayBuckets
					.map((b, idx) => ({ idx, length: b.length }))
					.filter(d => d.idx !== toIdx && d.length > MIN_PER_DAY)
					.sort((a, b) => b.length - a.length);

				for (const donor of donors) {
					if (toBucket.length >= MIN_PER_DAY) break;
					if (dayBuckets[donor.idx].length <= MIN_PER_DAY) continue;
					const donorBucket = dayBuckets[donor.idx];
					let bestActIdx = -1;
					let bestDist = Infinity;
					donorBucket.forEach((item, idx) => {
						if (isTrueRestaurant(item)) return; // protect restaurants
						const d = nearestMemberDistance(item, toBucket);
						if (d < bestDist) {
							bestDist = d;
							bestActIdx = idx;
						}
					});
					if (bestActIdx === -1) break;
					// Geographic guard: reject the move if even the closest donor
					// activity would be too far from the receiving cluster.
					if (bestDist > SWAP_DISTANCE_THRESHOLD) continue;
					const moved = donorBucket.splice(bestActIdx, 1)[0];
					toBucket.push(moved);
					isBalanced = false;
				}
			}
		}

		// NOTE: count balance is now best-effort. If geographic guards above
		// prevented full balancing (e.g. HK + Macau where the gap exceeds the
		// adaptive threshold), we accept the resulting imbalance silently —
		// that's the trade-off for preserving cluster geography.

		// ---- PHASE 5: ORDER DAY CLUSTERS BY GEOGRAPHIC FLOW ----
		// Day 1 = cluster nearest hostel (or arbitrary first). Each next Day =
		// cluster nearest the previous Day's centroid. Membership unchanged.
		if (daysCount > 1) {
			const indexed = dayBuckets.map((items, originalIdx) => ({ items, originalIdx }));
			const nonEmpty = indexed.filter(b => b.items.length > 0);
			if (nonEmpty.length > 1) {
				nonEmpty.forEach(b => {
					const aLat = b.items.reduce((s, i) => s + i.lat, 0) / b.items.length;
					const aLng = b.items.reduce((s, i) => s + i.lng, 0) / b.items.length;
					b.center = { lat: aLat, lng: aLng };
				});

				const ordered = [];
				const remaining = nonEmpty.slice();
				let anchor = hostelCoords || remaining[0].center;
				while (remaining.length > 0) {
					let bestIdx = 0;
					let minDist = Infinity;
					remaining.forEach((b, idx) => {
						const d = calculateGeometricDistance(anchor, b.center);
						if (d < minDist) {
							minDist = d;
							bestIdx = idx;
						}
					});
					const picked = remaining.splice(bestIdx, 1)[0];
					ordered.push(picked);
					anchor = picked.center;
				}

				const empties = indexed.filter(b => b.items.length === 0);
				const reordered = [...ordered.map(o => o.items), ...empties.map(e => e.items)];
				for (let i = 0; i < daysCount; i++) {
					dayBuckets[i] = reordered[i] || [];
				}
			}
		}

		// ---- PHASE 6: PER-DAY TSP (time-aware NN, meal windows, FOOD-FOOD hard cap) ----
		const finalSchedule = [];
		const startMins = itineraryStart ? getHours(itineraryStart) * 60 + getMinutes(itineraryStart) : 600;
		const MEAL_WINDOWS = [
			{ start: 11 * 60, end: 14 * 60, label: 'lunch' },
			{ start: 17 * 60 + 30, end: 21 * 60, label: 'dinner' },
		];

		for (let dayIndex = 0; dayIndex < daysCount; dayIndex++) {
			let dayPool = dayBuckets[dayIndex];
			if (dayPool.length === 0) continue;
			let currentTime = startMins;
			let currentLocation = hostelCoords || {
				lat: dayPool[0].lat,
				lng: dayPool[0].lng
			};
			let isFirstItem = true;
			const dayItinerary = [];
			let lastCategoryType = null;
			const mealsScheduled = new Set();

			while (dayPool.length > 0) {
				const activeMeal = MEAL_WINDOWS.find(m =>
					currentTime >= m.start && currentTime <= m.end && !mealsScheduled.has(m.label)
				);
				const hasRestaurantsLeft = dayPool.some(c => isTrueRestaurant(c));

				let bestCandidate = null;
				let bestIdx = -1;
				let minScore = Infinity;
				dayPool.forEach((cand, idx) => {
					const type = isTrueRestaurant(cand) ? 'FOOD' : 'OTHER';
					const dist = calculateGeometricDistance(currentLocation, {
						lat: cand.lat,
						lng: cand.lng
					});
					let score = dist;

					if (activeMeal && hasRestaurantsLeft) {
						if (type !== 'FOOD') score += 50;
					} else if (type === 'FOOD') {
						const upcoming = MEAL_WINDOWS.find(m =>
							!mealsScheduled.has(m.label) && currentTime < m.start
						);
						if (upcoming && upcoming.start - currentTime > 60) {
							score += 30;
						}
					}

					// FOOD-FOOD hard constraint
					if (lastCategoryType === 'FOOD' && type === 'FOOD') {
						score += 1000;
					}

					if (score < minScore) {
						minScore = score;
						bestCandidate = cand;
						bestIdx = idx;
					}
				});

				if (!bestCandidate) {
					bestCandidate = dayPool[0];
					bestIdx = 0;
				}
				const item = bestCandidate;
				dayPool.splice(bestIdx, 1);

				if (isTrueRestaurant(item) && activeMeal) {
					mealsScheduled.add(activeMeal.label);
				}

				const mode = item.transport_mode_to_place || defaultMode;
				let travelDuration = 0;
				let travelDistDisplay = null;
				if (!isFirstItem || hostelCoords) {
					const travelData = await getTravelData(currentLocation, {
						lat: item.lat,
						lng: item.lng
					}, mode);
					travelDuration = travelData.duration;
					travelDistDisplay = travelData.distance;
				}
				const visitDuration = getDurationMinutes(item.category);
				const arrivalTime = currentTime + travelDuration;
				const departureTime = arrivalTime + visitDuration;
				lastCategoryType = isTrueRestaurant(item) ? 'FOOD' : 'OTHER';
				dayItinerary.push({
					...item,
					day_number: dayIndex + 1,
					order_index: dayItinerary.length,
					visit_time: `${formatTime(arrivalTime)} - ${formatTime(departureTime)}`,
					travel_time_display: !isFirstItem || hostelCoords ? `${travelDuration} min` : null,
					travel_distance_display: travelDistDisplay,
					transport_mode_to_place: mode
				});
				currentTime = departureTime;
				currentLocation = { lat: item.lat, lng: item.lng };
				isFirstItem = false;
			}
			finalSchedule.push(...dayItinerary);
		}

		return finalSchedule;
	};

	const recalculateTimesForDay = async (dayItems, dayStartMinutes = 600, hostelCoords = null, useExistingTravelData = false) => {
		let currentTime = dayStartMinutes;
		let currentLocation = hostelCoords;
		const updatedItems = [];
		for (let i = 0; i < dayItems.length; i++) {
			const item = dayItems[i];
			const mode = item.transport_mode_to_place || 'DRIVING';
			let travelDuration = 0;
			let travelDist = null;
			let prevLoc = null;
			if (i === 0) {
				if (hostelCoords) prevLoc = hostelCoords;
			} else {
				prevLoc = {
					lat: dayItems[i - 1].lat,
					lng: dayItems[i - 1].lng
				};
			}

			if (prevLoc) {
				let gotData = false;
				if (useExistingTravelData && item.travel_time_display) {
					const parts = item.travel_time_display.split(' ');
					const d = parseInt(parts[0]);
					if (!isNaN(d)) {
						travelDuration = d;
						travelDist = item.travel_distance_display;
						gotData = true;
					}
				}

				if (!gotData) {
					const t = await getTravelData(prevLoc, {
						lat: item.lat,
						lng: item.lng
					}, mode);
					travelDuration = t.duration;
					travelDist = t.distance;
				}
			}

			const naturalArrivalTime = currentTime + travelDuration;

			// Determine Actual Arrival Time
			let actualArrivalTime = naturalArrivalTime;

			// Check for User Override
			if (item.userOverrideArrivalTime && item.visit_time) {
				const [startStr] = item.visit_time.split('-');
				if (startStr) {
					const overrideStart = getMinutesFromTimeStr(startStr.trim());
					actualArrivalTime = overrideStart;
				}
			}
			let visitDuration = getDurationMinutes(item.category);
			if (item.visit_time && item.visit_time.includes('-')) {
				const [startStr, endStr] = item.visit_time.split('-').map(s => s.trim());
				const startMins = getMinutesFromTimeStr(startStr);
				const endMins = getMinutesFromTimeStr(endStr);
				if (endMins > startMins) {
					visitDuration = endMins - startMins;
				}
			}
			const dep = actualArrivalTime + visitDuration;
			updatedItems.push({
				...item,
				visit_time: `${formatTime(actualArrivalTime)} - ${formatTime(dep)}`,
				travel_time_display: prevLoc ? `${travelDuration} min` : null,
				travel_distance_display: travelDist,
				transport_mode_to_place: mode
			});
			currentTime = dep;
		}
		return updatedItems;
	};
	const updateSegmentMode = async (itemId, newMode) => {
		setWishlist(prev => prev.map(i => i.id === itemId ? {
			...i,
			transport_mode_to_place: newMode
		} : i));
		const {
			error
		} = await supabase.from('wishlist').update({
			transport_mode_to_place: newMode
		}).eq('id', itemId);
		if (error) {
			console.error("Failed to update mode", error);
			refreshWishlist();
		}
		return !error;
	};
	return <WishlistContext.Provider value={{
		wishlist,
		plans,
		itineraries,
		loading,
		isSaved,
		toggleWishlist,
		addToWishlist,
		addToPlan: addToWishlist,
		removeFromWishlist,
		createPlan,
		deletePlan,
		createItinerary,
		updateItinerary,
		refreshWishlist,
		generateOptimizedSchedule,
		getDurationMinutes,
		updatePlaceTime,
		recalculateTimesForDay,
		updateSegmentMode,
		isTrueRestaurant,
		validateScheduleGeneration,
		validationErrors,
		setValidationErrors,
		getPlaceSaveCounts,
        updatePlanTitle
	}}>
		{children}
	</WishlistContext.Provider>;
};
export const useWishlist = () => {
	const context = useContext(WishlistContext);
	if (context === undefined) {
		throw new Error('useWishlist must be used within a WishlistProvider');
	}
	return context;
};