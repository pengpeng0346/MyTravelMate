import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Target, Link as LinkIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { countries, getCities } from '@/lib/countriesData';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import SearchableSelect from '@/components/ui/searchable-select';

const SearchForm = ({ onSearch, isSearching, savedPreferences }) => {
	const { t } = useLanguage();
	const navigate = useNavigate();
	const [activeTab, setActiveTab] = useState('recommendation'); // 'recommendation' or 'direct'

	// Recommendation State
	const [country, setCountry] = useState('');
	const [city, setCity] = useState('');
	const [travelPurpose, setTravelPurpose] = useState('');
	const [availableCities, setAvailableCities] = useState([]);

	// Direct Search State
	const [keyword, setKeyword] = useState('');

	const travelPurposes = [
		'Sightseeing',
		'Adventure',
		'Culture & History',
		'Relaxation',
		'Food & Dining',
		'Shopping',
		'Nature & Wildlife',
		'Entertainment'
	];

	useEffect(() => {
		if (savedPreferences) {
			setCountry(savedPreferences.country);
			const cities = getCities(savedPreferences.country);
			setAvailableCities(cities);

			// Only set city if it exists in the new list or matches previous custom entry
			setCity(savedPreferences.city);

			setTravelPurpose(savedPreferences.travel_purpose);
		}
	}, [savedPreferences]);

	const handleCountryChange = (selectedCountry) => {
		setCountry(selectedCountry);
		const cities = getCities(selectedCountry);
		setAvailableCities(cities);
		setCity(''); // Reset city selection when country changes
	};

	const handleSubmit = (e) => {
		e.preventDefault();
		if (activeTab === 'recommendation') {
			onSearch({
				type: 'recommendation',
				country,
				city,
				travelPurpose,
			});
		} else {
			onSearch({
				type: 'direct',
				query: keyword
			});
		}
	};

	const isFormValid = activeTab === 'recommendation'
		? (country && city && travelPurpose)
		: (keyword.trim().length > 0);

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.6, delay: 0.2 }}
			className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-12 border border-gray-100 relative z-20"
		>
			{/* Tabs */}
			<div className="flex flex-wrap p-1 bg-gray-100 rounded-xl mb-6 w-full md:w-fit">
				<button
					type="button"
					onClick={() => setActiveTab('recommendation')}
					className={cn(
						"flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap",
						activeTab === 'recommendation' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
					)}
				>
					{t('search.tab.recommendation')}
				</button>
				<button
					type="button"
					onClick={() => setActiveTab('direct')}
					className={cn(
						"flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 whitespace-nowrap",
						activeTab === 'direct' ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
					)}
				>
					{t('search.tab.direct')}
				</button>
				<button
					type="button"
					onClick={() => navigate('/extract')}
					className="flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 text-gray-500 hover:text-gray-700 flex items-center justify-center gap-2 whitespace-nowrap"
				>
					<LinkIcon className="w-4 h-4" />
					{t('search.tab.extractLink')}
				</button>
			</div>

			<form onSubmit={handleSubmit} className="space-y-6">
				{activeTab === 'recommendation' ? (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="grid grid-cols-1 md:grid-cols-3 gap-6"
					>
						<div className="space-y-2">
							<Label className="flex items-center gap-2 text-gray-700 font-medium text-base">
								<MapPin className="w-4 h-4 text-blue-500" />
								{t('search.country')}
							</Label>
							<SearchableSelect
								options={countries}
								value={country}
								onChange={handleCountryChange}
								placeholder={t('search.selectCountry')}
							/>
						</div>

						<div className="space-y-2">
							<Label className="flex items-center gap-2 text-gray-700 font-medium text-base">
								<MapPin className="w-4 h-4 text-purple-500" />
								{t('search.city')}
							</Label>
							<SearchableSelect
								options={availableCities}
								value={city}
								onChange={setCity}
								placeholder={country ? t('search.selectCity') : t('search.selectCountryFirst')}
								disabled={!country}
								allowCustom={true}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="purpose" className="flex items-center gap-2 text-gray-700 font-medium text-base">
								<Target className="w-4 h-4 text-green-500" />
								{t('search.purpose')}
							</Label>
							<select
								id="purpose"
								value={travelPurpose}
								onChange={(e) => setTravelPurpose(e.target.value)}
								className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 outline-none text-gray-800 bg-gray-50 hover:border-gray-400 cursor-pointer appearance-none"
								style={{
									backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
									backgroundPosition: `right 0.5rem center`,
									backgroundRepeat: `no-repeat`,
									backgroundSize: `1.5em 1.5em`,
									paddingRight: `2.5rem`
								}}
								required
							>
								<option value="" disabled>{t('search.selectPurpose')}</option>
								{travelPurposes.map((purpose) => (
									<option key={purpose} value={purpose}>{t(`purpose.${purpose}`)}</option>
								))}
							</select>
						</div>
					</motion.div>
				) : (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						className="space-y-2"
					>
						<Label htmlFor="keyword" className="flex items-center gap-2 text-gray-700 font-medium text-base">
							<Search className="w-4 h-4 text-blue-500" />
							{t('search.keyword')}
						</Label>
						<Input
							id="keyword"
							type="text"
							value={keyword}
							onChange={(e) => setKeyword(e.target.value)}
							placeholder={t('search.placeholder')}
							className="w-full px-4 py-3 h-12 text-lg border-gray-300 focus:ring-2 focus:ring-blue-500"
						/>
					</motion.div>
				)}

				<Button
					type="submit"
					disabled={!isFormValid || isSearching}
					className="w-full bg-gradient-to-r from-blue-600 to-purple-700 hover:from-blue-700 hover:to-purple-800 text-white font-semibold py-3.5 rounded-xl transition-all duration-300 transform hover:scale-[1.01] disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none shadow-md hover:shadow-lg"
				>
					{isSearching ? (
						<div className="flex items-center justify-center gap-2">
							<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
							{t('search.button.searching')}
						</div>
					) : (
						<div className="flex items-center justify-center gap-2">
							<Search className="w-5 h-5" />
							{activeTab === 'recommendation' ? t('search.button.recommend') : t('search.button.search')}
						</div>
					)}
				</Button>
			</form>
		</motion.div>
	);
};

export default SearchForm;