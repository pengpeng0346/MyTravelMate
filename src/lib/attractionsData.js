export const attractionsDatabase = {
	'Paris': [
		{
			id: 'paris-1',
			name: 'Eiffel Tower',
			description: 'Iconic iron lattice tower on the Champ de Mars, offering breathtaking views of Paris from its observation decks.',
			location: 'Champ de Mars, 7th arrondissement',
			travelTime: '2-3 hours',
			rating: 4.7,
			tags: ['Sightseeing', 'Culture & History', 'Entertainment'],
			types: ['tourist_attraction', 'point_of_interest', 'establishment'],
			coordinates: { lat: 48.8584, lng: 2.2945 },
			imagePrompt: 'Eiffel Tower in Paris during golden hour with tourists'
		},
		{
			id: 'paris-2',
			name: 'Louvre Museum',
			description: 'The world\'s largest art museum, home to thousands of works including the Mona Lisa and Venus de Milo.',
			location: 'Rue de Rivoli, 1st arrondissement',
			travelTime: '3-4 hours',
			rating: 4.8,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['museum', 'point_of_interest', 'tourist_attraction'],
			coordinates: { lat: 48.8606, lng: 2.3376 },
			imagePrompt: 'Louvre Museum glass pyramid at night with illumination'
		},
		{
			id: 'paris-3',
			name: 'Notre-Dame Cathedral',
			description: 'Medieval Catholic cathedral with stunning Gothic architecture, famous for its gargoyles and rose windows.',
			location: 'Île de la Cité, 4th arrondissement',
			travelTime: '1-2 hours',
			rating: 4.6,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['church', 'place_of_worship', 'point_of_interest'],
			coordinates: { lat: 48.8530, lng: 2.3499 },
			imagePrompt: 'Notre-Dame Cathedral Paris exterior architecture'
		},
		{
			id: 'paris-4',
			name: 'Arc de Triomphe',
			description: 'Monumental arch honoring those who fought for France, with panoramic views from the top.',
			location: 'Place Charles de Gaulle, 8th arrondissement',
			travelTime: '1-2 hours',
			rating: 4.7,
			tags: ['Sightseeing', 'Culture & History'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 48.8738, lng: 2.2950 },
			imagePrompt: 'Arc de Triomphe monument in Paris with traffic circle'
		},
		{
			id: 'paris-5',
			name: 'Sacré-Cœur Basilica',
			description: 'Stunning white-domed basilica atop Montmartre hill, offering spectacular views of the city.',
			location: 'Montmartre, 18th arrondissement',
			travelTime: '2-3 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['church', 'place_of_worship', 'tourist_attraction'],
			coordinates: { lat: 48.8867, lng: 2.3431 },
			imagePrompt: 'Sacre Coeur Basilica white dome Montmartre Paris'
		},
		{
			id: 'paris-6',
			name: 'Champs-Élysées',
			description: 'Famous avenue lined with theaters, cafés, and luxury shops, stretching from Place de la Concorde to the Arc de Triomphe.',
			location: '8th arrondissement',
			travelTime: '2-3 hours',
			rating: 4.5,
			tags: ['Shopping', 'Entertainment', 'Sightseeing'],
			types: ['shopping_mall', 'point_of_interest', 'tourist_attraction'],
			coordinates: { lat: 48.8698, lng: 2.3078 },
			imagePrompt: 'Champs Elysees avenue Paris with shops and cafes'
		}
	],
	'London': [
		{
			id: 'london-1',
			name: 'Tower of London',
			description: 'Historic castle housing the Crown Jewels, with nearly 1000 years of royal history.',
			location: 'Tower Hill, EC3N',
			travelTime: '2-3 hours',
			rating: 4.6,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'castle', 'point_of_interest'],
			coordinates: { lat: 51.5081, lng: -0.0759 },
			imagePrompt: 'Tower of London historic castle with guards'
		},
		{
			id: 'london-2',
			name: 'British Museum',
			description: 'World-famous museum showcasing human history, art and culture from around the globe.',
			location: 'Great Russell Street, WC1B',
			travelTime: '3-4 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['museum', 'point_of_interest', 'tourist_attraction'],
			coordinates: { lat: 51.5194, lng: -0.1270 },
			imagePrompt: 'British Museum London exterior with columns'
		},
		{
			id: 'london-3',
			name: 'Big Ben & Parliament',
			description: 'Iconic clock tower and Houses of Parliament, symbols of London and British democracy.',
			location: 'Westminster, SW1A',
			travelTime: '1-2 hours',
			rating: 4.7,
			tags: ['Sightseeing', 'Culture & History'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 51.5007, lng: -0.1246 },
			imagePrompt: 'Big Ben clock tower and Westminster Palace London'
		},
		{
			id: 'london-4',
			name: 'Buckingham Palace',
			description: 'The official residence of the British monarch, famous for the Changing of the Guard ceremony.',
			location: 'Westminster, SW1A',
			travelTime: '2-3 hours',
			rating: 4.5,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 51.5014, lng: -0.1419 },
			imagePrompt: 'Buckingham Palace London with royal guards'
		},
		{
			id: 'london-5',
			name: 'London Eye',
			description: 'Giant observation wheel on the South Bank offering spectacular 360-degree views of London.',
			location: 'South Bank, SE1',
			travelTime: '1-2 hours',
			rating: 4.5,
			tags: ['Sightseeing', 'Entertainment'],
			types: ['tourist_attraction', 'point_of_interest', 'amusement_park'],
			coordinates: { lat: 51.5033, lng: -0.1196 },
			imagePrompt: 'London Eye ferris wheel on Thames River'
		}
	],
	'Tokyo': [
		{
			id: 'tokyo-1',
			name: 'Senso-ji Temple',
			description: 'Tokyo\'s oldest and most significant Buddhist temple, located in Asakusa with vibrant shopping streets.',
			location: 'Asakusa, Taito',
			travelTime: '2-3 hours',
			rating: 4.6,
			tags: ['Culture & History', 'Sightseeing', 'Shopping'],
			types: ['place_of_worship', 'tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 35.7148, lng: 139.7967 },
			imagePrompt: 'Sensoji Temple Asakusa Tokyo with red lanterns'
		},
		{
			id: 'tokyo-2',
			name: 'Tokyo Skytree',
			description: 'The tallest structure in Japan, offering observation decks with stunning panoramic views of Tokyo.',
			location: 'Sumida',
			travelTime: '2-3 hours',
			rating: 4.5,
			tags: ['Sightseeing', 'Entertainment'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 35.7101, lng: 139.8107 },
			imagePrompt: 'Tokyo Skytree tower illuminated at night'
		},
		{
			id: 'tokyo-3',
			name: 'Meiji Shrine',
			description: 'Serene Shinto shrine surrounded by forest in the heart of Tokyo, dedicated to Emperor Meiji.',
			location: 'Shibuya',
			travelTime: '1-2 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Relaxation', 'Nature & Wildlife'],
			types: ['place_of_worship', 'park', 'tourist_attraction'],
			coordinates: { lat: 35.6764, lng: 139.6993 },
			imagePrompt: 'Meiji Shrine Tokyo peaceful forest shrine'
		},
		{
			id: 'tokyo-4',
			name: 'Shibuya Crossing',
			description: 'The world\'s busiest pedestrian crossing, an iconic symbol of modern Tokyo\'s energy and culture.',
			location: 'Shibuya',
			travelTime: '1 hour',
			rating: 4.6,
			tags: ['Sightseeing', 'Entertainment', 'Shopping'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 35.6595, lng: 139.7004 },
			imagePrompt: 'Shibuya Crossing Tokyo crowded intersection at night'
		},
		{
			id: 'tokyo-5',
			name: 'Tsukiji Outer Market',
			description: 'Famous fish market area with fresh seafood and authentic Japanese street food.',
			location: 'Chuo',
			travelTime: '2-3 hours',
			rating: 4.5,
			tags: ['Food & Dining', 'Culture & History', 'Shopping'],
			types: ['restaurant', 'food', 'market'],
			coordinates: { lat: 35.6654, lng: 139.7707 },
			imagePrompt: 'Tsukiji fish market Tokyo with fresh seafood stalls'
		}
	],
	'New York': [
		{
			id: 'ny-1',
			name: 'Statue of Liberty',
			description: 'Iconic symbol of freedom and democracy, accessible by ferry with museum exhibits.',
			location: 'Liberty Island',
			travelTime: '3-4 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 40.6892, lng: -74.0445 },
			imagePrompt: 'Statue of Liberty New York Harbor monument'
		},
		{
			id: 'ny-2',
			name: 'Central Park',
			description: 'Massive urban park in Manhattan offering green spaces, lakes, and recreational activities.',
			location: 'Manhattan',
			travelTime: '2-4 hours',
			rating: 4.8,
			tags: ['Nature & Wildlife', 'Relaxation', 'Entertainment'],
			types: ['park', 'tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 40.7829, lng: -73.9654 },
			imagePrompt: 'Central Park New York with people relaxing on grass'
		},
		{
			id: 'ny-3',
			name: 'Times Square',
			description: 'Vibrant commercial intersection known for bright billboards, Broadway theaters, and bustling crowds.',
			location: 'Midtown Manhattan',
			travelTime: '1-2 hours',
			rating: 4.5,
			tags: ['Entertainment', 'Sightseeing', 'Shopping'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 40.7580, lng: -73.9855 },
			imagePrompt: 'Times Square New York bright neon lights at night'
		},
		{
			id: 'ny-4',
			name: 'Empire State Building',
			description: 'Art Deco skyscraper with observation decks offering breathtaking views of New York City.',
			location: 'Midtown Manhattan',
			travelTime: '2-3 hours',
			rating: 4.6,
			tags: ['Sightseeing', 'Culture & History'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 40.7484, lng: -73.9857 },
			imagePrompt: 'Empire State Building New York City skyline'
		},
		{
			id: 'ny-5',
			name: 'Metropolitan Museum of Art',
			description: 'One of the world\'s largest and finest art museums, spanning 5,000 years of culture.',
			location: 'Upper East Side, Manhattan',
			travelTime: '3-4 hours',
			rating: 4.8,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['museum', 'tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 40.7794, lng: -73.9632 },
			imagePrompt: 'Metropolitan Museum of Art New York exterior steps'
		}
	],
	'Rome': [
		{
			id: 'rome-1',
			name: 'Colosseum',
			description: 'Ancient amphitheater and iconic symbol of Imperial Rome, once hosting gladiatorial contests.',
			location: 'Piazza del Colosseo',
			travelTime: '2-3 hours',
			rating: 4.8,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 41.8902, lng: 12.4922 },
			imagePrompt: 'Roman Colosseum ancient amphitheater in Rome'
		},
		{
			id: 'rome-2',
			name: 'Vatican Museums',
			description: 'World-renowned museums housing the Sistine Chapel and incredible Renaissance art collections.',
			location: 'Vatican City',
			travelTime: '3-4 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['museum', 'tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 41.9065, lng: 12.4536 },
			imagePrompt: 'Vatican Museums Rome Sistine Chapel ceiling'
		},
		{
			id: 'rome-3',
			name: 'Trevi Fountain',
			description: 'Baroque fountain and one of Rome\'s most famous landmarks, where tradition says throwing a coin ensures return.',
			location: 'Trevi district',
			travelTime: '1 hour',
			rating: 4.6,
			tags: ['Sightseeing', 'Culture & History'],
			types: ['tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 41.9009, lng: 12.4833 },
			imagePrompt: 'Trevi Fountain Rome baroque architecture with water'
		},
		{
			id: 'rome-4',
			name: 'Roman Forum',
			description: 'Ancient plaza surrounded by ruins of important government buildings from the Roman Empire.',
			location: 'Via della Salara Vecchia',
			travelTime: '2-3 hours',
			rating: 4.6,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'point_of_interest', 'park'],
			coordinates: { lat: 41.8925, lng: 12.4853 },
			imagePrompt: 'Roman Forum ancient ruins archaeological site Rome'
		},
		{
			id: 'rome-5',
			name: 'Pantheon',
			description: 'Former Roman temple with the world\'s largest unreinforced concrete dome, now a church.',
			location: 'Piazza della Rotonda',
			travelTime: '1-2 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['church', 'place_of_worship', 'tourist_attraction'],
			coordinates: { lat: 41.8986, lng: 12.4768 },
			imagePrompt: 'Pantheon Rome ancient temple with dome interior'
		}
	],
	'Barcelona': [
		{
			id: 'barcelona-1',
			name: 'Sagrada Familia',
			description: 'Gaudí\'s unfinished masterpiece, an iconic basilica with unique architecture and stunning details.',
			location: 'Eixample',
			travelTime: '2-3 hours',
			rating: 4.8,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['church', 'place_of_worship', 'tourist_attraction'],
			coordinates: { lat: 41.4036, lng: 2.1744 },
			imagePrompt: 'Sagrada Familia Barcelona Gaudi architecture basilica'
		},
		{
			id: 'barcelona-2',
			name: 'Park Güell',
			description: 'Whimsical public park designed by Gaudí, featuring colorful mosaics and unique architecture.',
			location: 'Gràcia',
			travelTime: '2-3 hours',
			rating: 4.6,
			tags: ['Sightseeing', 'Nature & Wildlife', 'Culture & History'],
			types: ['park', 'tourist_attraction', 'point_of_interest'],
			coordinates: { lat: 41.4145, lng: 2.1527 },
			imagePrompt: 'Park Guell Barcelona colorful mosaic architecture Gaudi'
		},
		{
			id: 'barcelona-3',
			name: 'La Rambla',
			description: 'Famous tree-lined pedestrian street in central Barcelona with shops, restaurants, and street performers.',
			location: 'Ciutat Vella',
			travelTime: '1-2 hours',
			rating: 4.4,
			tags: ['Shopping', 'Entertainment', 'Food & Dining'],
			types: ['point_of_interest', 'tourist_attraction'],
			coordinates: { lat: 41.3818, lng: 2.1744 },
			imagePrompt: 'La Rambla Barcelona pedestrian street with people'
		},
		{
			id: 'barcelona-4',
			name: 'Casa Batlló',
			description: 'Modernist building redesigned by Gaudí, known for its organic shapes and colorful facade.',
			location: 'Passeig de Gràcia',
			travelTime: '1-2 hours',
			rating: 4.7,
			tags: ['Culture & History', 'Sightseeing'],
			types: ['tourist_attraction', 'point_of_interest', 'museum'],
			coordinates: { lat: 41.3916, lng: 2.1649 },
			imagePrompt: 'Casa Batllo Barcelona Gaudi building colorful facade'
		}
	]
};

export const getAttractionsByCity = (city, purpose) => {
	const cityKey = Object.keys(attractionsDatabase).find(
		key => key.toLowerCase() === city.toLowerCase()
	);

	if (!cityKey) {
		return [];
	}

	let attractions = attractionsDatabase[cityKey];

	if (purpose && purpose !== 'All') {
		attractions = attractions.filter(attr =>
			attr.tags.includes(purpose)
		);
	}

	// Inject the purpose used for filtering into the returned objects
	// This allows downstream components to access the user's "Travel Purpose" context
	return attractions.slice(0, 6).map(attr => ({
		...attr,
		travel_purpose: (!purpose || purpose === 'All') ? null : purpose
	}));
};