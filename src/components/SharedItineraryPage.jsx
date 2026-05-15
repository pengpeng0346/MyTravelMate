import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { Loader2, MapPin, Calendar, Clock, AlertCircle, ArrowLeft, UserCheck, Lock, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Helmet } from 'react-helmet';
import { format } from 'date-fns';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import ProfileDialog from '@/components/ProfileDialog';

const SharedItineraryPage = () => {
	const { shareToken } = useParams();
	const navigate = useNavigate();
	const { user, profile, loading: authLoading, signIn } = useAuth();
	
	// Data States
	const [data, setData] = useState(null);
	const [fetchLoading, setFetchLoading] = useState(false);
	const [error, setError] = useState(null);
	
	// UI States
	const [showApprovalDialog, setShowApprovalDialog] = useState(false);
	const [isApproved, setIsApproved] = useState(false);
	const [showProfileDialog, setShowProfileDialog] = useState(false);

	// Login Form State
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [isLoggingIn, setIsLoggingIn] = useState(false);

	// 1. Fetch Itinerary Data - ONLY when user is logged in and has nickname
	useEffect(() => {
		const fetchSharedItinerary = async () => {
			if (!user || !profile?.nickname) return;
			
			try {
				setFetchLoading(true);
				setError(null);

				const { data: result, error: rpcError } = await supabase.rpc('get_shared_itinerary_details', {
					token_input: shareToken
				});

				if (rpcError) throw rpcError;
				if (!result) throw new Error('Itinerary not found or link expired');

				setData(result);
				// Show approval dialog once data is loaded
				setShowApprovalDialog(true);
			} catch (err) {
				console.error('Error fetching shared itinerary:', err);
				setError(err.message || "Failed to load itinerary");
			} finally {
				setFetchLoading(false);
			}
		};

		if (shareToken && user && profile?.nickname) {
			fetchSharedItinerary();
		}
	}, [shareToken, user, profile]);

	const handleLogin = async (e) => {
		e.preventDefault();
		if (!email || !password) return;
		
		setIsLoggingIn(true);
		try {
			const { error } = await signIn(email, password);
			if (error) throw error;
			// Auth state will update automatically via context
		} catch (err) {
			console.error("Login failed", err);
		} finally {
			setIsLoggingIn(false);
		}
	};

	const handleApprove = () => {
		setIsApproved(true);
		setShowApprovalDialog(false);
	};

	const handleDecline = () => {
		navigate('/');
	};

	// --- RENDER STATES ---

	// 1. Global Loading (Auth Check)
	if (authLoading) {
		return (
			<div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
				<Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
				<p className="text-gray-500 font-medium">Verifying access...</p>
			</div>
		);
	}

	// 2. Not Logged In - Show Login Form
	if (!user) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
				<Helmet>
					<title>Login Required - MyTravelMate</title>
				</Helmet>
				<Card className="w-full max-w-md shadow-lg border-gray-200">
					<CardHeader className="space-y-1">
						<CardTitle className="text-2xl font-bold text-center text-blue-900 flex flex-col items-center gap-2">
							<Lock className="w-8 h-8 text-blue-600" />
							Login Required
						</CardTitle>
						<CardDescription className="text-center">
							Please log in to view this shared itinerary.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form onSubmit={handleLogin} className="space-y-4">
							<div className="space-y-2">
								<Label htmlFor="email">Email</Label>
								<Input 
									id="email" 
									type="email" 
									placeholder="hello@example.com" 
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="password">Password</Label>
								<Input 
									id="password" 
									type="password" 
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									required
								/>
							</div>
							<Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isLoggingIn}>
								{isLoggingIn ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
								Sign In to View
							</Button>
						</form>
						<div className="mt-4 text-center text-sm text-gray-500">
							Don't have an account? Use the Sign Up button in the header.
						</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	// 3. Logged In BUT No Nickname
	if (user && !profile?.nickname) {
		return (
			<div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
				<Helmet>
					<title>Setup Profile - MyTravelMate</title>
				</Helmet>
				<Card className="w-full max-w-md shadow-lg border-orange-200 bg-orange-50/50">
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-orange-700">
							<AlertCircle className="w-6 h-6" />
							Profile Setup Required
						</CardTitle>
						<CardDescription className="text-orange-800/80">
							You must set a nickname before you can view shared itineraries.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<p className="mb-6 text-sm text-gray-600">
							Sharing and viewing itineraries requires a public identity. Please take a moment to set up your traveler profile.
						</p>
						<Button 
							onClick={() => setShowProfileDialog(true)} 
							className="w-full bg-orange-600 hover:bg-orange-700 text-white"
						>
							<UserPlus className="w-4 h-4 mr-2" />
							Set Nickname Now
						</Button>
					</CardContent>
				</Card>
				
				<ProfileDialog 
					isOpen={showProfileDialog} 
					onClose={() => setShowProfileDialog(false)} 
				/>
			</div>
		);
	}

	// 4. Loading Data
	if (fetchLoading) {
		return (
			<div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
				<Loader2 className="w-10 h-10 text-blue-600 animate-spin mb-4" />
				<p className="text-gray-500 font-medium">Loading shared journey...</p>
			</div>
		);
	}

	// 5. Error State
	if (error || !data) {
		return (
			<div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
				<div className="bg-white p-8 rounded-2xl shadow-sm text-center max-w-md w-full border border-gray-100">
					<div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
						<AlertCircle className="w-6 h-6 text-red-500" />
					</div>
					<h1 className="text-xl font-bold text-gray-900 mb-2">Unavailable</h1>
					<p className="text-gray-500 mb-6">{error || "This shared link is invalid or has expired."}</p>
					<Button onClick={() => navigate('/')} className="w-full">
						Go Home
					</Button>
				</div>
			</div>
		);
	}

	// 6. Main Content (Approved State)
	const { plan, itinerary, activities, creator_nickname } = data;
	const days = itinerary ?
		Array.from({ length: (new Date(itinerary.end_date) - new Date(itinerary.start_date)) / (1000 * 60 * 60 * 24) + 1 }, (_, i) => i + 1)
		: [];

	return (
		<div className="min-h-screen bg-slate-50">
			<Helmet>
				<title>{plan?.title || 'Shared Itinerary'} - MyTravelMate</title>
			</Helmet>

			{/* Approval Dialog */}
			<Dialog open={showApprovalDialog} onOpenChange={(open) => !open && handleDecline()}>
				<DialogContent className="sm:max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<UserCheck className="w-5 h-5 text-blue-600" />
							Confirmation
						</DialogTitle>
						<DialogDescription className="py-4 text-base text-gray-800 font-medium">
							{creator_nickname}님의 여행을 승인하시겠습니까?
						</DialogDescription>
					</DialogHeader>
					<DialogFooter className="flex gap-2 sm:justify-end">
						<Button variant="outline" onClick={handleDecline}>No, take me back</Button>
						<Button onClick={handleApprove} className="bg-blue-600 hover:bg-blue-700">
							Yes, View Itinerary
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			{/* Main Content - Only shown if approved or dialog is closed (and verified) */}
			<div className={isApproved ? "opacity-100 transition-opacity duration-500" : "opacity-0 h-0 overflow-hidden"}>
				{/* Header */}
				<header className="bg-white border-b border-gray-200 sticky top-0 z-10">
					<div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
						<div className="flex items-center gap-4">
							<Button variant="ghost" size="icon" onClick={() => navigate('/')} className="shrink-0">
								<ArrowLeft className="w-5 h-5" />
							</Button>
							<div>
								<h1 className="text-lg md:text-xl font-bold text-gray-900 line-clamp-1">{plan?.title}</h1>
								<p className="text-sm text-gray-500 flex items-center gap-1">
									<MapPin className="w-3 h-3" /> {plan?.city}, {plan?.country} • by {creator_nickname}
								</p>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<span className="hidden sm:inline-flex px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-100">
								Read Only View
							</span>
						</div>
					</div>
				</header>

				{/* Content */}
				<main className="max-w-4xl mx-auto px-4 py-8">
					{/* Dates Banner */}
					{itinerary && (
						<div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white shadow-lg mb-8">
							<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
								<div>
									<h2 className="text-2xl font-bold mb-1">Trip Schedule</h2>
									<div className="flex items-center gap-2 text-blue-100">
										<Calendar className="w-4 h-4" />
										<span>
											{format(new Date(itinerary.start_date), 'MMMM d, yyyy')} — {format(new Date(itinerary.end_date), 'MMMM d, yyyy')}
										</span>
									</div>
								</div>
								<div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl text-sm font-medium">
									{days.length} Days
								</div>
							</div>
						</div>
					)}

					{/* Timeline */}
					<div className="space-y-8">
						{days.length > 0 ? (
							days.map((dayNum) => {
								const dayActivities = activities?.filter(a => a.day_number === dayNum) || [];
								const currentDate = new Date(new Date(itinerary.start_date).setDate(new Date(itinerary.start_date).getDate() + (dayNum - 1)));

								return (
									<div key={dayNum} className="relative pl-8 sm:pl-0">
										{/* Day Header */}
										<div className="flex flex-col sm:flex-row gap-4 mb-4">
											<div className="sm:w-32 sm:text-right shrink-0">
												<div className="sticky top-24">
													<span className="text-sm font-bold text-gray-400 uppercase tracking-wider block">Day {dayNum}</span>
													<span className="text-lg font-semibold text-gray-900 block">{format(currentDate, 'MMM d')}</span>
													<span className="text-sm text-gray-500 block">{format(currentDate, 'EEEE')}</span>
												</div>
											</div>

											{/* Activities List */}
											<div className="flex-1 space-y-4 border-l-2 border-blue-100 pl-4 sm:pl-8 pb-4">
												{dayActivities.length > 0 ? (
													dayActivities.map((activity, index) => (
														<Card key={activity.id} className="group overflow-hidden hover:shadow-md transition-all border-gray-100">
															<CardContent className="p-0 flex flex-col sm:flex-row">
																{/* Image */}
																<div className="sm:w-32 h-32 sm:h-auto bg-gray-100 shrink-0">
																	{activity.photo_url ? (
																		<img
																			src={activity.photo_url}
																			alt={activity.place_name}
																			className="w-full h-full object-cover"
																		/>
																	) : (
																		<div className="w-full h-full flex items-center justify-center text-gray-300">
																			<MapPin className="w-8 h-8" />
																		</div>
																	)}
																</div>

																{/* Details */}
																<div className="p-4 flex-1">
																	<div className="flex items-start justify-between gap-2">
																		<div>
																			<div className="flex items-center gap-2 mb-1">
																				<span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-full">
																					#{index + 1}
																				</span>
																				{activity.visit_time && (
																					<span className="flex items-center gap-1 text-xs text-gray-500 font-medium bg-gray-100 px-2 py-0.5 rounded-full">
																						<Clock className="w-3 h-3" />
																						{activity.visit_time}
																					</span>
																				)}
																			</div>
																			<h3 className="font-bold text-gray-900">{activity.place_name}</h3>
																			<p className="text-sm text-gray-500 line-clamp-2 mt-1">{activity.description || activity.location}</p>
																		</div>
																	</div>
																</div>
															</CardContent>
														</Card>
													))
												) : (
													<div className="p-6 bg-gray-50 rounded-xl border border-dashed border-gray-200 text-center text-gray-400 text-sm">
														No activities planned for this day.
													</div>
												)}
											</div>
										</div>
									</div>
								);
							})
						) : (
							<div className="text-center py-12 text-gray-500">
								No dates set for this itinerary yet.
							</div>
						)}
					</div>
				</main>
			</div>
		</div>
	);
};

export default SharedItineraryPage;