import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useWishlist } from '@/contexts/WishlistContext';

const CreateItineraryDialog = ({ planId, planTitle, trigger, itinerary = null }) => {
	const [startDate, setStartDate] = useState('');
	const [endDate, setEndDate] = useState('');
	const [startTime, setStartTime] = useState('09:00');
	const [endTime, setEndTime] = useState('18:00');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [open, setOpen] = useState(false);
	const { createItinerary, updateItinerary } = useWishlist();
	const navigate = useNavigate();

	useEffect(() => {
		if (itinerary && open) {
			// Parse ISO strings from DB which are in UTC/ISO format
			// new Date(isoString) creates a date object in local time
			const start = new Date(itinerary.start_date);
			const end = new Date(itinerary.end_date);

			const pad = (n) => n.toString().padStart(2, '0');

			// Extract local date parts for the inputs
			setStartDate(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
			setStartTime(`${pad(start.getHours())}:${pad(start.getMinutes())}`);

			setEndDate(`${end.getFullYear()}-${pad(end.getMonth() + 1)}-${pad(end.getDate())}`);
			setEndTime(`${pad(end.getHours())}:${pad(end.getMinutes())}`);
		} else if (!itinerary && open) {
			// Reset to defaults if creating new
			setStartDate('');
			setEndDate('');
			setStartTime('09:00');
			setEndTime('18:00');
		}
	}, [itinerary, open]);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!startDate || !endDate) return;

		setIsSubmitting(true);

		// Combine date (YYYY-MM-DD) and time (HH:mm) into a Date object
		// This uses local time interpretation which is what we want for user input
		const startDateTime = new Date(`${startDate}T${startTime}`);
		const endDateTime = new Date(`${endDate}T${endTime}`);

		try {
			if (itinerary) {
				// Update existing itinerary via Context
				// toISOString() converts local time to UTC for storage
				const success = await updateItinerary(
					itinerary.id,
					startDateTime.toISOString(),
					endDateTime.toISOString()
				);

				if (success) {
					setOpen(false);
				}
			} else {
				// Create new itinerary
				const success = await createItinerary(
					planId,
					startDateTime.toISOString(),
					endDateTime.toISOString()
				);

				if (success) {
					setOpen(false);
					setStartDate('');
					setEndDate('');
					navigate(`/plan/${planId}/map`);
				}
			}
		} catch (error) {
			console.error('Error saving itinerary:', error);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>{trigger}</DialogTrigger>
			<DialogContent className="sm:max-w-[425px] bg-white p-4 sm:p-6 w-[95vw] rounded-lg">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle>{itinerary ? 'Edit Trip Schedule' : `Create Itinerary for ${planTitle}`}</DialogTitle>
						<DialogDescription>
							{itinerary
								? 'Update the dates and times for your trip.'
								: 'Set the dates and times for your trip to start generating a schedule.'}
						</DialogDescription>
					</DialogHeader>
					<div className="grid gap-4 py-4">
						<div className="flex flex-col sm:grid sm:grid-cols-4 sm:items-center gap-2 sm:gap-4">
							<Label htmlFor="start-date" className="text-left sm:text-right">
								Start
							</Label>
							<div className="col-span-3 flex gap-2">
								<input
									id="start-date"
									type="date"
									value={startDate}
									onChange={(e) => setStartDate(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
									required
								/>
								<input
									type="time"
									value={startTime}
									onChange={(e) => setStartTime(e.target.value)}
									className="flex h-10 w-28 sm:w-24 rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
									required
								/>
							</div>
						</div>
						<div className="flex flex-col sm:grid sm:grid-cols-4 sm:items-center gap-2 sm:gap-4">
							<Label htmlFor="end-date" className="text-left sm:text-right">
								End
							</Label>
							<div className="col-span-3 flex gap-2">
								<input
									id="end-date"
									type="date"
									value={endDate}
									min={startDate}
									onChange={(e) => setEndDate(e.target.value)}
									className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
									required
								/>
								<input
									type="time"
									value={endTime}
									onChange={(e) => setEndTime(e.target.value)}
									className="flex h-10 w-28 sm:w-24 rounded-md border border-input bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
									required
								/>
							</div>
						</div>
					</div>
					<DialogFooter>
						<Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
							{isSubmitting ? 'Saving...' : (itinerary ? 'Update Schedule' : 'Save & View Map')}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};

export default CreateItineraryDialog;