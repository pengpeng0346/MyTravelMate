import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for Leaflet marker icons in React/Vite
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

// Configure default icon
let DefaultIcon = L.icon({
	iconUrl: icon,
	shadowUrl: iconShadow,
	iconSize: [25, 41],
	iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

const MapModal = ({ isOpen, onClose, attraction }) => {
	const mapRef = useRef(null);
	const mapInstanceRef = useRef(null);

	useEffect(() => {
		// Only initialize if we have a DOM element (mapRef.current) and no existing map instance
		if (isOpen && mapRef.current && !mapInstanceRef.current) {
			// Initialize Map
			const map = L.map(mapRef.current).setView(
				[attraction.coordinates.lat, attraction.coordinates.lng],
				15
			);

			mapInstanceRef.current = map;

			// Add Tile Layer
			L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
				attribution: '© OpenStreetMap contributors'
			}).addTo(map);

			// Add Marker
			L.marker([attraction.coordinates.lat, attraction.coordinates.lng])
				.addTo(map)
				.bindPopup(`<strong>${attraction.name}</strong><br>${attraction.location}`)
				.openPopup();

			// Force a map resize calculation after a short delay to fix rendering issues
			setTimeout(() => {
				map.invalidateSize();
			}, 100);
		}

		// Cleanup function: remove map when unmounting or when isOpen changes to false
		return () => {
			if (mapInstanceRef.current) {
				mapInstanceRef.current.remove();
				mapInstanceRef.current = null;
			}
		};
	}, [isOpen, attraction]);

	// Don't render until open
	if (!isOpen) return null;

	const openInMaps = () => {
		const url = `https://www.openstreetmap.org/?mlat=${attraction.coordinates.lat}&mlon=${attraction.coordinates.lng}#map=15/${attraction.coordinates.lat}/${attraction.coordinates.lng}`;
		window.open(url, '_blank');
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 bg-white/80 z-50 backdrop-blur-sm"
						onClick={onClose}
					/>
					<motion.div
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{ opacity: 1, scale: 1 }}
						exit={{ opacity: 0, scale: 0.95 }}
						className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-full md:max-w-3xl bg-white rounded-2xl shadow-2xl z-50 overflow-hidden flex flex-col"
					>
						<div className="flex items-center justify-between p-4 border-b">
							<div className="flex items-center gap-3">
								<div className="bg-blue-100 p-2 rounded-lg">
									<MapPin className="w-5 h-5 text-blue-600" />
								</div>
								<div>
									<h3 className="font-bold text-lg text-gray-900">{attraction.name}</h3>
									<p className="text-sm text-gray-500">{attraction.location}</p>
								</div>
							</div>
							<Button
								onClick={onClose}
								variant="ghost"
								size="icon"
								className="rounded-full"
							>
								<X className="w-5 h-5" />
							</Button>
						</div>

						{/* Map Container */}
						<div className="flex-1 w-full min-h-[400px] h-[400px] relative bg-gray-100">
							<div ref={mapRef} className="w-full h-full z-0" />
						</div>

						<div className="p-4 border-t bg-gray-50">
							<Button
								onClick={openInMaps}
								className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
							>
								<ExternalLink className="w-4 h-4 mr-2" />
								Open in OpenStreetMap
							</Button>
						</div>
					</motion.div>
				</>
			)}
		</AnimatePresence>
	);
};

export default MapModal;