import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useWishlist } from '@/contexts/WishlistContext';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { Helmet } from 'react-helmet';

const PlanMapPage = () => {
	const { planId } = useParams();
	const navigate = useNavigate();
	const { plans, wishlist } = useWishlist();

	const mapContainerRef = useRef(null);
	const mapInstanceRef = useRef(null);
	const markersRef = useRef([]);

	const [loading, setLoading] = useState(true);

	const plan = plans.find(p => p.id === planId);

	// Memoize planItems to prevent unnecessary effect triggers
	const planItems = useMemo(() =>
		wishlist.filter(item => item.plan_id === planId),
		[wishlist, planId]
	);

	useEffect(() => {
		let isMounted = true;

		const initMap = async () => {
			if (!plan) {
				if (isMounted) setLoading(false);
				return;
			}

			try {
				const google = await loadGoogleMaps();
				if (!isMounted) return;

				// 1. Create Map Instance ONLY if it doesn't exist yet
				if (!mapInstanceRef.current && mapContainerRef.current) {
					// Default initialization
					let initialCenter = { lat: 20, lng: 0 };
					let initialZoom = 2;

					// Attempt to center on city if not yet loaded
					const geocoder = new google.maps.Geocoder();
					let cityQuery = plan.city;

					// Handle special cases or country appending
					if (plan.city === 'Hong Kong') cityQuery = 'Hong Kong';
					else if (plan.city === 'Macau') cityQuery = 'Macau';
					else if (plan.city === 'Taipei') cityQuery = 'Taipei, Taiwan';
					else if (plan.country) cityQuery = `${plan.city}, ${plan.country}`;

					try {
						const result = await new Promise((resolve) => {
							geocoder.geocode({ address: cityQuery }, (results, status) => {
								if (status === 'OK' && results[0]) resolve(results[0]);
								else resolve(null);
							});
						});

						if (result) {
							initialCenter = result.geometry.location;
							initialZoom = 12;
						}
					} catch (e) {
						console.warn('City geocode failed, using default center');
					}

					if (!isMounted) return;

					mapInstanceRef.current = new google.maps.Map(mapContainerRef.current, {
						center: initialCenter,
						zoom: initialZoom,
						mapTypeControl: false,
						streetViewControl: false,
						fullscreenControl: false,
						styles: [
							{
								featureType: 'poi',
								elementType: 'labels',
								stylers: [{ visibility: 'off' }],
							},
						],
					});
				}

				// 2. Update Markers
				// We call this regardless of whether map was just created or already existed
				// ensuring markers stay in sync with planItems
				if (mapInstanceRef.current) {
					await updateMarkers(google);
				}

				if (isMounted) setLoading(false);

			} catch (err) {
				console.error('Map init error:', err);
				if (isMounted) setLoading(false);
			}
		};

		const updateMarkers = async (google) => {
			// Clear existing markers to prevent duplication
			if (markersRef.current.length > 0) {
				markersRef.current.forEach(marker => marker.setMap(null));
				markersRef.current = [];
			}

			const bounds = new google.maps.LatLngBounds();
			const geocoder = new google.maps.Geocoder();
			let hasValidLocations = false;

			for (const item of planItems) {
				if (!isMounted) break;

				// Prioritize existing coordinates to avoid API calls
				if (item.lat && item.lng) {
					const location = { lat: item.lat, lng: item.lng };
					createMarker(location, item, google);
					bounds.extend(location);
					hasValidLocations = true;
				} else {
					// Fallback geocoding
					const query = `${item.place_name} ${item.location || ''}`;
					try {
						const result = await new Promise((resolve) => {
							// Small delay to avoid rate limits if loop is tight
							setTimeout(() => {
								geocoder.geocode({ address: query }, (results, status) => {
									resolve(status === 'OK' ? results[0] : null);
								});
							}, 200);
						});

						if (result && isMounted) {
							const location = result.geometry.location;
							createMarker(location, item, google);
							bounds.extend(location);
							hasValidLocations = true;
						}
					} catch (e) {
						console.warn('Marker geocode error:', e);
					}
				}
			}

			// Adjust map view to fit markers
			if (hasValidLocations && mapInstanceRef.current && isMounted) {
				mapInstanceRef.current.fitBounds(bounds);

				// Prevent zooming in too close if only 1 marker
				const listener = google.maps.event.addListener(mapInstanceRef.current, 'idle', () => {
					if (mapInstanceRef.current.getZoom() > 16) {
						mapInstanceRef.current.setZoom(16);
					}
					google.maps.event.removeListener(listener);
				});
			}
		};

		const createMarker = (location, item, google) => {
			const marker = new google.maps.Marker({
				position: location,
				map: mapInstanceRef.current,
				title: item.place_name,
				animation: google.maps.Animation.DROP,
			});

			// Add info window on click
			const infoWindow = new google.maps.InfoWindow({
				content: `
                <div style="padding: 8px; max-width: 200px;">
                    <h3 style="font-weight: bold; margin-bottom: 4px;">${item.place_name}</h3>
                    <p style="font-size: 12px; color: #666;">${item.category || 'Attraction'}</p>
                </div>
            `
			});

			marker.addListener('click', () => {
				infoWindow.open(mapInstanceRef.current, marker);
			});

			markersRef.current.push(marker);
		};

		initMap();

		// Cleanup function
		return () => {
			isMounted = false;
			// Clean up markers
			if (markersRef.current.length > 0) {
				markersRef.current.forEach(m => m.setMap(null));
				markersRef.current = [];
			}
			// We do NOT destroy mapInstanceRef here to allow reuse if unmount/remount logic permits,
			// but typically in this router setup, a new page load will create a new ref context.
			// Explicitly clearing the ref instance isn't strictly necessary but good practice if we want fresh state next mount.
			mapInstanceRef.current = null;
		};
	}, [plan, planItems, planId]);

	if (!plan && !loading) {
		return (
			<div className="h-screen flex flex-col items-center justify-center gap-4">
				<p className="text-gray-500">Plan not found.</p>
				<Button onClick={() => navigate('/wishlist')}>Back to Plans</Button>
			</div>
		);
	}

	return (
		<div className="relative h-screen w-full">
			<Helmet>
				<title>{plan?.title ? `${plan.title} - Map` : 'Trip Map'}</title>
			</Helmet>

			{/* Back Button Overlay */}
			<div className="absolute top-4 left-4 z-10">
				<Button
					variant="secondary"
					className="shadow-md bg-white/90 backdrop-blur hover:bg-white"
					onClick={() => navigate('/wishlist')}
				>
					<span className="mr-2">←</span> Back to Plans
				</Button>
			</div>

			<div ref={mapContainerRef} className="absolute inset-0 bg-gray-100" />

			{loading && (
				<div className="absolute inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
					<div className="flex flex-col items-center gap-3">
						<div className="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full" />
						<p className="text-sm font-medium text-gray-600">Loading Map...</p>
					</div>
				</div>
			)}
		</div>
	);
};

export default PlanMapPage;