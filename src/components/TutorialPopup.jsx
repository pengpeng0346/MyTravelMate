import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';
import {
	X,
	Search,
	Heart,
	ArrowUpDown,
	Languages,
	Map,
	ChevronRight,
	ChevronLeft
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const TutorialPopup = ({ isOpen, onClose }) => {
	const { t } = useLanguage();
	const [currentStep, setCurrentStep] = useState(0);

	// Reset step when opened
	useEffect(() => {
		if (isOpen) {
			setCurrentStep(0);
		}
	}, [isOpen]);

	const steps = [
		{
			title: "tutorial.step1.title",
			desc: "tutorial.step1.desc",
			icon: <Search className="w-16 h-16 text-blue-500 mb-4" />,
			color: "bg-blue-50"
		},
		{
			title: "tutorial.step2.title",
			desc: "tutorial.step2.desc",
			icon: <Heart className="w-16 h-16 text-red-500 mb-4 fill-red-100" />,
			color: "bg-red-50"
		},
		{
			title: "tutorial.step3.title",
			desc: "tutorial.step3.desc",
			icon: <ArrowUpDown className="w-16 h-16 text-green-500 mb-4" />,
			color: "bg-green-50"
		},
		{
			title: "tutorial.step4.title",
			desc: "tutorial.step4.desc",
			icon: <Languages className="w-16 h-16 text-purple-500 mb-4" />,
			color: "bg-purple-50"
		},
		{
			title: "tutorial.step5.title",
			desc: "tutorial.step5.desc",
			icon: <Map className="w-16 h-16 text-orange-500 mb-4" />,
			color: "bg-orange-50"
		}
	];

	const handleNext = () => {
		if (currentStep < steps.length - 1) {
			setCurrentStep(prev => prev + 1);
		} else {
			onClose();
		}
	};

	const handlePrev = () => {
		if (currentStep > 0) {
			setCurrentStep(prev => prev - 1);
		}
	};

	return (
		<AnimatePresence>
			{isOpen && (
				<div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={onClose}
						className="absolute inset-0 bg-black/40 backdrop-blur-sm"
					/>
					<motion.div
						initial={{ scale: 0.9, opacity: 0, y: 20 }}
						animate={{ scale: 1, opacity: 1, y: 0 }}
						exit={{ scale: 0.9, opacity: 0, y: 20 }}
						transition={{ type: "spring", damping: 25, stiffness: 300 }}
						className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden z-[70]"
					>
						{/* Header / Progress Bar */}
						<div className="absolute top-0 left-0 right-0 h-1.5 bg-gray-100">
							<motion.div
								className="h-full bg-blue-600"
								initial={{ width: "0%" }}
								animate={{ width: `${((currentStep + 1) / steps.length) * 100}%` }}
								transition={{ duration: 0.3 }}
							/>
						</div>

						<button
							onClick={onClose}
							className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors z-10"
						>
							<X className="w-5 h-5 text-gray-500" />
						</button>

						<div className="p-8 pt-12">
							<div className="text-center mb-2">
								<span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
									{t('nav.tutorial')} {currentStep + 1} / {steps.length}
								</span>
							</div>

							<AnimatePresence mode="wait">
								<motion.div
									key={currentStep}
									initial={{ opacity: 0, x: 20 }}
									animate={{ opacity: 1, x: 0 }}
									exit={{ opacity: 0, x: -20 }}
									transition={{ duration: 0.2 }}
									className="flex flex-col items-center text-center"
								>
									<div className={`p-6 rounded-full ${steps[currentStep].color} mb-6 shadow-inner`}>
										{steps[currentStep].icon}
									</div>

									<h2 className="text-2xl font-bold text-gray-900 mb-3">
										{t(steps[currentStep].title)}
									</h2>

									<p className="text-gray-600 leading-relaxed min-h-[5rem]">
										{t(steps[currentStep].desc)}
									</p>
								</motion.div>
							</AnimatePresence>

							<div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
								<Button
									variant="ghost"
									onClick={handlePrev}
									disabled={currentStep === 0}
									className={`${currentStep === 0 ? 'invisible' : ''} text-gray-500 hover:text-gray-900`}
								>
									<ChevronLeft className="w-4 h-4 mr-1" />
									{t('common.prev')}
								</Button>

								<div className="flex gap-1.5">
									{steps.map((_, idx) => (
										<div
											key={idx}
											className={`w-2 h-2 rounded-full transition-colors ${idx === currentStep ? 'bg-blue-600' : 'bg-gray-200'}`}
										/>
									))}
								</div>

								<Button onClick={handleNext} className="bg-blue-600 hover:bg-blue-700 text-white min-w-[6rem]">
									{currentStep === steps.length - 1 ? (
										t('common.finish')
									) : (
										<>
											{t('common.next')} <ChevronRight className="w-4 h-4 ml-1" />
										</>
									)}
								</Button>
							</div>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>
	);
};

export default TutorialPopup;