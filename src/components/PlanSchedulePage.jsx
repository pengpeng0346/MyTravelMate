import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import {
	ArrowLeft,
	Map as MapIcon,
	Calendar,
	GripVertical,
	MoreHorizontal,
	Navigation,
	MapPin,
	CalendarDays,
	Plus,
	Sparkles,
	Save,
	RotateCcw,
	Filter,
	Clock,
	Hourglass,
	Edit2,
	Footprints,
	Hotel,
	Car,
	Bus,
	Bike,
	ChevronDown,
	ChevronUp,
	Check,
	Loader2,
	ArrowLeftRight,
	Settings2,
    Share2,
    Info,
    GripHorizontal
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useWishlist } from '@/contexts/WishlistContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/lib/customSupabaseClient';
import {
	DndContext,
	closestCenter,
	KeyboardSensor,
	PointerSensor,
    TouchSensor,
	useSensor,
	useSensors,
	DragOverlay,
	defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import {
	arrayMove,
	SortableContext,
	sortableKeyboardCoordinates,
	verticalListSortingStrategy,
	useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { format, addDays, differenceInDays, parseISO, getHours, getMinutes } from 'date-fns';
import { cn } from '@/lib/utils';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
	DropdownMenuSeparator,
	DropdownMenuLabel
} from "@/components/ui/dropdown-menu";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
	DialogDescription
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from "@/components/ui/use-toast";
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { useGooglePlacePhoto } from '@/hooks/useGooglePlacePhoto';
import { motion, AnimatePresence } from 'framer-motion';

// --- Constants ---
const DAY_COLORS = [
	'#2563eb', // Blue (Day 1)
	'#dc2626', // Red (Day 2)
	'#16a34a', // Green (Day 3)
	'#d97706', // Orange (Day 4)
	'#9333ea', // Purple (Day 5)
	'#db2777', // Pink (Day 6)
	'#4b5563'  // Gray (Day 7+)
];

// --- Sortable Item Component (Place) ---
const SortablePlaceCard = ({ item, index, isOverlay = false, durationMinutes, onEditTime, onModeChange, onDelete, globalTransportMode, t }) => {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ 
        id: item.id, 
        data: { ...item, type: 'Place' } 
    });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.3 : 1,
        // Removed touchAction: 'none' to allow scrolling on mobile
	};
	
	// Use our new hook to get the best possible photo URL
	const photoUrl = useGooglePlacePhoto(item);

	const isRange = item.visit_time && item.visit_time.includes('-');

    // Calculate actual duration from visit_time if available
    let displayDuration = durationMinutes;
    if (item.visit_time && item.visit_time.includes('-')) {
        const [start, end] = item.visit_time.split('-').map(s => s.trim());
        const [h1, m1] = start.split(':').map(Number);
        const [h2, m2] = end.split(':').map(Number);
        if (!isNaN(h1) && !isNaN(m1) && !isNaN(h2) && !isNaN(m2)) {
            let diff = (h2 * 60 + m2) - (h1 * 60 + m1);
            if (diff < 0) diff += 24 * 60;
            displayDuration = diff;
        }
    }

	// Format duration for display (e.g. 90 -> 1.5 hrs)
    // Using toFixed(1) to avoid long decimals for arbitrary times
	const durationText = displayDuration ? `${parseFloat((displayDuration / 60).toFixed(1))} hrs` : '';

	const currentMode = item.transport_mode_to_place || globalTransportMode;

	const TransportIcon = {
		DRIVING: Car,
		TRANSIT: Bus,
		WALKING: Footprints,
		BICYCLING: Bike
	}[currentMode] || Car;

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={cn(
				"group relative pl-3 sm:pl-8 pb-4 sm:pb-6 last:pb-0",
				isOverlay && "opacity-100 z-50 pl-0 pb-0"
			)}
		>
			{!isOverlay && (
				<>
					<div className="absolute left-[6px] sm:left-[11px] top-8 bottom-[-8px] w-[2px] bg-gray-100 group-last:hidden" />

					<div className="absolute -left-[5px] sm:left-0 top-4 h-6 w-6 rounded-full bg-white border-[3px] border-blue-100 shadow-sm flex items-center justify-center z-10 group-hover:border-blue-500 transition-colors">
						<div className="w-2 h-2 rounded-full bg-blue-600" />
					</div>

                    {/* Transport Button - Improved visibility for mobile */}
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<button className={cn(
								"absolute -left-2 sm:-left-2 -top-6 sm:-top-8 min-w-[100px] sm:min-w-[140px] flex items-center gap-1.5 text-[10px] text-gray-500 bg-white/95 px-2 py-1 sm:py-0.5 rounded-full shadow-sm border border-gray-200 sm:border-gray-100 backdrop-blur-[2px] z-20 hover:bg-gray-50 hover:border-blue-200 transition-all cursor-pointer outline-none focus:ring-1 focus:ring-blue-200 group/travel",
                                // More prominent on mobile, shifted right to clear timeline line
                                "ml-7 sm:ml-0",
								// If no data is available yet (and it's not explicitly hidden), keep it visible to prevent layout shift
								(!item.travel_time_display && !item.travel_distance_display && index === 0) ? "hidden" : "flex"
							)}>
								<TransportIcon className="w-3 h-3 text-blue-500 shrink-0" />
								<span className="font-medium truncate max-w-[80px] sm:max-w-none">
									{item.travel_time_display || t('schedule.calculating')}
								</span>
								{item.travel_distance_display && (
                                    // Removed 'hidden sm:inline-flex' to show on mobile too
									<span className="flex items-center whitespace-nowrap">
										<span className="text-gray-300 mx-1">•</span>
										<span>{item.travel_distance_display}</span>
									</span>
								)}
								<ChevronDown className="w-2 h-2 text-gray-400 opacity-100 sm:opacity-0 group-hover/travel:opacity-100 transition-opacity ml-auto sm:ml-1" />
							</button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start" className="w-[180px]">
							<DropdownMenuItem className="text-xs cursor-pointer gap-2" onClick={() => onModeChange(item, 'DRIVING')}>
								<Car className="w-3 h-3 text-gray-500" /> Driving
							</DropdownMenuItem>
							<DropdownMenuItem className="text-xs cursor-pointer gap-2" onClick={() => onModeChange(item, 'TRANSIT')}>
								<Bus className="w-3 h-3 text-gray-500" /> Public Transit
							</DropdownMenuItem>
							<DropdownMenuItem className="text-xs cursor-pointer gap-2" onClick={() => onModeChange(item, 'WALKING')}>
								<Footprints className="w-3 h-3 text-gray-500" /> Walking
							</DropdownMenuItem>
							<DropdownMenuItem className="text-xs cursor-pointer gap-2" onClick={() => onModeChange(item, 'BICYCLING')}>
								<Bike className="w-3 h-3 text-gray-500" /> Cycling
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</>
			)}

			<div className={cn(
				"relative bg-white rounded-xl border border-gray-100 p-3 sm:p-4 shadow-sm transition-all hover:shadow-md hover:border-blue-200/50",
				isDragging && "opacity-50",
				isOverlay && "shadow-xl ring-1 ring-black/5 rotate-2 scale-105 cursor-grabbing"
			)}>
				<div className="flex gap-3 sm:gap-4">
                    {/* Drag Handle - Always visible on mobile */}
					<div
						{...attributes}
						{...listeners}
						className={cn(
                            "absolute left-2 top-1/2 -translate-y-1/2 p-2 -ml-2 text-gray-300 hover:text-gray-500 cursor-grab active:cursor-grabbing opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity z-10",
                            // Ensure larger touch target on mobile and prevent scroll on handle to allow drag
                            "touch-none"
                        )}
					>
						<GripVertical className="w-5 h-5 sm:w-4 sm:h-4" />
					</div>

					<div className="flex-shrink-0 w-28 text-right pt-0.5 hidden sm:flex flex-col items-end gap-1">
						<button
							onClick={(e) => { e.stopPropagation(); onEditTime && onEditTime(item); }}
							className={cn(
								"flex flex-col items-end group/time transition-opacity hover:opacity-80",
								!isRange && "opacity-50"
							)}
						>
							{isRange ? (
								<>
									<div className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold whitespace-nowrap border border-blue-100 shadow-sm flex items-center gap-1">
										{item.visit_time}
										<Edit2 className="w-2 h-2 opacity-0 group-hover/time:opacity-100" />
									</div>
									{durationText && (
										<div className="flex items-center text-[10px] text-gray-400 font-medium">
											<Hourglass className="w-3 h-3 mr-1" />
											{durationText}
										</div>
									)}
								</>
							) : (
								<>
									<span className="block text-sm font-bold text-gray-900">
										{item.visit_time || t('schedule.setTime')}
									</span>
									<span className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
										{t('schedule.clickToEdit')}
									</span>
								</>
							)}
						</button>
					</div>

					<div className="flex-shrink-0 w-16 h-16 sm:w-24 sm:h-24 rounded-lg overflow-hidden bg-gray-100 border border-gray-100 shadow-sm relative group/image ml-6 sm:ml-0">
						{photoUrl ? (
							<img
								src={photoUrl}
								alt={item.place_name}
								className="w-full h-full object-cover transition-transform duration-500 group-hover/image:scale-110"
							/>
						) : (
							<div className="w-full h-full flex items-center justify-center text-gray-300">
								<MapPin className="w-6 h-6" />
							</div>
						)}
					</div>

					<div className="flex-grow min-w-0 flex flex-col justify-center py-0.5">
						<div className="flex justify-between items-start gap-2">
							<div className="min-w-0 flex-1">
								<h3 className="font-bold text-gray-900 truncate pr-1 sm:pr-4 text-sm sm:text-lg leading-tight">
									{item.place_name}
								</h3>

								{item.category && (
									<span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] sm:text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/20 mt-1 mb-1">
										{item.category}
									</span>
								)}

								<div className="flex items-center text-xs text-gray-500 mt-0.5 sm:mt-1 mb-1 sm:mb-2">
									<MapPin className="w-3 h-3 mr-1 text-gray-400 flex-shrink-0" />
									<span className="truncate max-w-[150px] sm:max-w-[200px]">{item.location}</span>
								</div>

								<div className="sm:hidden flex flex-wrap items-center gap-2 mt-1">
									<button
										onClick={(e) => { e.stopPropagation(); onEditTime && onEditTime(item); }}
										className="flex items-center text-xs text-blue-600 font-medium active:bg-blue-50 rounded px-1 -ml-1 py-1"
									>
										<Clock className="w-3 h-3 mr-1" />
										{item.visit_time || t('schedule.setTime')}
										<Edit2 className="w-3 h-3 ml-1 opacity-70" />
									</button>
								</div>
							</div>

							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button variant="ghost" size="icon" className="h-8 w-8 -mr-2 text-gray-400 hover:text-gray-600">
										<MoreHorizontal className="w-5 h-5" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuItem onClick={() => onEditTime && onEditTime(item)}>{t('schedule.editTime')}</DropdownMenuItem>
									<DropdownMenuItem className="text-red-600" onClick={() => onDelete && onDelete(item)}>{t('schedule.remove')}</DropdownMenuItem>
								</DropdownMenuContent>
							</DropdownMenu>
						</div>

						{item.description && (
							<p className="text-xs sm:text-sm text-gray-600 line-clamp-2 bg-gray-50/80 p-1.5 sm:p-2 rounded-md border border-gray-100/50 mt-1 sm:mt-2 hidden sm:block">
								{item.description}
							</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

// --- Sortable Day Component ---
const SortableDay = ({ dayNum, children }) => {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging
	} = useSortable({ 
        id: `day-${dayNum}`, 
        data: { type: 'Day', dayNum } 
    });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
		opacity: isDragging ? 0.3 : 1,
		zIndex: isDragging ? 100 : 'auto',
	};

	return (
		<div ref={setNodeRef} style={style} className={cn("relative mb-8 rounded-xl transition-all", isDragging && "bg-gray-50/50 shadow-lg border-2 border-dashed border-indigo-200")}>
			{children(listeners, attributes)}
		</div>
	);
};

const dropAnimation = {
	sideEffects: defaultDropAnimationSideEffects({
		styles: {
			active: {
				opacity: '0.4',
			},
		},
	}),
};

// --- Main Schedule Page Component ---
const PlanSchedulePage = () => {
	const { planId } = useParams();
	const navigate = useNavigate();
	const { toast } = useToast();
	const { t } = useLanguage();
	const {
		plans,
		wishlist,
		itineraries,
		refreshWishlist,
		generateOptimizedSchedule,
		getDurationMinutes,
		addToWishlist,
        removeFromWishlist
	} = useWishlist();

	const [activeId, setActiveId] = useState(null);
	const [scheduleItems, setScheduleItems] = useState([]);
	const [isGeneratedPreview, setIsGeneratedPreview] = useState(false);
	const [originalItems, setOriginalItems] = useState([]);
	const [showRestaurantWarning, setShowRestaurantWarning] = useState(false);
	const [showMapModal, setShowMapModal] = useState(false);
	const [activeDayFilter, setActiveDayFilter] = useState('all');
	const [transportMode, setTransportMode] = useState('DRIVING');
	const [recalcTrigger, setRecalcTrigger] = useState(0);
	const [swapSourceDay, setSwapSourceDay] = useState(null);

	// New states for manual save
	const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
	const [isSaving, setIsSaving] = useState(false);

	// Loading state for Time Edit
	const [isTimeSaving, setIsTimeSaving] = useState(false);

	const [showHostelModal, setShowHostelModal] = useState(false);
	const hostelInputRef = useRef(null);

	const [editingItem, setEditingItem] = useState(null);
	const [timeStartTime, setTimeStartTime] = useState("10:00");
	const [timeEndTime, setTimeEndTime] = useState("12:00");

	// Nearby Recommendations State
	const [showNearbyModal, setShowNearbyModal] = useState(false);
	const [nearbyPlaces, setNearbyPlaces] = useState([]);
	const [addedNearbyPlaces, setAddedNearbyPlaces] = useState([]);
    const [itemToDelete, setItemToDelete] = useState(null);

	const mapContainerRef = useRef(null);
	const [mapInstance, setMapInstance] = useState(null);
	const markersRef = useRef([]);
	const infoWindowRef = useRef(null);
	const structureRef = useRef('');

    // SESSION STORAGE CACHE KEY
    const SESSION_CACHE_KEY = `travel_cache_${planId}`;

    // About Schedule Section State
    const [isAboutScheduleOpen, setIsAboutScheduleOpen] = useState(() => {
        if (typeof window !== 'undefined') {
            const saved = localStorage.getItem('mytravelmate_schedule_about_open');
            return saved !== null ? JSON.parse(saved) : true;
        }
        return true;
    });

    const toggleAboutSchedule = () => {
        const newState = !isAboutScheduleOpen;
        setIsAboutScheduleOpen(newState);
        localStorage.setItem('mytravelmate_schedule_about_open', JSON.stringify(newState));
    };

	const plan = plans.find(p => p.id === planId);
	const itinerary = itineraries.find(i => i.plan_id === planId);

    // Added TouchSensor for mobile drag and drop support
	const sensors = useSensors(
		useSensor(PointerSensor, {
			activationConstraint: {
				distance: 8,
			}
		}),
        useSensor(TouchSensor, {
            activationConstraint: {
                delay: 250, // Slight delay to prevent accidental drags while scrolling
                tolerance: 5,
            },
        }),
		useSensor(KeyboardSensor, {
			coordinateGetter: sortableKeyboardCoordinates,
		})
	);

	const startDate = itinerary ? parseISO(itinerary.start_date) : new Date();
	const endDate = itinerary ? parseISO(itinerary.end_date) : addDays(new Date(), 3);
	const totalDays = itinerary ? differenceInDays(parseISO(itinerary.end_date), startDate) + 1 : 3;
    
    // Define days array for JSX usage
    const days = useMemo(() => Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1), [totalDays]);

    // Ordered Days State for visual reordering
    const [orderedDays, setOrderedDays] = useState(() => Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1));

    useEffect(() => {
        setOrderedDays(Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1));
    }, [totalDays]);

	useEffect(() => {
		const style = document.createElement('style');
		style.innerHTML = `
      .pac-container {
        z-index: 10000 !important;
        pointer-events: auto !important;
      }
    `;
		document.head.appendChild(style);
		return () => {
			if (document.head.contains(style)) {
				document.head.removeChild(style);
			}
		};
	}, []);

	useEffect(() => {
		if (isGeneratedPreview) return;

		// If we have unsaved changes, we don't want to overwrite local state with DB state
		// unless the user refreshed specifically or navigated back.
		if (hasUnsavedChanges) return;

		const items = wishlist.filter(w => w.plan_id === planId);
		const sorted = [...items]
            .sort((a, b) => {
			    if ((a.day_number || 1) !== (b.day_number || 1)) return (a.day_number || 1) - (b.day_number || 1);
			    return (a.order_index || 0) - (b.order_index || 0);
		    })
            .map(item => ({
                ...item,
                // Initialize userOverrideArrivalTime from database column is_manual_time
                userOverrideArrivalTime: item.is_manual_time === true
            }));
            
		setScheduleItems(sorted);
		setOriginalItems(sorted);
	}, [wishlist, planId, isGeneratedPreview, hasUnsavedChanges]);

	useEffect(() => {
		if (plan && plan.transport_mode) {
			setTransportMode(plan.transport_mode);
		}
	}, [plan]);

	// --- Local Route Calculation Logic ---
	const calculateDayRoutes = async (dayItems, dayStartMins, hostel, useExisting) => {
		const google = await loadGoogleMaps();
		const service = new google.maps.DistanceMatrixService(); // Reverted to DistanceMatrixService

		// Ensure sorted by order
		const sorted = [...dayItems].sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
		const processed = [];
		let currentMinutes = dayStartMins;

		// Map internal modes to Google Maps TravelMode
		const modeMap = {
			'DRIVING': google.maps.TravelMode.DRIVING,
			'TRANSIT': google.maps.TravelMode.TRANSIT,
			'WALKING': google.maps.TravelMode.WALKING,
			'BICYCLING': google.maps.TravelMode.BICYCLING
		};

        const parseTimeStr = (tStr) => {
            if (!tStr) return 0;
            const [h, m] = tStr.split(':').map(Number);
            return h * 60 + m;
        };

		for (let i = 0; i < sorted.length; i++) {
			const item = { ...sorted[i] };
			
			// Determine Origin
			let origin = null;
			if (i === 0) {
				if (hostel) origin = { lat: hostel.lat, lng: hostel.lng };
			} else {
				const prev = processed[i - 1]; // Use processed to ensure we have the chain
				origin = { lat: prev.lat, lng: prev.lng };
			}

			const dest = { lat: item.lat, lng: item.lng };
			const mode = item.transport_mode_to_place || transportMode;
			const gMode = modeMap[mode] || google.maps.TravelMode.DRIVING;

			let travelMinutes = 0;
			let travelText = "";
			let distanceText = "";

			// Logic: If useExisting is true, try to reuse existing travel info to save API calls
			// BUT, if the mode is TRANSIT and it looks like a dummy value (15 min/1 km), force recalc
			const looksLikeDummy = item.travel_time_display === "15 min" && item.travel_distance_display === "1 km";
			const canReuse = useExisting && item.travel_time_display && !looksLikeDummy && item.travel_minutes !== undefined;
			
			if (canReuse) {
				travelMinutes = item.travel_minutes || 0;
				travelText = item.travel_time_display;
				distanceText = item.travel_distance_display;
			} else if (origin && dest && dest.lat && dest.lng) {
				try {
					// Add a small delay to avoid rate limits
					await new Promise(r => setTimeout(r, 150));

					const result = await new Promise((resolve, reject) => {
                        const request = {
                            origins: [origin],
                            destinations: [dest],
                            travelMode: gMode,
                            unitSystem: google.maps.UnitSystem.METRIC,
                        };

                        // Add transit options specifically for TRANSIT mode to ensure better results
                        if (gMode === google.maps.TravelMode.TRANSIT) {
                            request.transitOptions = {
                                departureTime: new Date() // Use current time for estimation
                            };
                        }

                        service.getDistanceMatrix(request, (response, status) => {
                            if (status === 'OK') resolve(response);
                            else reject(status);
                        });
                    });
					
                    if (result.rows[0].elements[0].status === "OK") {
                        const element = result.rows[0].elements[0];
                        travelMinutes = Math.ceil(element.duration.value / 60);
                        travelText = element.duration.text;
                        distanceText = element.distance.text;
                    } else {
                        // Element not found or other status
                        const status = result.rows[0].elements[0].status;
                        console.warn(`Distance Matrix element status: ${status}`);
                        
                        // REMOVED DUMMY VALUES: Use actual status indication
                        travelMinutes = 0;
                        if (status === 'ZERO_RESULTS') {
                            travelText = "No Transit";
                            distanceText = "-";
                        } else {
                            travelText = "Error";
                            distanceText = "-";
                        }
                    }

				} catch (err) {
					console.warn(`Route calculation failed for ${item.place_name}:`, err);
					// Fallback
					travelMinutes = 0;
					travelText = "Error";
					distanceText = "-";
				}
			}

			// Store the calculated minutes for future caching
			item.travel_minutes = travelMinutes;
			item.travel_time_display = travelText;
			item.travel_distance_display = distanceText;

			// Calculate Visit Times
			let arrival, departure;

            // RESPECT USER OVERRIDE
            if (item.userOverrideArrivalTime && item.visit_time && item.visit_time.includes('-')) {
                 const parts = item.visit_time.split('-');
                 arrival = parseTimeStr(parts[0].trim());
                 departure = parseTimeStr(parts[1].trim());
                 // We keep item.visit_time as is
            } else {
                 // AUTO CALCULATION
                 // Start Time = Previous End + Travel
                 arrival = currentMinutes + travelMinutes;
                 const duration = getDurationMinutes(item.category) || 90;
                 departure = arrival + duration;

                 const fmt = (m) => {
                    let h = Math.floor(m / 60);
                    const min = Math.floor(m % 60);
                    // Handle day overflow visually if needed, but for now wrap to 24h
                    if (h >= 24) h = h % 24; 
                    return `${h.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
                 };
                 
                 item.visit_time = `${fmt(arrival)} - ${fmt(departure)}`;
            }
			
			currentMinutes = departure;
			processed.push(item);
		}

		return processed;
	};


	useEffect(() => {
		if (!scheduleItems.length) return;
        
        // Use default ordered days (1, 2, 3...) for calculation context
        const days = Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1);

		let isMounted = true;
		let isCancelled = false;

		const runRecalculation = async () => {
            // 1. Generate Signature
            // Includes: Plan Accommodation, Itinerary Start, and Items (Order, Day, Mode, ID, Manual Override)
            const startDateSig = itinerary?.start_date ? format(parseISO(itinerary.start_date), 'yyyy-MM-dd HH:mm') : 'default';
            const accSig = `${plan?.accommodation_lat?.toFixed(5) || ''}|${plan?.accommodation_lng?.toFixed(5) || ''}`;
            
            // Signature must capture all inputs to the calculation
            const itemsSig = scheduleItems.map(i => 
                // CHANGED: Include full visit_time in signature if manual override, to catch duration changes
                `${i.id}|${i.day_number || 1}|${i.order_index}|${i.transport_mode_to_place}|${i.userOverrideArrivalTime ? '1' : '0'}|${i.userOverrideArrivalTime ? (i.visit_time || '') : ''}|${i.lat?.toFixed(5)}|${i.lng?.toFixed(5)}`
            ).join('||');

            const currentStructure = `${startDateSig}::${accSig}::${itemsSig}`;

            // 2. Check Session Cache
            let cachedData = null;
            try {
                const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
                if (raw) cachedData = JSON.parse(raw);
            } catch (e) { console.error("Cache parse error", e); }

            if (cachedData && cachedData.signature === currentStructure) {
                // CACHE HIT
                const cacheMap = cachedData.travelMap; // id -> { travel_minutes, travel_time_display, travel_distance_display, visit_time }

                // Read CURRENT scheduleItems (not the useEffect closure) so we
                // recover from wishlist refetches that wipe travel_time_display
                // after Supabase token refresh on tab return.
                setScheduleItems(currentItems => {
                    const enrichedItems = currentItems.map(item => {
                        const cached = cacheMap[item.id];
                        if (cached) {
                            return {
                                ...item,
                                travel_minutes: cached.travel_minutes,
                                travel_time_display: cached.travel_time_display,
                                travel_distance_display: cached.travel_distance_display,
                                visit_time: cached.visit_time
                            };
                        }
                        return item;
                    });

                    const hasDiff = enrichedItems.some((newItem, idx) => {
                        const oldItem = currentItems[idx];
                        if (!oldItem) return true;
                        return (
                            oldItem.visit_time !== newItem.visit_time ||
                            oldItem.travel_time_display !== newItem.travel_time_display ||
                            oldItem.travel_minutes !== newItem.travel_minutes
                        );
                    });

                    return hasDiff ? enrichedItems : currentItems;
                });

                if (isMounted) setIsTimeSaving(false);
                return; // SKIP API CALCULATION
            }

            // 3. Cache Miss - Proceed with Calculation
			const memoryRefStructure = `${plan?.accommodation_lat || ''}|${plan?.accommodation_lng || ''}|` +
				scheduleItems.map(i => `${i.id}-${i.day_number || 1}-${i.order_index}-${i.transport_mode_to_place}`).join('|');

			// If structure is same, reuse existing travel data (optimize)
			const useExisting = memoryRefStructure === structureRef.current;
			structureRef.current = memoryRefStructure;

			const itemsByDay = {};
			days.forEach(d => itemsByDay[d] = []);
			scheduleItems.forEach(item => {
				const d = item.day_number || 1;
				if (!itemsByDay[d]) itemsByDay[d] = [];
				itemsByDay[d].push(item);
			});

			const newItems = [];
			let hostel = null;
			if (plan?.accommodation_lat && plan?.accommodation_lng) {
				hostel = { lat: plan.accommodation_lat, lng: plan.accommodation_lng };
			}

			const promises = days.map(async (dayNum) => {
				let dayItems = itemsByDay[dayNum];
				if (dayItems.length === 0) return [];

				const DEFAULT_START_MINUTES = 600; // 10:00 AM
				let dayStart = DEFAULT_START_MINUTES;
				if (dayNum === 1 && itinerary && itinerary.start_date) {
					dayStart = getHours(parseISO(itinerary.start_date)) * 60 + getMinutes(parseISO(itinerary.start_date));
				}

				// USE LOCAL FUNCTION instead of context function
				return await calculateDayRoutes(dayItems, dayStart, hostel, useExisting);
			});

			try {
				const results = await Promise.all(promises);

				if (!isMounted || isCancelled) return;

				results.forEach(dayResult => {
					newItems.push(...dayResult);
				});

				// Only update if something actually changed to avoid render loops
				const hasChanges = newItems.some((newItem) => {
					const oldItem = scheduleItems.find(i => i.id === newItem.id);
					return !oldItem ||
						oldItem.visit_time !== newItem.visit_time ||
						oldItem.travel_time_display !== newItem.travel_time_display;
				});

				if (hasChanges) {
                    // SAVE TO SESSION CACHE
                    if (newItems.length > 0) {
                        const travelMap = {};
                        newItems.forEach(i => {
                            travelMap[i.id] = {
                                travel_minutes: i.travel_minutes,
                                travel_time_display: i.travel_time_display,
                                travel_distance_display: i.travel_distance_display,
                                visit_time: i.visit_time
                            };
                        });
                        
                        const cachePayload = {
                            signature: currentStructure,
                            travelMap: travelMap
                        };
                        try {
                            sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(cachePayload));
                        } catch (e) { console.error("Session storage full", e); }
                    }

					setScheduleItems(newItems);
				}
			} catch (error) {
				console.error("Recalculation error:", error);
			} finally {
				if (isMounted) setIsTimeSaving(false);
			}
		};

		// Add small delay to debounce multiple rapid changes
		const timer = setTimeout(runRecalculation, 800);

		return () => {
			isMounted = false;
			isCancelled = true;
			clearTimeout(timer);
		};

	}, [scheduleItems.map(i => `${i.id}-${i.order_index}-${i.transport_mode_to_place}`).join(','), plan?.accommodation_lat, recalcTrigger]);

	// Recover from backgrounded DistanceMatrix callbacks that never fire.
	// When the tab returns to the foreground, force the recalc effect to
	// re-run: its cleanup orphans any stuck Promise.all (isMounted=false),
	// and the new run completes in the foreground — cache-hit fast path
	// when nothing changed, or fresh API calls otherwise.
	useEffect(() => {
		let followupTimer = null;
		const handleVisibilityChange = () => {
			if (document.visibilityState === 'visible') {
				setRecalcTrigger(prev => prev + 1);
				// Long absences trigger Supabase token refresh → setUser →
				// WishlistContext.fetchData → setWishlist → setScheduleItems
				// (raw items without travel_time_display). That async chain
				// can settle AFTER our first recalc, wiping the recovery and
				// leaving "계산 중" stuck because the recalc dep signature
				// (id/order/transport_mode only) doesn't change when only
				// travel_time_display is wiped. A delayed second trigger
				// catches the wishlist-reset state and re-enriches it.
				if (followupTimer) clearTimeout(followupTimer);
				followupTimer = setTimeout(() => {
					followupTimer = null;
					if (document.visibilityState === 'visible') {
						setRecalcTrigger(prev => prev + 1);
					}
				}, 3000);
			}
		};
		document.addEventListener('visibilitychange', handleVisibilityChange);
		return () => {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			if (followupTimer) clearTimeout(followupTimer);
		};
	}, []);

	const handleGlobalTransportChange = async (newMode) => {
		// Skip when the selection is a true no-op: same global mode, every
		// item already resolves to newMode, and no manual time override
		// would be cleared as a side effect.
		const noChange = newMode === transportMode && scheduleItems.every(i =>
			(i.transport_mode_to_place == null || i.transport_mode_to_place === newMode) &&
			!i.userOverrideArrivalTime
		);
		if (noChange) return;

		setTransportMode(newMode);

		// Update all items in local state
		setScheduleItems(prev => prev.map(item => ({
			...item,
			transport_mode_to_place: newMode,
			// Reset arrival time override if they are forcing a recalculation
			userOverrideArrivalTime: false
		})));

		setHasUnsavedChanges(true);

		// Also update plan preference
		try {
			await supabase
				.from('travel_plans')
				.update({ transport_mode: newMode })
				.eq('id', planId);

			toast({
				title: t('toast.transportUpdated'),
				description: t('toast.transportUpdatedDesc').replace('{mode}', newMode.toLowerCase())
			});
		} catch (err) {
			console.error("Failed to update transport preference:", err);
		}
	};

	const handleSegmentModeChange = (item, newMode) => {
		// No-op when the effective mode would not change and there is no
		// manual time override to clear.
		const effective = item.transport_mode_to_place || transportMode;
		if (effective === newMode && !item.userOverrideArrivalTime) return;

		setScheduleItems(prev => prev.map(i => i.id === item.id ? {
			...i,
			transport_mode_to_place: newMode,
			userOverrideArrivalTime: false
		} : i));
		setHasUnsavedChanges(true);
	};

	// Critical Fix: Reset map instance when modal closes to allow fresh init on next open
	useEffect(() => {
		if (!showMapModal) {
			setMapInstance(null);
		}
	}, [showMapModal]);

	useEffect(() => {
		if (!showMapModal) return;
        
        // Use default ordered days (1, 2, 3...) for calculation context
        const days = Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1);

		loadGoogleMaps().then((google) => {
			// Check if container is ready and map instance isn't already created
			if (mapContainerRef.current && !mapInstance) {
				const map = new google.maps.Map(mapContainerRef.current, {
					center: { lat: 0, lng: 0 },
					zoom: 2,
					mapTypeControl: false,
					fullscreenControl: false,
					streetViewControl: false,
					styles: [{ featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] }]
				});
				setMapInstance(map);
				infoWindowRef.current = new google.maps.InfoWindow();
			}
		}).catch(err => {
			console.error("Failed to load Google Maps:", err);
			toast({
				title: t('toast.mapError'),
				description: t('toast.mapErrorDesc'),
				variant: "destructive"
			});
		});
	}, [showMapModal, mapInstance, toast]);

	useEffect(() => {
		if (!mapInstance || !showMapModal) return;
		loadGoogleMaps().then((google) => {
			markersRef.current.forEach(m => m.setMap(null));
			markersRef.current = [];
			const bounds = new google.maps.LatLngBounds();
			let hasVisibleMarkers = false;

			const visibleItems = scheduleItems.filter(item => {
				if (!item.lat || !item.lng) return false;
				if (activeDayFilter === 'all') return true;
				return (item.day_number || 1) === activeDayFilter;
			});

			if (plan?.accommodation_lat && plan?.accommodation_lng) {
				const accMarker = new google.maps.Marker({
					position: { lat: plan.accommodation_lat, lng: plan.accommodation_lng },
					map: mapInstance,
					title: plan.accommodation_name,
					icon: {
						path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
						scale: 6,
						fillColor: "#000000",
						fillOpacity: 1,
						strokeWeight: 1,
						strokeColor: "white"
					},
					label: { text: "H", color: "white", fontSize: "10px" }
				});
				markersRef.current.push(accMarker);
				bounds.extend(accMarker.getPosition());
				hasVisibleMarkers = true;
			}

			const dayCounters = {};

			visibleItems.forEach((item) => {
				const dayNum = item.day_number || 1;

				if (!dayCounters[dayNum]) dayCounters[dayNum] = 0;
				dayCounters[dayNum]++;
				const sequenceNum = dayCounters[dayNum];

				const colorIndex = (dayNum - 1) % DAY_COLORS.length;
				const color = DAY_COLORS[colorIndex];
				const marker = new google.maps.Marker({
					position: { lat: item.lat, lng: item.lng },
					map: mapInstance,
					title: item.place_name,
					icon: {
						path: google.maps.SymbolPath.CIRCLE,
						scale: 12,
						fillColor: color,
						fillOpacity: 1,
						strokeColor: 'white',
						strokeWeight: 2,
					},
					label: { text: String(sequenceNum), color: 'white', fontSize: '12px', fontWeight: 'bold' }
				});
				const contentString = `<div style="padding:4px"><b>${item.place_name}</b><br>Day ${dayNum} - Stop ${sequenceNum}</div>`;
				marker.addListener("click", () => {
					infoWindowRef.current.setContent(contentString);
					infoWindowRef.current.open(mapInstance, marker);
				});
				markersRef.current.push(marker);
				bounds.extend(marker.getPosition());
				hasVisibleMarkers = true;
			});
			if (hasVisibleMarkers) {
				mapInstance.fitBounds(bounds);
			}
		}).catch(console.error);
	}, [mapInstance, showMapModal, scheduleItems, activeDayFilter, plan]);

	useEffect(() => {
		if (showHostelModal) {
			initHostelSearch();
		}
	}, [showHostelModal]);

	const initHostelSearch = async () => {
		try {
			const google = await loadGoogleMaps();
			if (!hostelInputRef.current) return;

			const autocomplete = new google.maps.places.Autocomplete(hostelInputRef.current, {
				types: ['establishment', 'geocode'],
				fields: ['place_id', 'geometry', 'name', 'formatted_address', 'address_components']
			});

			autocomplete.addListener('place_changed', () => {
				const place = autocomplete.getPlace();
				if (place.geometry && place.geometry.location) {
					handleHostelSelect(place);
				}
			});
		} catch (err) {
			console.error("Google Maps load failed", err);
		}
	};

	const handleHostelSelect = async (place) => {
		const lat = place.geometry.location.lat();
		const lng = place.geometry.location.lng();
		const name = place.name || place.formatted_address;

		try {
			const google = await loadGoogleMaps();
			const geocoder = new google.maps.Geocoder();

			const locationResult = await new Promise((resolve, reject) => {
				geocoder.geocode({ location: { lat, lng } }, (results, status) => {
					if (status === 'OK' && results[0]) resolve(results[0]);
					else reject(status);
				});
			});

			const locationCountryComp = locationResult.address_components.find(c => c.types.includes('country'));
			const locationCountryCode = locationCountryCode ? locationCountryComp.short_name : null;
			const locationCountryName = locationCountryComp ? locationCountryComp.long_name : null;

			if (!locationCountryCode) {
				throw new Error("Could not determine country for this location.");
			}

			const planResult = await new Promise((resolve, reject) => {
				geocoder.geocode({ address: plan.country }, (results, status) => {
					if (status === 'OK' && results[0]) resolve(results[0]);
					else resolve(null);
				});
			});

			let planCountryCode = null;
			if (planResult) {
				const planCountryComp = planResult.address_components.find(c => c.types.includes('country'));
				planCountryCode = planCountryComp ? planCountryComp.short_name : null;
			}

			let isValid = false;

			if (planCountryCode && locationCountryCode) {
				isValid = (planCountryCode === locationCountryCode);
			} else {
				const normalize = (str) => str ? str.toLowerCase().replace(/[^a-z0-9]/g, '') : '';
				const pName = normalize(plan.country);
				const lName = normalize(locationCountryName);

				isValid = (pName && lName && (lName.includes(pName) || pName.includes(lName)));
			}

			if (!isValid) {
				toast({
					title: t('schedule.locationMismatch'),
					description: `The selected place is in ${locationCountryName} (${locationCountryCode}), but your plan is for ${plan.country}.`,
					variant: "destructive"
				});

				if (hostelInputRef.current) {
					hostelInputRef.current.value = '';
				}
				return;
			}

			const { error } = await supabase
				.from('travel_plans')
				.update({
					accommodation_name: name,
					accommodation_lat: lat,
					accommodation_lng: lng
				})
				.eq('id', planId);

			if (error) throw error;

			refreshWishlist();
			toast({ title: t('schedule.accommodationSaved'), description: `Staying at: ${name}` });
			setShowHostelModal(false);
			setTimeout(() => { checkFoodAndDiningWarning(); }, 300);

		} catch (e) {
			console.error("Validation Error:", e);
			toast({ title: t('schedule.error'), description: "Could not verify location. Please try again.", variant: "destructive" });
		}
	};

	const handleSkipHostel = () => {
		setShowHostelModal(false);
		checkFoodAndDiningWarning();
	};

	const isFoodAndDining = (item) => {
		const categoriesToCheck = [item.category].filter(Boolean).map(c => c.toLowerCase());
		const keywords = [
			'restaurant', 'cafe', 'coffee', 'bar', 'dining', 'food', 'kitchen', 'bistro', 'bakery',
			'grill', 'pub', 'steak', 'pizza', 'sushi', 'burger', 'brunch', 'lunch', 'dinner',
			'식당', '카페', '커피', '맛집', '레스토랑', '요리', '음식점', '주점'
		];

		if (categoriesToCheck.some(c => c.includes('food & dining') || c.includes('food&dining'))) return true;

		const textToCheck = `${item.place_name} ${item.description || ''}`.toLowerCase();
		return keywords.some(keyword => textToCheck.includes(keyword)) || categoriesToCheck.some(c => keywords.some(k => c.includes(k)));
	};

	const handleStartAutoSchedule = () => {
		if (plan && plan.accommodation_name) {
			checkFoodAndDiningWarning();
		} else {
			setShowHostelModal(true);
		}
	};

	const checkFoodAndDiningWarning = () => {
		const foodAndDiningCount = scheduleItems.filter(isFoodAndDining).length;

		if (foodAndDiningCount < totalDays) {
			setShowRestaurantWarning(true);
		} else {
			proceedWithAutoGenerate();
		}
	};

	const proceedWithAutoGenerate = async () => {
		setShowRestaurantWarning(false);

		toast({
			title: t('schedule.generating'),
			description: t('schedule.generatingDesc'),
		});

		let hostel = null;
		if (plan?.accommodation_lat && plan?.accommodation_lng) {
			hostel = { lat: plan.accommodation_lat, lng: plan.accommodation_lng };
		}

		const optimized = await generateOptimizedSchedule(
			originalItems,
			totalDays,
			startDate,
			endDate,
			transportMode,
			hostel
		);

		setScheduleItems(optimized);
		setIsGeneratedPreview(true);

		toast({
			title: t('schedule.optimized'),
			description: t('schedule.optimizedDesc'),
			duration: 5000,
		});

		if (hostel) {
			searchNearbyAttractions(hostel);
		}
	};

	const searchNearbyAttractions = async (location) => {
		try {
			const google = await loadGoogleMaps();
			const service = new google.maps.places.PlacesService(document.createElement('div'));

			const request = {
				location: location,
				radius: 10000,
				type: ['tourist_attraction']
			};

			service.nearbySearch(request, (results, status) => {
				if (status === google.maps.places.PlacesServiceStatus.OK && results) {
					const existingIds = new Set(scheduleItems.map(i => i.place_id || i.id));
					const filtered = results.filter(place => !existingIds.has(place.place_id));

					if (filtered.length > 0) {
						const mapped = filtered.slice(0, 10).map(place => ({
							id: place.place_id,
							name: place.name,
							rating: place.rating || 'N/A',
							location: place.vicinity || place.formatted_address,
							photoUrl: place.photos?.[0]?.getUrl({ maxWidth: 400 }),
							coordinates: {
								lat: place.geometry.location.lat(),
								lng: place.geometry.location.lng()
							},
							types: place.types,
							category: (place.types?.[0] || 'Attraction').replace(/_/g, ' ')
						}));

						setNearbyPlaces(mapped);
						setShowNearbyModal(true);
					}
				}
			});
		} catch (err) {
			console.error("Failed to search nearby places", err);
		}
	};

	const handleAddNearbyPlace = async (place) => {
		setAddedNearbyPlaces(prev => [...prev, place.id]);

		const success = await addToWishlist(place, planId);

		if (success) {
			// Success handling
		}
	};

	const handleSaveGeneration = async () => {
		try {
			const updates = scheduleItems.map(item => ({
				id: item.id,
				day_number: item.day_number,
				order_index: item.order_index,
				visit_time: item.visit_time,
				transport_mode_to_place: item.transport_mode_to_place
			}));

			for (const update of updates) {
				await supabase
					.from('wishlist')
					.update({
						day_number: update.day_number,
						order_index: update.order_index,
						visit_time: update.visit_time,
						transport_mode_to_place: update.transport_mode_to_place
					})
					.eq('id', update.id);
			}

			setIsGeneratedPreview(false);
			refreshWishlist();
			toast({
				title: t('schedule.saved'),
				description: t('schedule.savedDesc'),
			});
		} catch (err) {
			console.error("Failed to save:", err);
			toast({
				title: t('schedule.error'),
				description: "Failed to save the generated schedule.",
				variant: "destructive"
			});
		}
	};

	const handleSaveChanges = async () => {
		setIsSaving(true);
		try {
			const updates = scheduleItems.map(item => ({
				id: item.id,
				day_number: item.day_number,
				order_index: item.order_index,
				visit_time: item.visit_time,
				transport_mode_to_place: item.transport_mode_to_place,
                // Include persistence for manual override
                is_manual_time: item.userOverrideArrivalTime || false 
			}));

			const promises = updates.map(update =>
				supabase.from('wishlist').update({
					day_number: update.day_number,
					order_index: update.order_index,
					visit_time: update.visit_time,
					transport_mode_to_place: update.transport_mode_to_place,
                    is_manual_time: update.is_manual_time
				}).eq('id', update.id)
			);

			await Promise.all(promises);

			await refreshWishlist();
			setHasUnsavedChanges(false);
			toast({ title: t('schedule.saved') || "Saved", description: t('schedule.savedDesc') || "Changes saved successfully." });
		} catch (err) {
			console.error("Failed to save:", err);
			toast({ title: t('schedule.error') || "Error", description: "Failed to save changes", variant: "destructive" });
		} finally {
			setIsSaving(false);
		}
	};

	const handleCancelGeneration = () => {
		setScheduleItems(originalItems);
		setIsGeneratedPreview(false);
		toast({
			title: t('schedule.reverted'),
			description: t('schedule.revertedDesc'),
		});
	};

	const handleDragStart = (event) => {
        if (event.active.data.current?.type === 'Day') {
            setActiveId(event.active.id);
            return;
        }
		setActiveId(event.active.id);
	};

	const handleDragOver = (event) => {
		const { active, over } = event;
		if (!over) return;

		const activeId = active.id;
		const overId = over.id;

        // --- Day Dragging Logic ---
        if (active.data.current?.type === 'Day' && over.data.current?.type === 'Day') {
             // Reorder the days visibly
             const oldIndex = orderedDays.indexOf(active.data.current.dayNum);
             const newIndex = orderedDays.indexOf(over.data.current.dayNum);
             
             if (oldIndex !== newIndex) {
                 setOrderedDays(arrayMove(orderedDays, oldIndex, newIndex));
             }
             return;
        }

        // --- Place Dragging Logic ---
        if (active.data.current?.type === 'Place') {
            const activeItem = scheduleItems.find(i => i.id === activeId);
            if (!activeItem) return;

            const activeDay = activeItem.day_number || 1;
            let overDay = null;

            if (overId.toString().startsWith('day-container-')) {
                overDay = parseInt(overId.toString().split('-')[2]);
            } else if (overId.toString().startsWith('day-') && !overId.toString().includes('container')) {
                 // Dropping on the day header/card itself (SortableDay)
                 // Format is "day-X"
                 overDay = parseInt(overId.toString().split('-')[1]);
            } else {
                const overItem = scheduleItems.find(i => i.id === overId);
                if (overItem) {
                    overDay = overItem.day_number || 1;
                }
            }

            if (overDay !== null && activeDay !== overDay) {
                setScheduleItems((items) => {
                    const newItems = [...items];
                    const index = newItems.findIndex(i => i.id === activeId);
                    if (index !== -1) {
                        newItems[index] = { ...newItems[index], day_number: overDay };
                    }
                    return newItems;
                });
                setHasUnsavedChanges(true);
            }
        }
	};

	const handleDragEnd = async (event) => {
		const { active, over } = event;
		setActiveId(null);

		if (!over) return;

        // --- Day Drag End (Swap Logic) ---
        if (active.data.current?.type === 'Day') {
             // We need to commit the change. 
             // We have a new order of days in `orderedDays` (e.g., [2, 1, 3]).
             // This means what was Day 2 is now in Position 1 (Day 1 slot).
             // What was Day 1 is now in Position 2 (Day 2 slot).
             // We essentially swap the SCHEDULES of these days.
             
             const days = Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1);
             
             // Check if order actually changed
             const isChanged = JSON.stringify(orderedDays) !== JSON.stringify(days);
             
             if (isChanged) {
                 // Map old day numbers to new day numbers based on position
                 // orderedDays = [2, 3, 1]
                 // Index 0 (Target Day 1) has Old Day 2.
                 // Index 1 (Target Day 2) has Old Day 3.
                 // Index 2 (Target Day 3) has Old Day 1.
                 
                 const mapOldToNew = {};
                 orderedDays.forEach((oldDayNum, index) => {
                     const newDayNum = index + 1;
                     mapOldToNew[oldDayNum] = newDayNum;
                 });
                 
                 setScheduleItems(prev => prev.map(item => ({
                     ...item,
                     day_number: mapOldToNew[item.day_number || 1] || item.day_number
                 })));
                 
                 setHasUnsavedChanges(true);
                 
                 // Reset the visual order to default [1, 2, 3...] so Day 1 is always at top
                 setOrderedDays(days);
                 
                 toast({
                    title: t('toast.scheduleUpdated'),
                    description: "Day schedules swapped successfully."
                 });
             }
             return;
        }

        // --- Place Drag End ---
		const activeId = active.id;
		const overId = over.id;

		let currentItems = [...scheduleItems];
		const activeIndex = currentItems.findIndex(i => i.id === activeId);
		const overIndex = currentItems.findIndex(i => i.id === overId);
        
        // Handle explicit drop onto a day container (empty or otherwise)
        if (overId.toString().startsWith('day-container-')) {
            const targetDay = parseInt(overId.toString().split('-')[2]);
            if (activeIndex !== -1) {
                currentItems[activeIndex] = { ...currentItems[activeIndex], day_number: targetDay };
            }
        } else if (overId.toString().startsWith('day-') && !overId.toString().includes('container')) {
             // Dropping on SortableDay component directly
             const targetDay = parseInt(overId.toString().split('-')[1]);
             if (activeIndex !== -1) {
                 currentItems[activeIndex] = { ...currentItems[activeIndex], day_number: targetDay };
             }
        } else if (overIndex !== -1 && activeIndex !== overIndex) {
            // Standard reordering within same context or across contexts handled by SortableContext
			currentItems = arrayMove(currentItems, activeIndex, overIndex);
            
            // Ensure the day number is updated to match the target
            if (currentItems[overIndex] && currentItems[activeIndex]) {
                const targetDay = currentItems[overIndex].day_number;
                const sourceItem = currentItems.find(i => i.id === activeId);
                if (sourceItem) sourceItem.day_number = targetDay;
            }
		}

		const itemsByDay = {};
        const days = Array.from({ length: Math.max(1, totalDays) }, (_, i) => i + 1);
		days.forEach(d => itemsByDay[d] = []);

		currentItems.forEach(item => {
			const d = item.day_number || 1;
			if (!itemsByDay[d]) itemsByDay[d] = [];
			itemsByDay[d].push(item);
		});

		let newSchedule = [];
		days.forEach(dayNum => {
			const dayItems = itemsByDay[dayNum];
			dayItems.forEach((item, idx) => {
				item.order_index = idx;
				item.day_number = dayNum;
			});
			newSchedule = [...newSchedule, ...dayItems];
		});

		// Skip state update if the drag landed in the same spot — the flat
		// id order encodes both day and order_index, so identical id sequence
		// means nothing structurally moved.
		const isStructurallyChanged =
			newSchedule.length !== scheduleItems.length ||
			newSchedule.some((newItem, idx) => scheduleItems[idx]?.id !== newItem.id);

		if (!isStructurallyChanged) return;

		setScheduleItems(newSchedule);

		if (!isGeneratedPreview) {
			setHasUnsavedChanges(true);
		}
	};

	const handleEditTime = (item) => {
		setEditingItem(item);
		if (item.visit_time && item.visit_time.includes('-')) {
			const [start, end] = item.visit_time.split(' - ');
			setTimeStartTime(start.trim());
			setTimeEndTime(end.trim());
		} else {
			setTimeStartTime("10:00");
			setTimeEndTime("12:00");
		}
	};

	const parseTime = (timeStr) => {
		const [h, m] = timeStr.split(':').map(Number);
		return h * 60 + m;
	};

	const handleSaveTime = () => {
		if (!editingItem) return;

		const newStartMins = parseTime(timeStartTime);
		const newEndMins = parseTime(timeEndTime);

		// Reject time reversal: departure must not be before arrival.
		if (
			!Number.isFinite(newStartMins) ||
			!Number.isFinite(newEndMins) ||
			newEndMins < newStartMins
		) {
			toast({
				title: t('schedule.invalidTime'),
				description: 'Departure time cannot be earlier than arrival time.',
				variant: "default",
				className: "bg-white border-red-200 text-red-600",
			});
			return;
		}

		let minAllowedMins = 600;

		const currentIdx = scheduleItems.findIndex(i => i.id === editingItem.id);
		if (currentIdx === -1) return;

		const dayNum = editingItem.day_number || 1;

		if (dayNum === 1 && itinerary && itinerary.start_date) {
			const d = parseISO(itinerary.start_date);
			minAllowedMins = getHours(d) * 60 + getMinutes(d);
		}

		if (currentIdx > 0) {
			const prevItem = scheduleItems[currentIdx - 1];
			// Guard against malformed/missing previous visit_time
			// (e.g. newly added item before first recalc completes)
			if (
				(prevItem.day_number || 1) === dayNum &&
				typeof prevItem.visit_time === 'string' &&
				prevItem.visit_time.includes('-')
			) {
				const prevEndStr = prevItem.visit_time.split('-')[1].trim();
				const prevEnd = parseTime(prevEndStr);

				// Use the integer travel_minutes set by calculateDayRoutes.
				// The display string can be "1 hour 5 mins" / "Error" / "No Transit",
				// all of which break parseInt and silently allow time reversal.
				const travelMins = typeof editingItem.travel_minutes === 'number'
					? editingItem.travel_minutes
					: 0;

				if (Number.isFinite(prevEnd)) {
					minAllowedMins = prevEnd + travelMins;
				}
			}
		}

		if (newStartMins < minAllowedMins) {
			const minTimeStr = `${Math.floor(minAllowedMins / 60).toString().padStart(2, '0')}:${(minAllowedMins % 60).toString().padStart(2, '0')}`;

			toast({
				title: t('schedule.invalidTime'),
				description: t('schedule.invalidTimeDesc').replace('{minTime}', minTimeStr),
				variant: "default",
				className: "bg-white border-red-200 text-red-600",
			});
			return;
		}

		// Set loading state to prevent double clicks and show progress
		setIsTimeSaving(true);

		const newRange = `${timeStartTime} - ${timeEndTime}`;

		setScheduleItems(prev => prev.map(i => i.id === editingItem.id ? {
			...i,
			visit_time: newRange,
			userOverrideArrivalTime: true
		} : i));

		setEditingItem(null);
		setRecalcTrigger(prev => prev + 1);
		setHasUnsavedChanges(true);

		// Note: loading state is cleared in the effect that watches scheduleItems changes
	};

	const handleSwapDays = (targetDay) => {
		if (!swapSourceDay) return;

		setScheduleItems(prev => {
			return prev.map(item => {
				const currentDay = item.day_number || 1;
				if (currentDay === swapSourceDay) {
					return { ...item, day_number: targetDay };
				}
				if (currentDay === targetDay) {
					return { ...item, day_number: swapSourceDay };
				}
				return item;
			});
		});
		setHasUnsavedChanges(true);
		
        const source = swapSourceDay;
        setSwapSourceDay(null);
		
        toast({
			title: t('toast.scheduleUpdated'),
			description: t('toast.swappedDays').replace('{source}', source).replace('{target}', targetDay)
		});
	};
    
    // Function to generate Google Maps link for a specific day
    const generateDayGoogleMapsLink = (dayNum) => {
        const dayItems = scheduleItems
            .filter(item => (item.day_number || 1) === dayNum)
            .sort((a, b) => (a.order_index || 0) - (b.order_index || 0));

        if (dayItems.length === 0) {
            toast({
                title: t('toast.noLocations'),
                description: t('toast.noLocationsDesc').replace('{dayNum}', dayNum),
                variant: "destructive"
            });
            return;
        }

        // Use Google Maps "dir" (directions) if > 1 point, otherwise search query.
        // We can't easily create a "List" via URL, but we can plot a route which is often what users want for a day.
        
        // If there's only 1 point
        if (dayItems.length === 1) {
            const place = dayItems[0];
            const query = place.lat && place.lng
                ? `${place.lat},${place.lng}`
                : encodeURIComponent(place.place_name);
             window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank');
             return;
        }

        // For multiple points, create a directions URL
        const origin = dayItems[0];
        const destination = dayItems[dayItems.length - 1];
        const waypoints = dayItems.slice(1, dayItems.length - 1);

        const formatLoc = (p) => p.lat && p.lng ? `${p.lat},${p.lng}` : encodeURIComponent(p.place_name);
        
        let url = `https://www.google.com/maps/dir/?api=1`;
        url += `&origin=${formatLoc(origin)}`;
        url += `&destination=${formatLoc(destination)}`;

        if (waypoints.length > 0) {
            const waypointStr = waypoints.map(p => formatLoc(p)).join('|');
            url += `&waypoints=${waypointStr}`;
        }
        
        // Add travel mode if specified for the day (using the first item's preference or global)
        // Note: Google Maps URLs support `travelmode` parameter (driving, walking, bicycling, transit)
        const mode = origin.transport_mode_to_place || transportMode; // Default to first leg or global
        if (mode) {
            url += `&travelmode=${mode.toLowerCase()}`;
        }

        window.open(url, '_blank');
    };

    // --- Delete Functionality ---
    const handleDeleteClick = (item) => {
        setItemToDelete(item);
    };

    const confirmDelete = async () => {
        if (!itemToDelete) return;

        // Optimistic UI update: Remove from local state immediately
        const newItems = scheduleItems.filter(i => i.id !== itemToDelete.id);
        setScheduleItems(newItems);
        setHasUnsavedChanges(true); // Flag changes so user can save later if they want to sync other things
        
        // Actual server delete
        const success = await removeFromWishlist(itemToDelete.id);
        
        if (success) {
            // Toast handled by removeFromWishlist
        } else {
            // Revert on failure (optional, but good UX)
            // For now, let's rely on refresh if it fails heavily, but usually it works.
            // setScheduleItems(prev => [...prev, itemToDelete]); 
        }
        
        setItemToDelete(null);
    };

	if (!plan) return (
		<div className="min-h-screen bg-gray-50 flex items-center justify-center">
			<div className="animate-pulse flex flex-col items-center">
				<div className="h-8 w-64 bg-gray-200 rounded mb-4"></div>
				<div className="h-4 w-48 bg-gray-200 rounded"></div>
			</div>
		</div>
	);

	return (
		<div className="min-h-screen bg-[#F8F9FB] flex flex-col pb-20">
			<Helmet>
				<title>{plan.title} - Schedule</title>
			</Helmet>

			{/* Header */}
			<div className={cn(
				"bg-white border-b border-gray-200 sticky top-0 z-40 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.07),0_10px_20px_-2px_rgba(0,0,0,0.04)] transition-colors duration-300",
				isGeneratedPreview && "border-b-blue-500 shadow-blue-100"
			)}>
				{isGeneratedPreview && (
					<div className="bg-blue-600 text-white text-center py-1 text-xs font-medium">
						{t('schedule.previewMode')}
					</div>
				)}
				<div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-4 sm:h-auto gap-4 sm:gap-0">
						<div className="flex items-center gap-4">
							<Button variant="ghost" size="icon" onClick={() => navigate('/wishlist')} className="rounded-full hover:bg-gray-100 -ml-2 text-gray-500 hover:text-gray-900 shrink-0">
								<ArrowLeft className="w-5 h-5" />
							</Button>
							<div className="h-8 w-[1px] bg-gray-200 hidden sm:block"></div>
							<div>
								<h1 className="font-bold text-gray-900 text-lg leading-none truncate max-w-[200px] sm:max-w-none">{plan.title}</h1>
								<div className="text-xs text-gray-500 mt-1 flex flex-wrap items-center gap-2 sm:gap-3 font-medium">
									<span className="flex items-center"><MapIcon className="w-3 h-3 mr-1" /> {plan.city}</span>
									{plan.accommodation_name && (
										<button
											onClick={() => setShowHostelModal(true)}
											className="flex items-center text-blue-600 truncate max-w-[150px] sm:max-w-[200px] hover:underline cursor-pointer focus:outline-none"
											title="Click to edit accommodation"
										>
											<Hotel className="w-3 h-3 mr-1 shrink-0" />
											<span className="truncate">{plan.accommodation_name}</span>
											<Edit2 className="w-2 h-2 ml-1 opacity-50" />
										</button>
									)}
									<span className="hidden sm:inline">•</span>
									<span className="flex items-center"><CalendarDays className="w-3 h-3 mr-1" /> {totalDays} {t('schedule.days')}</span>
								</div>
							</div>
						</div>

						<div className="flex items-center gap-2 mt-2 sm:mt-0 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide w-full sm:w-auto">
							{!isGeneratedPreview ? (
								<>
									{/* Transport Mode Selector */}
									<DropdownMenu>
										<DropdownMenuTrigger asChild>
											<Button variant="outline" size="sm" className="flex text-gray-700 border-gray-300 hover:bg-gray-50 flex-1 sm:flex-none justify-center sm:justify-start">
												<Settings2 className="w-4 h-4 mr-2" />
												<span className="whitespace-nowrap">
                                                    {transportMode === 'DRIVING' && 'Car'}
                                                    {transportMode === 'TRANSIT' && 'Public Transit'}
                                                    {transportMode === 'WALKING' && 'Walking'}
                                                    {transportMode === 'BICYCLING' && 'Bicycling'}
                                                </span>
											</Button>
										</DropdownMenuTrigger>
										<DropdownMenuContent align="end" className="w-56">
											<DropdownMenuLabel>Set Transportation Mode</DropdownMenuLabel>
											<DropdownMenuSeparator />
											<DropdownMenuItem onClick={() => handleGlobalTransportChange('DRIVING')}>
												<Car className="w-4 h-4 mr-2" /> Car
												{transportMode === 'DRIVING' && <Check className="w-4 h-4 ml-auto" />}
											</DropdownMenuItem>
											<DropdownMenuItem onClick={() => handleGlobalTransportChange('TRANSIT')}>
												<Bus className="w-4 h-4 mr-2" /> Public Transit
												{transportMode === 'TRANSIT' && <Check className="w-4 h-4 ml-auto" />}
											</DropdownMenuItem>
											<DropdownMenuItem onClick={() => handleGlobalTransportChange('WALKING')}>
												<Footprints className="w-4 h-4 mr-2" /> Walking
												{transportMode === 'WALKING' && <Check className="w-4 h-4 ml-auto" />}
											</DropdownMenuItem>
											<DropdownMenuItem onClick={() => handleGlobalTransportChange('BICYCLING')}>
												<Bike className="w-4 h-4 mr-2" /> Cycling
												{transportMode === 'BICYCLING' && <Check className="w-4 h-4 ml-auto" />}
											</DropdownMenuItem>
										</DropdownMenuContent>
									</DropdownMenu>

									{hasUnsavedChanges && (
										<Button
											onClick={handleSaveChanges}
											disabled={isSaving || isTimeSaving}
											className="flex-1 sm:flex-none bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-600/20 animate-in fade-in zoom-in duration-300 min-w-[130px]"
										>
											{(isSaving || isTimeSaving) ? (
												<Loader2 className="w-4 h-4 mr-2 animate-spin" />
											) : (
												<Save className="w-4 h-4 mr-2" />
											)}
											{isTimeSaving ? "Recalculating..." : (t('schedule.saveChanges') || "Save Changes")}
										</Button>
									)}

									<Button
										variant="outline"
										size="sm"
										onClick={handleStartAutoSchedule}
										className="flex-1 sm:flex-none text-indigo-600 border-indigo-200 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-700 hover:border-indigo-300 whitespace-nowrap"
									>
										<Sparkles className="w-4 h-4 mr-2" />
										{t('schedule.auto')}
									</Button>
									<Button
										variant="outline"
										size="sm"
										onClick={() => setShowMapModal(true)}
										className="flex-1 sm:flex-none text-gray-700 border-gray-300 hover:bg-gray-50 whitespace-nowrap"
									>
										<MapIcon className="w-4 h-4 sm:mr-2" />
										<span className="hidden sm:inline">{t('schedule.map')}</span>
									</Button>
									<Button
										size="sm"
										className="bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-600/20 w-8 sm:w-auto px-0 sm:px-4"
										onClick={() => navigate('/')}
									>
										<Plus className="w-4 h-4 sm:mr-2" />
										<span className="hidden sm:inline">{t('schedule.add')}</span>
									</Button>
								</>
							) : (
								<>
									<Button
										variant="ghost"
										size="sm"
										onClick={handleCancelGeneration}
										className="text-gray-600 hover:text-gray-900 whitespace-nowrap"
									>
										<RotateCcw className="w-4 h-4 mr-2" />
										{t('schedule.discard')}
									</Button>
									<Button
										onClick={handleSaveGeneration}
										className="bg-green-600 hover:bg-green-700 text-white shadow-sm shadow-green-600/20 whitespace-nowrap"
									>
										<Save className="w-4 h-4 mr-2" />
										{t('schedule.save')}
									</Button>
								</>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Content */}
			<div className="flex-grow max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
				<DndContext
					sensors={sensors}
					collisionDetection={closestCenter}
					onDragStart={handleDragStart}
					onDragOver={handleDragOver}
					onDragEnd={handleDragEnd}
				>
					<div className="space-y-10">
                        {/* About Schedule Section */}
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
                        >
                            <button
                                onClick={toggleAboutSchedule}
                                className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-gray-50 transition-colors duration-200 focus:outline-none"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="bg-indigo-100 p-2 rounded-full">
                                        <Info className="w-5 h-5 text-indigo-600" />
                                    </div>
                                    <h2 className="text-lg font-bold text-gray-800">{t('schedule.about.title')}</h2>
                                </div>
                                {isAboutScheduleOpen ? (
                                    <ChevronUp className="w-5 h-5 text-gray-400" />
                                ) : (
                                    <ChevronDown className="w-5 h-5 text-gray-400" />
                                )}
                            </button>
                            <AnimatePresence initial={false}>
                                {isAboutScheduleOpen && (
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
                                        <div className="px-6 pb-6 pt-1 text-gray-600 leading-relaxed border-t border-gray-50 text-sm sm:text-base">
																				<p className="mb-3">
                                                                                    {t('schedule.about.p1')}
																				</p>

																				<p className="mb-3">
                                                                                    {t('schedule.about.p2')}
																				</p>

																				<p className="mb-3">
                                                                                    {t('schedule.about.p3')}
																				</p>

																				<p className="mb-3">
                                                                                    {t('schedule.about.p4')}
																				</p>

																				<p>
                                                                                    {t('schedule.about.p5')}
																				</p>
																		</div>


                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                        
                        {/* Days List with Sortable Context */}
                        <SortableContext
                             items={orderedDays.map(d => `day-${d}`)}
                             strategy={verticalListSortingStrategy}
                        >
                            {orderedDays.map((dayNum) => {
                                const currentDate = addDays(startDate, dayNum - 1);
                                const dayItems = scheduleItems.filter(item => (item.day_number || 1) === dayNum);

                                return (
                                    <SortableDay key={`day-${dayNum}`} dayNum={dayNum}>
                                        {(listeners, attributes) => (
                                            <div className="relative">
                                                {/* Day Header */}
                                                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 pb-2 border-b border-gray-200 gap-3 sm:gap-0">
                                                    <div>
                                                        <div className="flex items-center gap-3 group">
                                                            {/* Day Handle */}
                                                             <div 
                                                                {...listeners} 
                                                                {...attributes}
                                                                className="cursor-grab active:cursor-grabbing p-1 -ml-2 rounded text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-colors touch-none"
                                                                title="Drag to swap entire day schedule"
                                                             >
                                                                <GripVertical className="w-5 h-5" />
                                                             </div>
                                                             
                                                            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                                                                {t('schedule.day')} {dayNum}
                                                                <span className="text-lg font-normal text-gray-400">|</span>
                                                                <span className="text-lg font-medium text-gray-500">{format(currentDate, 'EEEE')}</span>
                                                            </h2>
                                                        </div>
                                                        <p className="text-sm text-blue-600 font-semibold mt-1 flex items-center gap-1.5 ml-8">
                                                            <Calendar className="w-3 h-3" />
                                                            {format(currentDate, 'MMMM d, yyyy')}
                                                        </p>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {/* Google Maps Export Button */}
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-8 px-2 text-gray-600 border-gray-200 hover:bg-green-50 hover:text-green-700 hover:border-green-200 gap-2 flex-1 sm:flex-none justify-center"
                                                            onClick={() => generateDayGoogleMapsLink(dayNum)}
                                                            title="Export Day to Google Maps"
                                                        >
                                                            <MapIcon className="w-4 h-4" />
                                                            <span className="text-xs">{t('schedule.exportGoogleMaps')}</span>
                                                        </Button>

                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 px-2 text-gray-500 hover:text-blue-600 gap-2 hover:bg-blue-50 flex-1 sm:flex-none justify-center"
                                                            onClick={() => setSwapSourceDay(dayNum)}
                                                            title="Swap with another day"
                                                        >
                                                            <ArrowLeftRight className="w-4 h-4" />
                                                            <span className="text-xs">{t('schedule.swap')}</span>
                                                        </Button>

                                                        <div className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-md hidden sm:block">
                                                            {dayItems.length} {t('schedule.stops')}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Droppable Area for Day Items */}
                                                <SortableContext
                                                    items={dayItems.map(i => i.id)}
                                                    strategy={verticalListSortingStrategy}
                                                    id={`day-container-${dayNum}`}
                                                >
                                                    <div
                                                        className={cn(
                                                            "min-h-[120px] transition-colors rounded-xl",
                                                            dayItems.length === 0 && "border-2 border-dashed border-gray-200 bg-gray-50 flex flex-col items-center justify-center text-gray-400 gap-2 hover:bg-gray-100/50 hover:border-gray-300 transition-all"
                                                        )}
                                                        id={`day-container-${dayNum}`}
                                                    >
                                                        {dayItems.length === 0 ? (
                                                            <>
                                                                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                                                                    <Navigation className="w-5 h-5 text-gray-400" />
                                                                </div>
                                                                <p className="text-sm font-medium">{t('schedule.noPlans')}</p>
                                                                <p className="text-xs text-gray-400">{t('schedule.dragHint')}</p>
                                                            </>
                                                        ) : (
                                                            <div className="pl-0 sm:pl-2">
                                                                {dayItems.map((item, index) => (
                                                                    <SortablePlaceCard
                                                                        key={item.id}
                                                                        item={item}
                                                                        index={index}
                                                                        durationMinutes={getDurationMinutes(item.category)}
                                                                        onEditTime={handleEditTime}
                                                                        onModeChange={handleSegmentModeChange}
                                                                        onDelete={handleDeleteClick}
                                                                        globalTransportMode={transportMode}
                                                                        t={t}
                                                                    />
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </SortableContext>
                                            </div>
                                        )}
                                    </SortableDay>
                                );
                            })}
                        </SortableContext>
					</div>

					<DragOverlay dropAnimation={dropAnimation}>
						{activeId ? (
                            // Determine what kind of overlay to show
                            activeId.toString().startsWith('day-') ? (
                                <div className="p-4 bg-white rounded-xl shadow-xl border border-blue-200 opacity-90 w-[300px]">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                            <CalendarDays className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-gray-900">Day {activeId.split('-')[1]}</h3>
                                            <p className="text-xs text-gray-500">Moving schedule...</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="opacity-90">
                                    <SortablePlaceCard
                                        item={scheduleItems.find(i => i.id === activeId)}
                                        index={0}
                                        isOverlay
                                        durationMinutes={getDurationMinutes(scheduleItems.find(i => i.id === activeId)?.category)}
                                        globalTransportMode={transportMode}
                                        t={t}
                                    />
                                </div>
                            )
						) : null}
					</DragOverlay>
				</DndContext>
			</div>

			<AlertDialog open={showRestaurantWarning} onOpenChange={setShowRestaurantWarning}>
				<AlertDialogContent className="bg-white">
					<AlertDialogHeader>
						<AlertDialogTitle>{t('schedule.warning')}</AlertDialogTitle>
						<AlertDialogDescription>
							{t('schedule.warningDesc')}
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>{t('schedule.noGoBack')}</AlertDialogCancel>
						<AlertDialogAction onClick={() => proceedWithAutoGenerate()}>{t('schedule.yesProceed')}</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

             {/* Delete Confirmation Alert */}
             <AlertDialog open={!!itemToDelete} onOpenChange={(open) => !open && setItemToDelete(null)}>
                <AlertDialogContent className="bg-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove</AlertDialogTitle>
                        <AlertDialogDescription>
                            {itemToDelete?.place_name}을 일정에서 삭제하시겠습니까?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setItemToDelete(null)}>{t('common.cancel')}</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">
                            Remove
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

			{/* Hostel Search Modal */}
			<Dialog open={showHostelModal} onOpenChange={setShowHostelModal}>
				<DialogContent
					className="sm:max-w-md bg-white w-[95vw] rounded-xl"
					onInteractOutside={(e) => {
						const target = e.detail?.originalEvent?.target;
						if (target && (target.closest('.pac-container') || target.closest('.pac-item'))) {
							e.preventDefault();
						}
					}}
				>
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Hotel className="w-5 h-5 text-blue-600" />
							{t('schedule.accommodationTitle')}
						</DialogTitle>
						<DialogDescription>
							{t('schedule.accommodationDesc')}
						</DialogDescription>
					</DialogHeader>
					<div className="py-4">
						<div className="grid gap-2">
							<Label htmlFor="hostel-search">{t('schedule.accommodationTitle')}</Label>
							<Input
								id="hostel-search"
								ref={hostelInputRef}
								placeholder={t('schedule.searchPlaceholder')}
								className="w-full"
							/>
							<p className="text-xs text-gray-500">
								{t('schedule.searchPoweredBy')}
							</p>
						</div>
					</div>
					<DialogFooter className="sm:justify-between flex-row gap-2">
						<Button variant="ghost" onClick={handleSkipHostel} className="flex-1 sm:flex-none">
							{t('schedule.skip')}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>


			{/* Map Modal */}
			<Dialog open={showMapModal} onOpenChange={setShowMapModal}>
				<DialogContent className="max-w-4xl w-[95vw] h-[85vh] bg-white p-0 overflow-hidden flex flex-col rounded-xl">
					<DialogHeader className="p-4 border-b border-gray-100 flex-shrink-0 flex-row items-center justify-between">
						<DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
							<MapIcon className="w-5 h-5 text-blue-600" />
							<span className="truncate">{plan.title} - {t('schedule.mapTitle')}</span>
						</DialogTitle>
					</DialogHeader>

					<div className="px-4 py-2 bg-gray-50 border-b border-gray-200 flex overflow-x-auto gap-2 items-center scrollbar-hide">
						<div className="text-xs font-medium text-gray-500 mr-2 flex items-center uppercase tracking-wider shrink-0">
							<Filter className="w-3 h-3 mr-1" /> {t('schedule.filters')}
						</div>
						<Button
							variant={activeDayFilter === 'all' ? "default" : "outline"}
							size="sm"
							onClick={() => setActiveDayFilter('all')}
							className={cn(
								"h-7 text-xs rounded-full shrink-0",
								activeDayFilter === 'all' ? "bg-gray-900 text-white hover:bg-gray-800" : "bg-white text-gray-600 hover:bg-gray-100 border-gray-300"
							)}
						>
							{t('schedule.allDays')}
						</Button>
						{days.map(dayNum => {
							const colorIndex = (dayNum - 1) % DAY_COLORS.length;
							const color = DAY_COLORS[colorIndex];
							const isActive = activeDayFilter === dayNum;

							return (
								<Button
									key={dayNum}
									variant={isActive ? "default" : "outline"}
									size="sm"
									onClick={() => setActiveDayFilter(dayNum)}
									style={isActive ? { backgroundColor: color, borderColor: color } : {}}
									className={cn(
										"h-7 text-xs rounded-full min-w-[60px] shrink-0",
										!isActive && "bg-white text-gray-600 hover:bg-gray-100 border-gray-300"
									)}
								>
									{t('schedule.day')} {dayNum}
								</Button>
							);
						})}
					</div>

					<div className="flex-grow w-full h-full relative">
						<div ref={mapContainerRef} className="absolute inset-0 z-10" />
					</div>
				</DialogContent>
			</Dialog>

			{/* Nearby Recommendations Modal */}
			<Dialog open={showNearbyModal} onOpenChange={setShowNearbyModal}>
				<DialogContent className="sm:max-w-2xl bg-white max-h-[85vh] w-[95vw] flex flex-col rounded-xl">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2 text-indigo-700">
							<Sparkles className="w-5 h-5" />
							{t('nearby.title')}
						</DialogTitle>
						<DialogDescription>
							{t('nearby.desc')}
						</DialogDescription>
					</DialogHeader>
					<div className="flex-1 overflow-y-auto p-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
						{nearbyPlaces.map((place) => (
							<div key={place.id} className="border rounded-xl p-3 flex gap-3 hover:shadow-md transition-shadow">
								<div className="w-16 h-16 rounded-lg bg-gray-100 overflow-hidden shrink-0">
									{place.photoUrl ? (
										<img src={place.photoUrl} alt={place.name} className="w-full h-full object-cover" />
									) : (
										<div className="w-full h-full flex items-center justify-center text-gray-300">
											<MapPin className="w-6 h-6" />
										</div>
									)}
								</div>
								<div className="flex-1 min-w-0">
									<h4 className="font-semibold text-sm truncate">{place.name}</h4>
									<p className="text-xs text-gray-500 truncate">{place.location}</p>
									<div className="flex items-center gap-2 mt-2">
										<span className="text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">{place.category}</span>
										<span className="text-[10px] text-yellow-600 font-medium">★ {place.rating}</span>
									</div>
								</div>
								<div className="flex items-center">
									{addedNearbyPlaces.includes(place.id) ? (
										<Button size="sm" variant="ghost" className="h-8 w-8 rounded-full bg-green-50 text-green-600" disabled>
											<Check className="w-4 h-4" />
										</Button>
									) : (
										<Button size="sm" variant="outline" className="h-8 w-8 rounded-full p-0" onClick={() => handleAddNearbyPlace(place)}>
											<Plus className="w-4 h-4" />
										</Button>
									)}
								</div>
							</div>
						))}
					</div>
					<DialogFooter>
						<Button onClick={() => setShowNearbyModal(false)}>{t('nearby.close')}</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Time Edit Dialog */}
			<Dialog open={!!editingItem} onOpenChange={(open) => !open && setEditingItem(null)}>
				<DialogContent className="sm:max-w-[425px] bg-white w-[95vw] rounded-xl">
					<DialogHeader>
						<DialogTitle>{t('schedule.editVisitTime')}</DialogTitle>
						<div className="text-sm text-gray-500 mt-2">
							{t('schedule.clickToEdit')} <strong>{editingItem?.place_name}</strong>.
						</div>
					</DialogHeader>
					<div className="grid grid-cols-2 gap-4 py-4">
						<div className="grid gap-2">
							<Label htmlFor="start-time">{t('schedule.arrivalTime')}</Label>
							<Input
								id="start-time"
								type="time"
								value={timeStartTime}
								onChange={(e) => setTimeStartTime(e.target.value)}
							/>
						</div>
						<div className="grid gap-2">
							<Label htmlFor="end-time">{t('schedule.departureTime')}</Label>
							<Input
								id="end-time"
								type="time"
								value={timeEndTime}
								onChange={(e) => setTimeEndTime(e.target.value)}
							/>
						</div>
					</div>
					<DialogFooter className="flex-row gap-2 sm:justify-end">
						<Button variant="outline" className="flex-1 sm:flex-none" onClick={() => setEditingItem(null)}>{t('schedule.cancel')}</Button>
						<Button className="flex-1 sm:flex-none" onClick={handleSaveTime} disabled={isTimeSaving}>
							{isTimeSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : t('schedule.saveChanges')}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Swap Day Dialog */}
			<Dialog open={!!swapSourceDay} onOpenChange={(open) => !open && setSwapSourceDay(null)}>
				<DialogContent className="sm:max-w-sm bg-white w-[95vw] rounded-xl">
					<DialogHeader>
						<DialogTitle>{t('schedule.swapTitle').replace('{day}', swapSourceDay)}</DialogTitle>
						<DialogDescription>
							{t('schedule.swapDesc')}
						</DialogDescription>
					</DialogHeader>
					<div className="grid grid-cols-2 gap-2 py-4">
						{days.map(d => (
							d !== swapSourceDay && (
								<Button
									key={d}
									variant="outline"
									className="justify-center hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
									onClick={() => handleSwapDays(d)}
								>
									{t('schedule.day')} {d}
								</Button>
							)
						))}
					</div>
					<DialogFooter>
						<Button variant="ghost" onClick={() => setSwapSourceDay(null)}>{t('common.cancel')}</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

		</div>
	);
};

export default PlanSchedulePage;