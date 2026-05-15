import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import TipTapEditor from '@/components/TipTapEditor';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Save, Upload, Loader2, MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Helmet } from 'react-helmet';
import { blogCountries, getBlogCities } from '@/lib/blogCountriesData';
import SearchableSelect from '@/components/ui/searchable-select';

const ADMIN_ID = '2907a225-3a09-48d2-9d89-606011a8bc65';

const BlogAdminPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const editPostId = searchParams.get('id');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    cover_image: '',
    visited_country: '',
    visited_city: '',
  });

  const [availableCities, setAvailableCities] = useState([]);

  // Redirect if not admin
  useEffect(() => {
    if (!user) return; // Wait for user load
    if (user.id !== ADMIN_ID) {
      toast({
        title: "Access Denied",
        description: "You do not have permission to view this page.",
        variant: "destructive"
      });
      navigate('/blog');
    }
  }, [user, navigate, toast]);

  // Load cities when country changes
  useEffect(() => {
    if (formData.visited_country) {
      setAvailableCities(getBlogCities(formData.visited_country));
    } else {
      setAvailableCities([]);
    }
  }, [formData.visited_country]);

  // Load existing post if editing
  useEffect(() => {
    if (editPostId) {
      const fetchPost = async () => {
        setLoading(true);
        try {
          const { data, error } = await supabase
            .from('blog_posts')
            .select('*')
            .eq('id', editPostId)
            .single();

          if (error) throw error;
          setFormData({
            title: data.title,
            content: data.content,
            cover_image: data.cover_image || '',
            visited_country: data.visited_country || '',
            visited_city: data.visited_city || '',
          });
        } catch (error) {
          console.error("Error fetching post:", error);
          toast({
             title: "Error",
             description: "Could not load post for editing.",
             variant: "destructive"
          });
        } finally {
          setLoading(false);
        }
      };
      fetchPost();
    } else {
        // Check local storage for auto-saved draft
        const savedDraft = localStorage.getItem('blog_post_draft');
        if (savedDraft) {
            try {
                const draft = JSON.parse(savedDraft);
                setFormData(draft);
                toast({
                    title: "Draft Restored",
                    description: "We found an unsaved draft and restored it for you.",
                });
            } catch (e) {
                console.error("Failed to parse draft", e);
            }
        }
    }
  }, [editPostId, toast]);

  // Auto-save to localStorage
  useEffect(() => {
      if (!editPostId) { // Only auto-save new posts
          const timer = setTimeout(() => {
              localStorage.setItem('blog_post_draft', JSON.stringify(formData));
          }, 2000); // Debounce save
          return () => clearTimeout(timer);
      }
  }, [formData, editPostId]);


  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCountryChange = (value) => {
    setFormData(prev => ({ 
      ...prev, 
      visited_country: value,
      visited_city: '' // Reset city when country changes
    }));
  };

  const handleCityChange = (value) => {
    setFormData(prev => ({ ...prev, visited_city: value }));
  };

  const handleEditorChange = useCallback((content) => {
    setFormData(prev => ({ ...prev, content }));
  }, []);

  const handleSave = async (published = false) => {
    if (!formData.title || !formData.content) {
      toast({
        title: "Validation Error",
        description: "Title and content are required.",
        variant: "destructive"
      });
      return;
    }

    setSaving(true);
    try {
      const postData = {
        title: formData.title,
        content: formData.content,
        cover_image: formData.cover_image,
        visited_country: formData.visited_country || null,
        visited_city: formData.visited_city || null,
        published: published,
        author_id: user.id,
        updated_at: new Date().toISOString(),
      };

      let result;
      if (editPostId) {
        result = await supabase
          .from('blog_posts')
          .update(postData)
          .eq('id', editPostId)
          .select()
          .single();
      } else {
        postData.created_at = new Date().toISOString();
        result = await supabase
          .from('blog_posts')
          .insert(postData)
          .select()
          .single();
      }

      if (result.error) throw result.error;

      toast({
        title: published ? "Published Successfully!" : "Draft Saved!",
        description: published ? "Your post is now live." : "Your changes have been saved.",
        variant: "default"
      });

      if (!editPostId) {
        localStorage.removeItem('blog_post_draft');
        navigate(`/blog/admin?id=${result.data.id}`, { replace: true });
      }

    } catch (error) {
      console.error("Error saving post:", error);
      toast({
        title: "Save Failed",
        description: error.message || "Something went wrong while saving.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
     return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
     );
  }
  
  if (user && user.id !== ADMIN_ID) return null;

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <Helmet>
        <title>Admin Editor - MyTravelMate</title>
      </Helmet>

      <div className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
                 <Button variant="ghost" size="sm" onClick={() => navigate('/blog')}>
                     <ArrowLeft className="w-4 h-4 mr-2" /> Back
                 </Button>
                 <h1 className="text-xl font-bold text-gray-900">
                     {editPostId ? 'Edit Post' : 'Create New Post'}
                 </h1>
            </div>
            <div className="flex items-center gap-3">
                 <Button 
                    variant="outline" 
                    onClick={() => handleSave(false)}
                    disabled={saving}
                 >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                    Save Draft
                 </Button>
                 <Button 
                    onClick={() => handleSave(true)}
                    disabled={saving}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                 >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Upload className="w-4 h-4 mr-2" />}
                    Publish
                 </Button>
            </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid gap-8">
            <div className="space-y-2">
                <Label htmlFor="title" className="text-lg font-medium">Post Title</Label>
                <Input
                    id="title"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Enter an engaging title..."
                    className="text-lg py-6"
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="country" className="text-sm font-medium text-gray-700 flex items-center justify-between">
                  <span className="flex items-center"><MapPin className="w-4 h-4 mr-1" /> Visited Country (Optional)</span>
                </Label>
                <SearchableSelect 
                  options={blogCountries.map(c => c.name)}
                  value={formData.visited_country}
                  onChange={handleCountryChange}
                  placeholder="Select a country..."
                />
                {/* Selected Country Display */}
                <div className="mt-2 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 inline-block">
                    Country: <span className="font-medium text-gray-900">{formData.visited_country || 'Not selected'}</span>
                </div>
              </div>

              {formData.visited_country && (
                <div className="space-y-2">
                  <Label htmlFor="city" className="text-sm font-medium text-gray-700 flex items-center justify-between">
                     <span className="flex items-center"><MapPin className="w-4 h-4 mr-1" /> Visited City (Optional)</span>
                  </Label>
                  <SearchableSelect 
                    options={availableCities}
                    value={formData.visited_city}
                    onChange={handleCityChange}
                    placeholder="Select a city..."
                    disabled={!availableCities.length}
                  />
                  {/* Selected City Display */}
                  <div className="mt-2 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 inline-block">
                     City: <span className="font-medium text-gray-900">{formData.visited_city || 'Not selected'}</span>
                  </div>
                </div>
              )}
            </div>

             <div className="space-y-2">
                <Label htmlFor="cover_image" className="text-sm font-medium text-gray-700">Cover Image URL</Label>
                <div className="flex gap-2">
                    <Input
                        id="cover_image"
                        name="cover_image"
                        value={formData.cover_image}
                        onChange={handleInputChange}
                        placeholder="https://example.com/image.jpg"
                        className="flex-grow"
                    />
                </div>
                {formData.cover_image && (
                    <div className="mt-2 h-48 w-full rounded-lg overflow-hidden bg-gray-100 border relative">
                        <img 
                            src={formData.cover_image} 
                            alt="Preview" 
                            className="w-full h-full object-cover" 
                            onError={(e) => { e.target.src = 'https://via.placeholder.com/800x400?text=Invalid+Image+URL'; }}
                        />
                    </div>
                )}
            </div>

            <div className="space-y-2">
                <Label className="text-lg font-medium">Content</Label>
                <TipTapEditor 
                    initialContent={formData.content} 
                    onChange={handleEditorChange} 
                />
            </div>
        </div>
      </div>
    </div>
  );
};

export default BlogAdminPage;