import { useState, useCallback } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/SupabaseAuthContext';

export const useItinerarySharing = (planId) => {
	const [loading, setLoading] = useState(false);
	const [sharedItinerary, setSharedItinerary] = useState(null);
	const [requests, setRequests] = useState([]);
	const { toast } = useToast();
	const { user, profile } = useAuth();

	const fetchSharedItinerary = useCallback(async () => {
		if (!planId || !user) return;
		try {
			setLoading(true);
			const { data, error } = await supabase
				.from('shared_itineraries')
				.select('*')
				.eq('plan_id', planId)
				.eq('created_by', user.id)
				.maybeSingle();

			if (error) throw error;
			setSharedItinerary(data);

			if (data) {
				// Fetch pending requests
				const { data: reqs, error: reqError } = await supabase
					.from('itinerary_shares')
					.select('*')
					.eq('shared_itinerary_id', data.id)
					.eq('status', 'pending')
					.order('created_at', { ascending: false });

				if (reqError) throw reqError;
				setRequests(reqs || []);
			}
		} catch (error) {
			console.error('Error fetching shared itinerary:', error);
		} finally {
			setLoading(false);
		}
	}, [planId, user]);

	const generateShareLink = async () => {
		if (!user) return;
		try {
			setLoading(true);

			// Create a token that includes the nickname if available
			const uuid = crypto.randomUUID();
			let token = uuid;

			if (profile?.nickname) {
				// Sanitize nickname for URL (alphanumeric and hyphens only)
				const sanitizedNickname = profile.nickname.trim().replace(/[^a-zA-Z0-9]/g, '-');
				if (sanitizedNickname) {
					token = `${sanitizedNickname}-${uuid}`;
				}
			}

			const { data, error } = await supabase
				.from('shared_itineraries')
				.insert({
					plan_id: planId,
					created_by: user.id,
					share_token: token,
					is_active: true
				})
				.select()
				.single();

			if (error) throw error;

			setSharedItinerary(data);
			toast({
				title: "Share Link Generated",
				description: "You can now share this itinerary with others."
			});
			return data;
		} catch (error) {
			console.error('Error creating share link:', error);
			toast({
				title: "Error",
				description: "Failed to generate share link.",
				variant: "destructive"
			});
		} finally {
			setLoading(false);
		}
	};

	const updateRequestStatus = async (requestId, newStatus) => {
		try {
			setLoading(true);
			const { error } = await supabase
				.from('itinerary_shares')
				.update({ status: newStatus, updated_at: new Date().toISOString() })
				.eq('id', requestId);

			if (error) throw error;

			setRequests(prev => prev.filter(req => req.id !== requestId));

			toast({
				title: newStatus === 'approved' ? "Request Approved" : "Request Denied",
				description: `User access has been ${newStatus}.`
			});
		} catch (error) {
			console.error('Error updating request:', error);
			toast({
				title: "Error",
				description: "Failed to update request status.",
				variant: "destructive"
			});
		} finally {
			setLoading(false);
		}
	};

	return {
		loading,
		sharedItinerary,
		requests,
		fetchSharedItinerary,
		generateShareLink,
		updateRequestStatus
	};
};