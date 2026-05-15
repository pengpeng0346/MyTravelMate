import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/customSupabaseClient';
import BlogPostCard from '@/components/BlogPostCard';
import { Loader2, AlertCircle, BookOpen, PlusCircle, ArrowLeft, Edit, MapPin, X } from 'lucide-react'; 
import { Button } from '@/components/ui/button';
import { Helmet } from 'react-helmet';
import { useBlogLanguage } from '@/contexts/BlogLanguageContext';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';
import SearchableSelect from '@/components/ui/searchable-select';
import { Label } from '@/components/ui/label';
import { blogCountries, getBlogCities } from '@/lib/blogCountriesData';

const ADMIN_ID = '2907a225-3a09-48d2-9d89-606011a8bc65';

const BlogListPage = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Initialize with empty strings for better compatibility with SearchableSelect
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  const { t } = useBlogLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const fetchPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from('blog_posts')
        .select('*')
        .order('created_at', { ascending: false });
        
      if (!user || user.id !== ADMIN_ID) {
          query = query.eq('published', true);
      }

      const { data: postsData, error: postsError } = await query;

      if (postsError) throw postsError;

      // Try to fetch author nicknames
      let enrichedPosts = postsData;
      if (postsData.length > 0) {
          const userIds = [...new Set(postsData.map(p => p.author_id))];
          const { data: usersData } = await supabase
            .from('user_preferences')
            .select('user_id, nickname')
            .in('user_id', userIds);

          if (usersData) {
             const userMap = {};
             usersData.forEach(u => userMap[u.user_id] = u.nickname);
             enrichedPosts = postsData.map(p => ({
                ...p,
                author_nickname: userMap[p.user_id] || 'Traveler'
             }));
          }
      }

      setPosts(enrichedPosts);
    } catch (err) {
      console.error('Error fetching blog posts:', err);
      setError(t('blog.errorTitle'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [user]);

  // Dropdown options from static data
  const countryOptions = useMemo(() => blogCountries.map(c => c.name).sort(), []);
  
  const cityOptions = useMemo(() => {
    if (!selectedCountry) return [];
    return getBlogCities(selectedCountry).sort();
  }, [selectedCountry]);

  // Filter logic
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      if (selectedCountry && post.visited_country !== selectedCountry) return false;
      if (selectedCity && post.visited_city !== selectedCity) return false;
      return true;
    });
  }, [posts, selectedCountry, selectedCity]);

  const handleCreatePost = () => {
    navigate('/blog/admin');
  };

  const clearFilters = () => {
    setSelectedCountry('');
    setSelectedCity('');
  };

  // Reset city when country changes
  const handleCountryFilterChange = (value) => {
    setSelectedCountry(value);
    setSelectedCity('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <Helmet>
        <title>{t('blog.title')} - MyTravelMate</title>
        <meta name="description" content={t('blog.metaDescription')} />
      </Helmet>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-8"
        >
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="text-gray-600 hover:text-blue-600 hover:bg-blue-50 transition-colors pl-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> {t('blog.backToHome')}
          </Button>
        </motion.div>

        <div className="text-center mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
              {t('blog.title')}
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              {t('blog.subtitle')}
            </p>
          </motion.div>
          
          {user && user.id === ADMIN_ID && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-6"
            >
              <Button onClick={handleCreatePost} className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg">
                <PlusCircle className="w-5 h-5 mr-2" /> {t('blog.createNewPost')}
              </Button>
            </motion.div>
          )}
        </div>

        {/* Filters Section - Matching SearchForm Design */}
        <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-12 border border-gray-100 relative z-20">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-gray-700 font-medium text-base">
                        <MapPin className="w-4 h-4 text-blue-500" />
                        Country
                    </Label>
                    <SearchableSelect 
                        options={countryOptions}
                        value={selectedCountry}
                        onChange={handleCountryFilterChange}
                        placeholder="Select Country"
                    />
                </div>

                <div className="space-y-2">
                    <Label className="flex items-center gap-2 text-gray-700 font-medium text-base">
                        <MapPin className="w-4 h-4 text-purple-500" />
                        City
                    </Label>
                    <SearchableSelect 
                        options={cityOptions}
                        value={selectedCity}
                        onChange={setSelectedCity}
                        placeholder={selectedCountry ? "Select City" : "Select Country First"}
                        disabled={!selectedCountry}
                    />
                </div>

                <div>
                    <Button 
                        onClick={clearFilters}
                        variant="outline"
                        className="w-full py-3 h-auto border-dashed border-gray-300 text-gray-600 hover:text-red-600 hover:border-red-300 hover:bg-red-50 text-base font-medium"
                        disabled={!selectedCountry && !selectedCity}
                    >
                        <X className="w-4 h-4 mr-2" /> Clear Filters
                    </Button>
                </div>
            </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
             {[1, 2, 3, 4, 5, 6].map((n) => (
               <div key={n} className="bg-white rounded-xl h-96 animate-pulse border border-gray-100 shadow-sm">
                 <div className="h-48 bg-gray-200 w-full mb-4 rounded-t-xl" />
                 <div className="p-6">
                   <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
                   <div className="h-8 bg-gray-200 rounded w-full mb-4" />
                   <div className="h-4 bg-gray-200 rounded w-full mb-2" />
                 </div>
               </div>
             ))}
          </div>
        ) : error ? (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-red-100">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">{error}</h3>
            <Button onClick={fetchPosts}>{t('blog.tryAgain')}</Button>
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-100">
            <BookOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No stories found</h3>
            <p className="text-gray-500">Try adjusting your filters or check back later.</p>
            {(selectedCountry || selectedCity) && (
                <Button variant="link" onClick={clearFilters} className="mt-2 text-blue-600">
                    Clear all filters
                </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredPosts.map((post, index) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative group"
              >
                <BlogPostCard post={post} />
                {/* Admin Overlay */}
                {user && user.id === ADMIN_ID && (
                    <div className="absolute top-2 right-2 z-10 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <div className="bg-white/90 backdrop-blur rounded-lg shadow-sm p-1 border flex gap-1">
                             <Button 
                                size="sm" 
                                variant="ghost" 
                                className="h-8 w-8 p-0 hover:text-blue-600"
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    navigate(`/blog/admin?id=${post.id}`);
                                }}
                                title={t('blog.edit')}
                             >
                                 <Edit className="w-4 h-4" />
                             </Button>
                             {!post.published && (
                                 <span className="text-[10px] uppercase font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200 flex items-center">
                                     {t('blog.draft')}
                                 </span>
                             )}
                         </div>
                    </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BlogListPage;