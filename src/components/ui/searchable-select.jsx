import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Search, Check, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

const SearchableSelect = ({
	options = [],
	value,
	onChange,
	placeholder,
	disabled = false,
	className,
	allowCustom = false
}) => {
	const [isOpen, setIsOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState('');
	// Update inputPlaceholder to the new static text
	const [inputPlaceholder] = useState("사용자의 언어로 국가 및 도시 검색"); 
	const containerRef = useRef(null);
	const inputRef = useRef(null);
	const { t } = useLanguage();

	const filteredOptions = options.filter(option =>
		option.toLowerCase().includes(searchTerm.toLowerCase())
	);

	useEffect(() => {
		const handleClickOutside = (event) => {
			if (containerRef.current && !containerRef.current.contains(event.target)) {
				setIsOpen(false);
			}
		};
		document.addEventListener('mousedown', handleClickOutside);
		return () => document.removeEventListener('mousedown', handleClickOutside);
	}, []);

	useEffect(() => {
		if (isOpen && inputRef.current) {
			inputRef.current.focus();
		}
		if (!isOpen) {
			setSearchTerm('');
		}
	}, [isOpen]);

	// Removed the dynamic language detection for inputPlaceholder as per request.
	// The inputPlaceholder is now a static string defined at the top.

	const handleSelect = (option) => {
		onChange(option);
		setIsOpen(false);
		setSearchTerm('');
	};

	const showCustomOption = allowCustom && searchTerm.trim() !== '' &&
		!options.some(opt => opt.toLowerCase() === searchTerm.trim().toLowerCase());

	return (
		<div className={cn("relative w-full", className)} ref={containerRef}>
			<button
				type="button"
				onClick={() => !disabled && setIsOpen(!isOpen)}
				disabled={disabled}
				className={cn(
					"w-full px-4 py-3 text-left border border-gray-300 rounded-lg flex items-center justify-between transition-all duration-200 bg-gray-50",
					"hover:border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500",
					disabled && "opacity-50 cursor-not-allowed bg-gray-100",
					isOpen && "ring-2 ring-blue-500 border-blue-500 bg-white",
					!value && "text-gray-500",
					value && "text-gray-800"
				)}
			>
				<span className="block truncate">
					{value || placeholder}
				</span>
				<ChevronDown
					className={cn(
						"w-4 h-4 text-gray-500 transition-transform duration-200",
						isOpen && "transform rotate-180"
					)}
				/>
			</button>

			<AnimatePresence>
				{isOpen && (
					<motion.div
						initial={{ opacity: 0, y: -10 }}
						animate={{ opacity: 1, y: 0 }}
						exit={{ opacity: 0, y: -10 }}
						transition={{ duration: 0.15 }}
						className="absolute z-[60] w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden"
						style={{ maxHeight: '300px', display: 'flex', flexDirection: 'column' }}
					>
						<div className="p-2 border-b border-gray-100 bg-gray-50 shrink-0">
							<div className="relative">
								<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
								<input
									ref={inputRef}
									type="text"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
									className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-gray-400"
									placeholder={inputPlaceholder}
								/>
							</div>
						</div>

						<div className="overflow-y-auto" style={{ maxHeight: '200px' }}>
							{showCustomOption && (
								<button
									type="button"
									onClick={() => handleSelect(searchTerm)}
									className="w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 transition-colors flex items-center gap-2 text-blue-600 font-medium border-b border-gray-50"
								>
									<Plus className="w-4 h-4" />
									Use "{searchTerm}"
								</button>
							)}

							{filteredOptions.length > 0 ? (
								filteredOptions.map((option) => (
									<button
										key={option}
										type="button"
										onClick={() => handleSelect(option)}
										className={cn(
											"w-full px-4 py-2.5 text-left text-sm hover:bg-blue-50 transition-colors flex items-center justify-between",
											value === option ? "text-blue-600 bg-blue-50 font-medium" : "text-gray-700"
										)}
									>
										<span className="truncate">{option}</span>
										{value === option && <Check className="w-4 h-4 flex-shrink-0" />}
									</button>
								))
							) : (
								!showCustomOption && (
									<div className="px-4 py-6 text-sm text-gray-500 text-center">
										No matching results found
									</div>
								)
							)}
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export default SearchableSelect;