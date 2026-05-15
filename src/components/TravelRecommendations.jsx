import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useWishlist } from '@/contexts/WishlistContext';
import { supabase } from '@/lib/customSupabaseClient';
import { useToast } from '@/components/ui/use-toast';
import Header from '@/components/Header';
import SearchForm from '@/components/SearchForm';
import AttractionsList from '@/components/AttractionsList';
import AuthModal from '@/components/AuthModal';
import { searchPlacesText, PlacesApiError } from '@/lib/placesTextSearch';
import { Slider } from "@/components/ui/slider";
import { useLanguage } from '@/contexts/LanguageContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Filter, DollarSign, ArrowUpDown, X, ChevronDown, ChevronUp, Info } from "lucide-react";

const TravelRecommendations = () => {
  const {
    user
  } = useAuth();
  const {
    getDurationMinutes,
    getPlaceSaveCounts
  } = useWishlist();
  const {
    toast
  } = useToast();
  const {
    t
  } = useLanguage();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [searchParams, setSearchParams] = useState(null);
  const [searchQuery, setSearchQuery] = useState(null);
  const [attractions, setAttractions] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [savedPreferences, setSavedPreferences] = useState(null);

  // New state for filters
  const [sortBy, setSortBy] = useState("recommended");
  const [priceRange, setPriceRange] = useState([0, 4]);
  const [isPriceFilterActive, setIsPriceFilterActive] = useState(false);

  // Scroll target for results
  const resultsRef = useRef(null);

  // Token bound to the request that's currently fetching; lets us discard
  // late responses when the user starts a new search before the old one returns.
  const activeRequestRef = useRef(0);

  // About Section State
  const [isAboutOpen, setIsAboutOpen] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('mytravelmate_about_open');
      return saved !== null ? JSON.parse(saved) : true;
    }
    return true;
  });

  const toggleAbout = () => {
    const newState = !isAboutOpen;
    setIsAboutOpen(newState);
    localStorage.setItem('mytravelmate_about_open', JSON.stringify(newState));
  };

  useEffect(() => {
    if (user) {
      loadUserPreferences();
    } else {
      setSavedPreferences(null);
    }
  }, [user]);

  const loadUserPreferences = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from('user_preferences').select('*').eq('user_id', user.id).order('updated_at', {
        ascending: false
      }).limit(1).single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setSavedPreferences(data);
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const saveUserPreferences = async params => {
    if (!user) return;

    try {
      const {
        data: existing
      } = await supabase.from('user_preferences').select('id').eq('user_id', user.id).single();

      if (existing) {
        await supabase.from('user_preferences').update({
          country: params.country,
          city: params.city,
          travel_purpose: params.travelPurpose,
          updated_at: new Date().toISOString()
        }).eq('user_id', user.id);
      } else {
        await supabase.from('user_preferences').insert({
          user_id: user.id,
          country: params.country,
          city: params.city,
          travel_purpose: params.travelPurpose
        });
      }

      await supabase.from('user_searches').insert({
        user_id: user.id,
        country: params.country,
        city: params.city,
        travel_purpose: params.travelPurpose
      });

      toast({
        title: t('toast.preferencesSaved'),
        description: t('toast.preferencesSavedDesc')
      });
    } catch (error) {
      console.error('Error saving preferences:', error);
    }
  };

  const buildQueryFromParams = params => {
    if (params.type === 'direct') return params.query;

    const purposeToKeyword = {
      'Food & Dining': 'popular restaurants and local food',
      'Sightseeing': 'tourist attractions and landmarks',
      'Shopping': 'shopping malls and markets',
      'Adventure': 'adventure sports and activities',
      'Culture & History': 'museums, historical sites, and monuments',
      'Relaxation': 'spas, parks, and relaxation spots',
      'Nature & Wildlife': 'nature reserves and wildlife',
      'Entertainment': 'entertainment and nightlife'
    };
    const keyword = purposeToKeyword[params.travelPurpose] || params.travelPurpose;
    const locationTerm = (params.city === params.country)
      ? params.country
      : `${params.city}, ${params.country}`;
    return `${keyword} in ${locationTerm}`;
  };

  const mapPlaceToAttraction = (place, params, saveCount) => {
    let category = 'General';
    if (place.types && place.types.length > 0) {
      category = place.types[0].replace(/_/g, ' ');
    } else if (params.travelPurpose) {
      category = params.travelPurpose;
    }
    const durationMinutes = getDurationMinutes(category);
    const travelTimeDisplay = `${parseFloat((durationMinutes / 60).toFixed(1))} hrs`;

    return {
      id: place.placeId,
      name: place.name,
      rating: place.rating || 0,
      priceLevel: place.priceLevel,
      description: place.formattedAddress,
      location: place.formattedAddress,
      coordinates: place.coordinates || { lat: 0, lng: 0 },
      photoUrl: place.photoUrl,
      tags: params.type === 'direct' ? ['Search Result'] : [params.travelPurpose],
      types: place.types || [],
      travelTime: travelTimeDisplay,
      saveCount: saveCount || 0
    };
  };

  const reportPlacesError = (err, { isFirstPage }) => {
    console.error('[Places] searchText failed:', err);
    if (err instanceof PlacesApiError && err.status === 403) {
      toast({
        variant: 'destructive',
        title: t('common.error'),
        description: 'Places API (New) is not enabled for this API key. Enable it in Google Cloud Console.'
      });
      return;
    }
    const statusLabel = err instanceof PlacesApiError && err.status
      ? ` (${err.status})`
      : '';
    toast({
      variant: 'destructive',
      title: t('common.error'),
      description: `${t('toast.loadFailed')}${statusLabel}`
    });
    // On first-page failure also surface the generic map-error toast preserved
    // from the legacy flow so the empty results panel doesn't look silent.
    if (isFirstPage) {
      console.error('[Places] first-page failure');
    }
  };

  const fetchPage = async ({ params, query, pageToken, isFirstPage, requestId }) => {
    const { places, nextPageToken: newToken } = await searchPlacesText({ query, pageToken });

    // Drop the result if another search started while this one was in flight.
    if (requestId !== activeRequestRef.current) return;

    const ids = places.map(p => p.placeId);
    const saveCounts = ids.length > 0 ? await getPlaceSaveCounts(ids) : {};
    if (requestId !== activeRequestRef.current) return;

    const mapped = places.map(p => mapPlaceToAttraction(p, params, saveCounts[p.placeId]));

    setAttractions(prev => (isFirstPage ? mapped : [...prev, ...mapped]));
    setNextPageToken(newToken);

    if (isFirstPage) {
      if (places.length === 0) {
        const locationText = params.type === 'direct'
          ? `"${params.query}"`
          : `${params.city}, ${params.country}`;
        toast({
          title: t('toast.noResults'),
          description: `${t('toast.noResultsDesc')} ${locationText}. ${t('toast.tryAnother')}`
        });
      } else {
        if (user && params.type === 'recommendation') {
          saveUserPreferences(params);
        } else if (!user && params.type === 'recommendation') {
          toast({
            title: t('toast.guestView'),
            description: t('toast.guestViewDesc')
          });
        }
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    } else if (!newToken && places.length === 0) {
      // Only warn when the user actually got nothing back. If the last page
      // returned results, the disappearing button is a fine end-of-list signal.
      toast({
        title: t('toast.noResults'),
        description: t('toast.tryAnother')
      });
    }
  };

  const handleSearch = async params => {
    const requestId = activeRequestRef.current + 1;
    activeRequestRef.current = requestId;

    const query = buildQueryFromParams(params);

    setIsSearching(true);
    setIsLoadingMore(false);
    setSearchParams(params);
    setSearchQuery(query);
    setAttractions([]);
    setNextPageToken(null);
    setSortBy("recommended");
    setPriceRange([0, 4]);
    setIsPriceFilterActive(false);

    try {
      await fetchPage({ params, query, pageToken: null, isFirstPage: true, requestId });
    } catch (err) {
      if (requestId === activeRequestRef.current) {
        reportPlacesError(err, { isFirstPage: true });
      }
    } finally {
      if (requestId === activeRequestRef.current) {
        setIsSearching(false);
      }
    }
  };

  const handleLoadMore = async () => {
    if (!nextPageToken || !searchQuery || !searchParams || isLoadingMore) return;

    const requestId = activeRequestRef.current;
    setIsLoadingMore(true);

    try {
      await fetchPage({
        params: searchParams,
        query: searchQuery,
        pageToken: nextPageToken,
        isFirstPage: false,
        requestId,
      });
    } catch (err) {
      if (requestId === activeRequestRef.current) {
        reportPlacesError(err, { isFirstPage: false });
      }
    } finally {
      if (requestId === activeRequestRef.current) {
        setIsLoadingMore(false);
      }
    }
  };

  const handlePriceRangeChange = value => {
    setPriceRange(value);
    setIsPriceFilterActive(true);
  };

  // Helper to get display name for sort value
  const getSortDisplayName = value => {
    switch (value) {
      case "recommended":
        return t('results.sort.recommended');
      case "rating-desc":
        return t('results.sort.ratingDesc');
      case "rating-asc":
        return t('results.sort.ratingAsc');
      case "save-count-desc":
        return t('results.sort.mostSaved');
      default:
        return t('results.sortBy');
    }
  };

  const filteredAndSortedAttractions = useMemo(() => {
    let result = [...attractions];

    if (isPriceFilterActive) {
      result = result.filter(attr => {
        if (typeof attr.priceLevel === 'undefined' || attr.priceLevel === null) return false;
        return attr.priceLevel >= priceRange[0] && attr.priceLevel <= priceRange[1];
      });
    }

    if (sortBy === 'rating-desc') {
      result.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'rating-asc') {
      result.sort((a, b) => a.rating - b.rating);
    } else if (sortBy === 'save-count-desc') {
      result.sort((a, b) => (b.saveCount || 0) - (a.saveCount || 0));
    }

    return result;
  }, [attractions, sortBy, priceRange, isPriceFilterActive]);

  const priceLabels = ['Free', '$', '$$', '$$$', '$$$$'];

  // Helper to render the appropriate header text
  const renderResultsHeader = () => {
    if (!searchParams) return null;

    if (searchParams.type === 'direct') {
      return (
        <div>
          <h2 className="text-3xl font-extrabold text-gray-900">
            Results for <span className="text-blue-600">"{searchParams.query}"</span>
          </h2>
          <p className="text-gray-500 mt-2 text-lg">
            Explore top destinations
          </p>
        </div>
      );
    }

    return (
      <div>
        <h2 className="text-3xl font-extrabold text-gray-900">
          Top Attractions in <span className="text-blue-600">{searchParams.city}</span>
        </h2>
        <p className="text-gray-500 mt-2 text-lg">
          Discovering <span className="font-medium text-gray-800">{t(`purpose.${searchParams.travelPurpose}`) || searchParams.travelPurpose}</span> spots
        </p>
      </div>
    );
  };

  const shouldShowPriceFilter = () => {
    if (!searchParams) return false;
    if (searchParams.type === 'direct') return true; // Always show for direct search as it might be food
    return searchParams.travelPurpose === 'Food & Dining';
  };

  return (
    <div className="min-h-screen">
      <Header onAuthClick={() => setShowAuthModal(true)} />

      <main className="container mx-auto px-4 py-8 max-w-7xl">
        <motion.div
          initial={{
            opacity: 0,
            y: 20
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            duration: 0.6
          }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            {t('hero.title')}
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            {t('hero.subtitle')}
            {!user && ` ${t('hero.guest')}`}
          </p>
        </motion.div>

        <SearchForm
          onSearch={handleSearch}
          isSearching={isSearching}
          savedPreferences={savedPreferences}
        />

        {/* About My Travel Mate Section */}
        <motion.div
          initial={{
            opacity: 0,
            y: 10
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          transition={{
            delay: 0.2
          }}
          className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden mb-12"
        >
          <button
            onClick={toggleAbout}
            className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors duration-200 focus:outline-none"
          >
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <Info className="w-5 h-5 text-blue-600" />
              </div>
              <h2 className="text-xl font-bold text-gray-800">{t('home.aboutSection.title')}</h2>
            </div>
            {isAboutOpen ? (
              <ChevronUp className="w-5 h-5 text-gray-400" />
            ) : (
              <ChevronDown className="w-5 h-5 text-gray-400" />
            )}
          </button>
          <AnimatePresence initial={false}>
            {isAboutOpen && (
              <motion.div
                initial="collapsed"
                animate="open"
                exit="collapsed"
                variants={{
                  open: {
                    opacity: 1,
                    height: "auto"
                  },
                  collapsed: {
                    opacity: 0,
                    height: 0
                  }
                }}
                transition={{
                  duration: 0.3,
                  ease: "easeInOut"
                }}
              >
                <div className="px-6 pb-6 pt-1 text-gray-600 leading-relaxed border-t border-gray-50">
  <p className="mb-3">{t('home.aboutSection.p1')}</p>

  <p className="mb-3">
    {t('home.aboutSection.p2')}
  </p>

  <p className="mb-3">
    {t('home.aboutSection.p3')}
  </p>

  <p className="mb-3 font-medium text-gray-700">
    {t('home.aboutSection.featuresTitle')}
  </p>

  <ul className="list-disc list-inside space-y-1 mb-3">
    <li>{t('home.aboutSection.feature1')}</li>
    <li>{t('home.aboutSection.feature2')}</li>
    <li>{t('home.aboutSection.feature3')}</li>
    <li>{t('home.aboutSection.feature4')}</li>
    <li>{t('home.aboutSection.feature5')}</li>
    <li>{t('home.aboutSection.feature6')}</li>
  </ul>

  <p className="mb-3">
    {t('home.aboutSection.p4')}
  </p>

  <p className="mb-3 font-medium text-gray-700">
    {t('home.aboutSection.cta')}
  </p>

  <p className="text-sm text-gray-500 mt-4">
    {t('home.aboutSection.note')}
  </p>
</div>


              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {attractions.length > 0 && (
          <div ref={resultsRef} className="space-y-6 mt-12 scroll-mt-20">
            {/* Results Header */}
            <motion.div
              initial={{
                opacity: 0,
                y: 10
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2"
            >
              {renderResultsHeader()}
              <div className="bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-800 px-5 py-2 rounded-full font-bold text-sm shadow-sm border border-blue-200 self-start md:self-end">
                {filteredAndSortedAttractions.length} {filteredAndSortedAttractions.length === 1 ? t('results.result') : t('results.found')}
              </div>
            </motion.div>

            {/* Filters Bar */}
            <motion.div
              initial={{
                opacity: 0,
                y: 10
              }}
              animate={{
                opacity: 1,
                y: 0
              }}
              transition={{
                delay: 0.1
              }}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-5 z-30 ring-1 ring-gray-100"
            >
              <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 lg:items-center">

                {/* Sort Section */}
                <div className="w-full lg:w-72 space-y-2.5">
                  <Label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                    <ArrowUpDown className="w-3.5 h-3.5" /> {t('results.sortBy')}
                  </Label>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full bg-white border-gray-300 focus:ring-blue-500 h-11">
                      <SelectValue>{getSortDisplayName(sortBy)}</SelectValue>
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="recommended">{t('results.sort.recommended')}</SelectItem>
                      <SelectItem value="rating-desc">{t('results.sort.ratingDesc')}</SelectItem>
                      <SelectItem value="rating-asc">{t('results.sort.ratingAsc')}</SelectItem>
                      <SelectItem value="save-count-desc">{t('results.sort.mostSaved')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Price Section - Conditionally rendered */}
                {shouldShowPriceFilter() && (
                  <>
                    {/* Divider */}
                    <div className="hidden lg:block h-12 w-px bg-gray-200/80"></div>

                    {/* Price Section */}
                    <div className="flex-1 space-y-3">
                      <div className="flex justify-between items-center">
                        <Label className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                          <DollarSign className="w-3.5 h-3.5" /> {t('results.priceRange')}
                        </Label>
                        {isPriceFilterActive && (
                          <button
                            onClick={() => {
                              setIsPriceFilterActive(false);
                              setPriceRange([0, 4]);
                            }}
                            className="text-xs flex items-center gap-1 text-red-500 hover:text-red-700 font-bold hover:bg-red-50 px-2 py-1 rounded transition-colors"
                          >
                            <X className="w-3 h-3" /> {t('results.clearFilter')}
                          </button>
                        )}
                      </div>
                      <div className="px-1">
                        <Slider
                          defaultValue={[0, 4]}
                          value={priceRange}
                          min={0}
                          max={4}
                          step={1}
                          onValueChange={handlePriceRangeChange}
                          className="py-2"
                        />
                        <div className="flex justify-between mt-2 select-none">
                          {priceLabels.map((label, i) => (
                            <span
                              key={i}
                              className={`text-xs transition-colors duration-200 ${i >= priceRange[0] && i <= priceRange[1]
                                  ? 'text-gray-700 font-bold'
                                  : 'text-gray-400 font-medium'
                                }`}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>

            {/* Results Grid */}
            <AnimatePresence mode="wait">
              {filteredAndSortedAttractions.length > 0 ? (
                <AttractionsList
                  attractions={filteredAndSortedAttractions}
                  onLoadMore={handleLoadMore}
                  hasMore={!!nextPageToken}
                  isLoadingMore={isLoadingMore}
                />
              ) : (
                <motion.div
                  initial={{
                    opacity: 0
                  }}
                  animate={{
                    opacity: 1
                  }}
                  exit={{
                    opacity: 0
                  }}
                  className="text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-300"
                >
                  <Filter className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900">{t('results.noResults')}</h3>
                  <p className="text-gray-500 max-w-sm mx-auto mt-2">
                    {t('results.noResultsDesc')}
                  </p>
                  <button
                    onClick={() => {
                      setSortBy("recommended");
                      setPriceRange([0, 4]);
                      setIsPriceFilterActive(false);
                    }}
                    className="mt-6 text-blue-600 font-semibold hover:text-blue-700 hover:underline"
                  >
                    {t('results.clearAll')}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </main>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
      />
    </div>
  );
};

export default TravelRecommendations;