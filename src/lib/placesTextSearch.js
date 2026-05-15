// Wrapper around Google's "Places API (New)" Text Search REST endpoint.
// Stateless pagination via pageToken — replaces the flaky legacy
// PlacesService.textSearch + PlacePagination.nextPage() flow.

const PLACES_API_BASE = 'https://places.googleapis.com/v1';

const FIELD_MASK = [
	'places.id',
	'places.displayName',
	'places.formattedAddress',
	'places.location',
	'places.rating',
	'places.photos',
	'places.priceLevel',
	'places.types',
	'nextPageToken',
].join(',');

const PRICE_LEVEL_MAP = {
	PRICE_LEVEL_FREE: 0,
	PRICE_LEVEL_INEXPENSIVE: 1,
	PRICE_LEVEL_MODERATE: 2,
	PRICE_LEVEL_EXPENSIVE: 3,
	PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

export class PlacesApiError extends Error {
	constructor(message, { status, body } = {}) {
		super(message);
		this.name = 'PlacesApiError';
		this.status = status;
		this.body = body;
	}
}

export async function searchPlacesText({ query, pageToken } = {}) {
	const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
	if (!apiKey) {
		throw new PlacesApiError('Google Maps API Key is missing');
	}
	if (!query) {
		throw new PlacesApiError('query is required');
	}

	const body = { textQuery: query, pageSize: 20 };
	if (pageToken) body.pageToken = pageToken;

	const res = await fetch(`${PLACES_API_BASE}/places:searchText`, {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json',
			'X-Goog-Api-Key': apiKey,
			'X-Goog-FieldMask': FIELD_MASK,
		},
		body: JSON.stringify(body),
	});

	if (!res.ok) {
		const text = await res.text().catch(() => '');
		throw new PlacesApiError(`Places API error: ${res.status}`, {
			status: res.status,
			body: text,
		});
	}

	const data = await res.json();
	return {
		places: (data.places || []).map(normalizePlace),
		nextPageToken: data.nextPageToken || null,
	};
}

function normalizePlace(p) {
	const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
	const photoName = p.photos?.[0]?.name;
	const photoUrl = photoName
		? `${PLACES_API_BASE}/${photoName}/media?maxWidthPx=800&key=${apiKey}`
		: null;

	return {
		placeId: p.id,
		name: p.displayName?.text || '',
		formattedAddress: p.formattedAddress || '',
		coordinates: p.location
			? { lat: p.location.latitude, lng: p.location.longitude }
			: null,
		rating: typeof p.rating === 'number' ? p.rating : 0,
		priceLevel: p.priceLevel != null ? PRICE_LEVEL_MAP[p.priceLevel] ?? null : null,
		photoUrl,
		types: p.types || [],
	};
}
