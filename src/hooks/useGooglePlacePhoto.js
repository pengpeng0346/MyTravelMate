import { useState, useEffect } from 'react';
import { loadGoogleMaps } from '@/lib/loadGoogleMaps';

// Changed cache key to invalidate previous cache with potentially incorrect photos
const PHOTO_CACHE_KEY = 'google_photo_cache_v2';

const getCachedPhoto = (key) => {
  if (!key) return null;
  try {
    const cache = JSON.parse(sessionStorage.getItem(PHOTO_CACHE_KEY) || '{}');
    return cache[key];
  } catch {
    return null;
  }
};

const setCachedPhoto = (key, url) => {
  if (!key || !url) return;
  try {
    const cache = JSON.parse(sessionStorage.getItem(PHOTO_CACHE_KEY) || '{}');
    cache[key] = url;
    sessionStorage.setItem(PHOTO_CACHE_KEY, JSON.stringify(cache));
  } catch (e) {
    console.error('Cache write error', e);
  }
};

export const useGooglePlacePhoto = (place) => {
  // Normalize input
  const initialUrl = place?.photoUrl || place?.photo_url || place?.photoURL;
  const placeId = place?.place_id || place?.id;
  const placeName = place?.place_name || place?.name;
  const location = place?.location || place?.formatted_address;

  const [photoUrl, setPhotoUrl] = useState(initialUrl);

  useEffect(() => {
    // If we have a valid Google photo URL, or a non-placeholder URL, use it.
    if (initialUrl && !initialUrl.includes('via.placeholder')) {
      setPhotoUrl(initialUrl);
      return;
    }

    // Check cache
    const cacheKey = placeId || placeName;
    const cached = getCachedPhoto(cacheKey);
    if (cached) {
      setPhotoUrl(cached);
      return;
    }

    if (!placeName && !placeId) return;

    let isMounted = true;

    const fetchPhoto = async () => {
      try {
        const google = await loadGoogleMaps();
        const service = new google.maps.places.PlacesService(document.createElement('div'));

        // Identify if ID is likely a Google Place ID (long alphanumeric) vs static ID (e.g. 'paris-1')
        const isStaticId = placeId && (
            placeId.includes('-') || 
            placeId.length < 15
        );
        
        // If we have a real Google Place ID, use getDetails which is cheaper/faster/more accurate
        if (placeId && !isStaticId) {
             service.getDetails({
                placeId: placeId,
                fields: ['photos'] 
            }, (result, status) => {
                if (!isMounted) return;
                if (status === 'OK' && result.photos && result.photos.length > 0) {
                    // Google Photos API returns photos. The first photo is generally the "cover" photo
                    // and is considered the highest relevance/quality by Google's internal ranking.
                    // We select the first one to ensure we get the best available representation.
                    const url = result.photos[0].getUrl({ maxWidth: 800 });
                    setPhotoUrl(url);
                    setCachedPhoto(placeId, url);
                }
            });
        } else {
            // Fallback: Text Search using name + location
            const query = `${placeName} ${location || ''}`;
            const request = {
                query: query,
                fields: ['photos', 'place_id']
            };
            
            service.findPlaceFromQuery(request, (results, status) => {
                if (!isMounted) return;
                if (status === 'OK' && results && results.length > 0 && results[0].photos) {
                    // Selecting the first photo from the first result which is the highest confidence match
                    const url = results[0].photos[0].getUrl({ maxWidth: 800 });
                    setPhotoUrl(url);
                    setCachedPhoto(cacheKey, url);
                }
            });
        }
      } catch (err) {
        console.error("Photo fetch error for", placeName, err);
      }
    };

    fetchPhoto();
    return () => { isMounted = false; };
  }, [initialUrl, placeId, placeName, location]);

  return photoUrl || 'https://via.placeholder.com/800x400?text=No+Image+Available';
};