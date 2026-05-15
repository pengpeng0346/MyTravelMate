import React, { useState, useEffect } from 'react';
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogFooter,
	DialogDescription,
	DialogTrigger
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWishlist } from "@/contexts/WishlistContext";
import { Calendar as CalendarIcon, Edit2, Loader2, Type } from "lucide-react";
import { useToast } from '@/components/ui/use-toast';

const EditItineraryDialog = ({ plan, itinerary, trigger }) => {
	const [open, setOpen] = useState(false);
	const [startDate, setStartDate] = useState('');
	const [endDate, setEndDate] = useState('');
    const [title, setTitle] = useState('');
	const [isSaving, setIsSaving] = useState(false);

	const { updateItinerary, createItinerary, updatePlanTitle } = useWishlist();
	const { toast } = useToast();

	// Reset or populate form when dialog opens
	useEffect(() => {
		if (open) {
            if (plan) {
                setTitle(plan.title || '');
            }
			if (itinerary) {
				try {
					const start = itinerary.start_date ? new Date(itinerary.start_date).toISOString().split('T')[0] : '';
					const end = itinerary.end_date ? new Date(itinerary.end_date).toISOString().split('T')[0] : '';
					setStartDate(start);
					setEndDate(end);
				} catch (e) {
					console.error("Date parsing error", e);
				}
			} else {
				setStartDate('');
				setEndDate('');
			}
		}
	}, [open, itinerary, plan]);

	const handleSave = async () => {
		if (!startDate || !endDate) {
			toast({
				title: "Dates required",
				description: "Please select both start and end dates.",
				variant: "destructive"
			});
			return;
		}

		if (new Date(startDate) > new Date(endDate)) {
			toast({
				title: "Invalid dates",
				description: "Start date cannot be after end date.",
				variant: "destructive"
			});
			return;
		}
        
        if (!title.trim()) {
            toast({
				title: "Title required",
				description: "Please enter a plan title.",
				variant: "destructive"
			});
			return;
        }

		setIsSaving(true);
		
		try {
            // Update Title
            const titleSuccess = await updatePlanTitle(plan.id, title);
            if (!titleSuccess) throw new Error("Failed to update title");

            // Update Dates
            let dateSuccess = false;
			if (itinerary) {
				dateSuccess = await updateItinerary(itinerary.id, startDate, endDate);
			} else {
				dateSuccess = await createItinerary(plan.id, startDate, endDate);
			}

			if (dateSuccess && titleSuccess) {
				setOpen(false);
				toast({
					title: "Itinerary Updated",
					description: "Plan title and dates have been successfully saved."
				});
			}
		} catch (error) {
			console.error(error);
			toast({
				title: "Error",
				description: "Failed to save changes.",
				variant: "destructive"
			});
		} finally {
			setIsSaving(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				{trigger || (
					<Button
						variant="ghost"
						size="icon"
						className="h-8 w-8 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-all"
						title="Edit itinerary"
					>
						<Edit2 className="w-4 h-4" />
					</Button>
				)}
			</DialogTrigger>
			<DialogContent className="bg-white sm:max-w-[425px] w-[95vw] rounded-lg p-4 sm:p-6">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-xl">
						<CalendarIcon className="w-5 h-5 text-blue-600" />
						Edit Itinerary
					</DialogTitle>
					<DialogDescription>
						Modify the title and schedule for your trip.
					</DialogDescription>
				</DialogHeader>

				<div className="grid gap-5 py-4">
                    <div className="grid gap-2">
						<Label htmlFor="plan-title" className="font-semibold text-gray-700">Plan Title</Label>
                        <div className="relative">
                            <Type className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                                id="plan-title"
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                className="pl-10 h-11 text-base sm:text-sm"
                                placeholder="Trip to Paris"
                            />
                        </div>
					</div>

					<div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="start-date" className="font-semibold text-gray-700">Start Date</Label>
                            <Input
                                id="start-date"
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="h-11 text-base sm:text-sm"
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="end-date" className="font-semibold text-gray-700">End Date</Label>
                            <Input
                                id="end-date"
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="h-11 text-base sm:text-sm"
                            />
                        </div>
                    </div>
				</div>

				<DialogFooter className="gap-2 sm:gap-0 flex-col sm:flex-row">
					<Button variant="outline" onClick={() => setOpen(false)} disabled={isSaving} className="w-full sm:w-auto">
						Cancel
					</Button>
					<Button
						onClick={handleSave}
						className="bg-blue-600 hover:bg-blue-700 text-white min-w-[100px] w-full sm:w-auto"
						disabled={isSaving}
					>
						{isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
};

export default EditItineraryDialog;