import React from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import AttractionCard from '@/components/AttractionCard';
import { Button } from '@/components/ui/button';

const AttractionsList = ({ attractions, onLoadMore, hasMore, isLoadingMore }) => {
	return (
		<motion.div
			layout
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			exit={{ opacity: 0 }}
			transition={{ duration: 0.5 }}
			className="space-y-8 pb-8"
		>
			<motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
				{attractions.map((attraction, index) => (
					<AttractionCard
						key={`${attraction.id}-${index}`}
						attraction={attraction}
						index={index}
					/>
				))}
			</motion.div>

			{hasMore && (
				<div className="flex justify-center mt-12 pt-4">
					<Button
						onClick={onLoadMore}
						disabled={isLoadingMore}
						variant="outline"
						className="px-8 py-6 text-lg border-2 border-blue-500 text-blue-600 hover:bg-blue-50 hover:text-blue-700 hover:border-blue-600 transition-all duration-300 font-semibold shadow-sm hover:shadow-md min-w-[200px]"
					>
						{isLoadingMore ? (
							<>
								<Loader2 className="mr-2 h-5 w-5 animate-spin" />
								Loading...
							</>
						) : (
							"More info"
						)}
					</Button>
				</div>
			)}
		</motion.div>
	);
};

export default AttractionsList;