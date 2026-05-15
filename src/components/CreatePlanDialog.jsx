import React, { useState, useEffect, useRef } from 'react';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	DialogClose
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useWishlist } from '@/contexts/WishlistContext';
import { countries, getCities } from '@/lib/countriesData';
import { useToast } from '@/components/ui/use-toast';
import { Calendar as CalendarIcon, Clock, MapPin, Hotel, Loader2 } from 'lucide-react';
import SearchableSelect from '@/components/ui/searchable-select';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';
import { useLanguage } from '@/contexts/LanguageContext';

const CreatePlanDialog = ({ trigger, open, onOpenChange }) => {
	const { t } = useLanguage();
	const [title, setTitle] = useState('');
	const [country, setCountry] = useState('');
	const [city, setCity] = useState('');

	// Date and Time state
	const [startDate, setStartDate] = useState('');
	const [startTime, setStartTime] = useState('09:00');
	const [endDate, setEndDate] = useState('');
	const [endTime, setEndTime] = useState('18:00');

	// Accommodation state
	const [accommodationName, setAccommodationName] = useState('');
	const [accommodationLocation, setAccommodationLocation] = useState(null);
	const [predictions, setPredictions] = useState([]);
	const [showPredictions, setShowPredictions] = useState(false);
	const [isSearchingPlace, setIsSearchingPlace] = useState(false);

	const accommodationWrapperRef = useRef(null);
	const autocompleteService = useRef(null);
	const placesService = useRef(null);

	const [isSubmitting, setIsSubmitting] = useState(false);
	const { createPlan } = useWishlist();
	const { toast } = useToast();

	// Internal open state if not controlled externally
	const [internalOpen, setInternalOpen] = useState(false);
	const isControlled = open !== undefined;
	const isOpen = isControlled ? open : internalOpen;
	const setIsOpen = isControlled ? onOpenChange : setInternalOpen;

	const availableCities = country ? getCities(country) : [];

	// Initialize Google Maps Services
	useEffect(() => {
		if (isOpen) {
			loadGoogleMaps().then((google) => {
				if (!autocompleteService.current) {
					autocompleteService.current = new google.maps.places.AutocompleteService();
				}
				if (!placesService.current) {
					placesService.current = new google.maps.places.PlacesService(document.createElement('div'));
				}
			});
		}
	}, [isOpen]);

	// Click outside to close predictions
	useEffect(() => {
		const handleClickOutside = (event) => {
			if (accommodationWrapperRef.current && !accommodationWrapperRef.current.contains(event.target)) {
				setShowPredictions(false);
			}
		};

		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	const handleAccommodationInput = (e) => {
		const value = e.target.value;
		setAccommodationName(value);

		if (!value.trim()) {
			setPredictions([]);
			setShowPredictions(false);
			return;
		}

		if (autocompleteService.current) {
			setIsSearchingPlace(true);

			// Fixed: Using only 'lodging' to strictly target accommodations.
			const request = {
				input: value,
				types: ['lodging']
			};

			autocompleteService.current.getPlacePredictions(request, (results, status) => {
				setIsSearchingPlace(false);
				if (results && status === 'OK') {
					setPredictions(results);
					setShowPredictions(true);
				} else {
					setPredictions([]);
					setShowPredictions(false);
				}
			});
		}
	};

	const handlePredictionSelect = (prediction) => {
		setAccommodationName(prediction.description);
		setShowPredictions(false);

		if (placesService.current) {
			placesService.current.getDetails({
				placeId: prediction.place_id,
				fields: ['name', 'geometry', 'formatted_address']
			}, (place, status) => {
				if (status === 'OK' && place.geometry && place.geometry.location) {
					setAccommodationName(place.name || prediction.description);
					setAccommodationLocation({
						lat: place.geometry.location.lat(),
						lng: place.geometry.location.lng()
					});
				}
			});
		}
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!title.trim() || !country || !city || !startDate || !endDate) {
			toast({
				title: t('plan.create.toast.missingTitle'),
				description: t('plan.create.toast.missingDesc'),
				variant: "destructive"
			});
			return;
		}

		const startDateTime = new Date(`${startDate}T${startTime}`);
		const endDateTime = new Date(`${endDate}T${endTime}`);

		if (endDateTime <= startDateTime) {
			toast({
				title: t('plan.create.toast.invalidDatesTitle'),
				description: t('plan.create.toast.invalidDatesDesc'),
				variant: "destructive"
			});
			return;
		}

		setIsSubmitting(true);
		// Updated to pass accommodationName and accommodationLocation
		const result = await createPlan(
			title,
			country,
			city,
			startDateTime.toISOString(),
			endDateTime.toISOString(),
			accommodationName,
			accommodationLocation
		);
		setIsSubmitting(false);

		if (result) {
			setTitle('');
			setCountry('');
			setCity('');
			setStartDate('');
			setEndDate('');
			setStartTime('09:00');
			setEndTime('18:00');
			setAccommodationName('');
			setAccommodationLocation(null);
			setPredictions([]);
			setIsOpen(false);
		}
	};

	const handleCountryChange = (selectedCountry) => {
		setCountry(selectedCountry);
		setCity('');
	};

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			{trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
			<DialogContent className="sm:max-w-[550px] bg-white w-full h-full sm:h-auto sm:max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-none sm:rounded-lg">
				<form onSubmit={handleSubmit} className="flex flex-col h-full sm:h-auto">
					<DialogHeader className="shrink-0 mb-4 sm:mb-0">
						<DialogTitle className="text-lg sm:text-xl">{t('plan.create.title')}</DialogTitle>
						<DialogDescription className="text-sm">
							{t('plan.create.desc')}
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 sm:gap-6 py-4 flex-grow sm:flex-grow-0 pb-32">
						{/* Title Section */}
						<div className="grid gap-1.5 sm:gap-2">
							<Label htmlFor="name" className="text-sm font-semibold text-gray-700">{t('plan.create.tripName')}</Label>
							<Input
								id="name"
								value={title}
								onChange={(e) => setTitle(e.target.value)}
								placeholder={t('plan.create.tripNamePlaceholder')}
								required
							/>
						</div>

						{/* Destination Section */}
						<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
							<div className="grid gap-1.5 sm:gap-2">
								<Label htmlFor="country" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
									<MapPin className="w-3 h-3" /> {t('plan.create.country')}
								</Label>
								<SearchableSelect
									options={countries}
									value={country}
									onChange={handleCountryChange}
									placeholder={t('plan.create.selectCountry')}
									allowCustom={true}
								/>
							</div>
							<div className="grid gap-1.5 sm:gap-2">
								<Label htmlFor="city" className="text-sm font-semibold text-gray-700">
									{t('plan.create.city')}
								</Label>
								<SearchableSelect
									options={availableCities}
									value={city}
									onChange={setCity}
									placeholder={country ? t('plan.create.selectCity') : t('plan.create.selectCountryFirst')}
									disabled={!country && !city}
									allowCustom={true}
								/>
							</div>
						</div>

						{/* Accommodation Section */}
						<div className="grid gap-1.5 sm:gap-2 relative" ref={accommodationWrapperRef}>
							<Label htmlFor="accommodation" className="text-sm font-semibold text-gray-700 flex items-center gap-1">
								<Hotel className="w-3 h-3" /> {t('plan.create.accommodation')}
							</Label>
							<div className="relative">
								<Input
									id="accommodation"
									value={accommodationName}
									onChange={handleAccommodationInput}
									onFocus={() => {
										if (predictions.length > 0) setShowPredictions(true);
									}}
									placeholder={t('plan.create.accommodationPlaceholder')}
									className="bg-background"
									autoComplete="off"
								/>
								{isSearchingPlace && (
									<div className="absolute right-3 top-1/2 -translate-y-1/2">
										<Loader2 className="w-4 h-4 animate-spin text-gray-400" />
									</div>
								)}
							</div>

							{/* Predictions Dropdown */}
							{showPredictions && predictions.length > 0 && (
								<ul className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto py-1 top-full">
									{predictions.map((prediction) => (
										<li
											key={prediction.place_id}
											onClick={() => handlePredictionSelect(prediction)}
											className="px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm flex items-start gap-2"
										>
											<MapPin className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
											<div className="flex flex-col">
												<span className="font-medium text-gray-900">
													{prediction.structured_formatting?.main_text || prediction.description}
												</span>
												<span className="text-xs text-gray-500">
													{prediction.structured_formatting?.secondary_text}
												</span>
											</div>
										</li>
									))}
									<li className="px-2 py-1 border-t border-gray-100 flex justify-end">
										<img src="https://maps.gstatic.com/mapfiles/api-3/images/powered-by-google-on-white3.png" alt="Powered by Google" className="h-4 object-contain" />
									</li>
								</ul>
							)}
						</div>

						{/* Date & Time Section */}
						<div className="grid gap-4 p-4 bg-gray-50 rounded-lg border border-gray-100">
							<h4 className="font-medium text-sm text-gray-900 flex items-center gap-2">
								<CalendarIcon className="w-4 h-4 text-blue-600" />
								{t('plan.create.schedule')}
							</h4>

							{/* Start Date/Time */}
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								<div className="grid gap-1.5 sm:gap-2">
									<Label htmlFor="start-date" className="text-xs font-medium text-gray-500">{t('plan.create.startDate')}</Label>
									<Input
										id="start-date"
										type="date"
										required
										value={startDate}
										onChange={(e) => setStartDate(e.target.value)}
										className="bg-white"
									/>
								</div>
								<div className="grid gap-1.5 sm:gap-2">
									<Label htmlFor="start-time" className="text-xs font-medium text-gray-500 flex items-center gap-1">
										<Clock className="w-3 h-3" /> {t('plan.create.startTime')}
									</Label>
									<Input
										id="start-time"
										type="time"
										required
										value={startTime}
										onChange={(e) => setStartTime(e.target.value)}
										className="bg-white"
									/>
								</div>
							</div>

							{/* End Date/Time */}
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
								<div className="grid gap-1.5 sm:gap-2">
									<Label htmlFor="end-date" className="text-xs font-medium text-gray-500">{t('plan.create.endDate')}</Label>
									<Input
										id="end-date"
										type="date"
										required
										min={startDate}
										value={endDate}
										onChange={(e) => setEndDate(e.target.value)}
										className="bg-white"
									/>
								</div>
								<div className="grid gap-1.5 sm:gap-2">
									<Label htmlFor="end-time" className="text-xs font-medium text-gray-500 flex items-center gap-1">
										<Clock className="w-3 h-3" /> {t('plan.create.endTime')}
									</Label>
									<Input
										id="end-time"
										type="time"
										required
										value={endTime}
										onChange={(e) => setEndTime(e.target.value)}
										className="bg-white"
									/>
								</div>
							</div>
						</div>

					</div>
					<DialogFooter className="gap-2 sm:gap-0 mt-auto sm:mt-0 shrink-0">
						<DialogClose asChild>
							<Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="h-10 sm:h-10">
								{t('plan.create.back')}
							</Button>
						</DialogClose>
						<Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 h-10 sm:h-10">
							{isSubmitting ? t('plan.create.submitting') : t('plan.create.submit')}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};

export default CreatePlanDialog;