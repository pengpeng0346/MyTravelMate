import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/lib/customSupabaseClient';
import { Loader2, ArrowLeft, Calendar, User, Clock, Share2, Edit, Trash2, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useBlogLanguage } from '@/contexts/BlogLanguageContext';
import { useToast } from '@/components/ui/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const ADMIN_ID = '2907a225-3a09-48d2-9d89-606011a8bc65'; 

const BlogDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, formatDate } = useBlogLanguage();

  useEffect(() => {
    const fetchPost = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('blog_posts')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        
        let authorName = 'Traveler';
        if (data.author_id) {
           const { data: userData } = await supabase
             .from('user_preferences')
             .select('nickname')
             .eq('user_id', data.author_id)
             .single();
           if (userData && userData.nickname) {
             authorName = userData.nickname;
           }
        }

        setPost({ ...data, author_nickname: authorName });
      } catch (err) {
        console.error("Error fetching post:", err);
        setError("Could not load the article.");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchPost();
  }, [id]);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post?.title,
        text: `${t('blog.shareStory')}: ${post?.title}`,
        url: window.location.href,
      }).catch(console.error);
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: t('blog.linkCopied'),
        description: t('blog.linkCopiedDesc'),
      });
    }
  };

  const handleEditPost = () => {
     navigate(`/blog/admin?id=${post.id}`);
  };

  const handleDeletePost = async () => {
    try {
        const { error } = await supabase
            .from('blog_posts')
            .delete()
            .eq('id', post.id);
        
        if (error) throw error;

        toast({
            title: "Post Deleted",
            description: "The blog post has been successfully removed.",
        });
        navigate('/blog');
    } catch (err) {
        console.error("Error deleting post:", err);
        toast({
            title: "Error",
            description: "Failed to delete the post.",
            variant: "destructive"
        });
    }
  };

  const getMetaDescription = (htmlContent) => {
    if (!htmlContent) return '';
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    const text = tempDiv.textContent || tempDiv.innerText || '';
    return text.substring(0, 160).trim() + (text.length > 160 ? '...' : '');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">{t('blog.errorTitle')}</h1>
        <p className="text-gray-600 mb-6">The blog post you're looking for doesn't exist or has been removed.</p>
        <Button onClick={() => navigate('/blog')}>{t('blog.backToStories')}</Button>
      </div>
    );
  }

  const colors = [
    'from-blue-400 to-indigo-500',
    'from-emerald-400 to-teal-500',
    'from-orange-400 to-pink-500',
  ];
  const colorIndex = post.title.length % colors.length;
  const gradientClass = colors[colorIndex];
  
  const metaDescription = getMetaDescription(post.content);
  const currentUrl = `${window.location.origin}${location.pathname}`;
  const coverImageUrl = post.cover_image || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=1200&auto=format&fit=crop';

  const schemaData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": post.title,
    "description": metaDescription,
    "image": coverImageUrl ? [coverImageUrl] : [],
    "datePublished": new Date(post.created_at).toISOString(),
    "dateModified": new Date(post.updated_at).toISOString(),
    "author": {
      "@type": "Person",
      "name": post.author_nickname || "Travel Blog"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Travel Planner",
      "logo": {
        "@type": "ImageObject",
        "url": `${window.location.origin}/logo.png`
      }
    },
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": currentUrl
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <Helmet>
        <title>{post.title} | {t('blog.title')}</title>
        <meta name="description" content={metaDescription} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={currentUrl} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={metaDescription} />
        <meta property="og:image" content={coverImageUrl} />
        <script type="application/ld+json">
          {JSON.stringify(schemaData)}
        </script>
      </Helmet>

      {/* Hero Header */}
      <div className={`w-full h-[40vh] sm:h-[50vh] bg-gradient-to-br ${gradientClass} relative`}>
        {post.cover_image && (
          <img 
            src={post.cover_image} 
            alt={post.title} 
            className="w-full h-full object-cover absolute inset-0 mix-blend-overlay opacity-60"
          />
        )}
        <div className="absolute inset-0 bg-black/30" />
        
        <div className="absolute top-6 left-4 sm:left-8 z-20">
          <Link 
            to="/blog" 
            className="inline-flex items-center text-white/90 hover:text-white bg-black/20 hover:bg-black/30 backdrop-blur-sm px-4 py-2 rounded-full transition-all text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> {t('blog.backToStories')}
          </Link>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-12 text-white max-w-4xl mx-auto z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6 leading-tight text-shadow-sm">
              {post.title}
            </h1>
            
            <div className="flex flex-wrap items-center gap-4 text-sm sm:text-base text-white/90">
              <div className="flex items-center">
                <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center mr-3 border border-white/30">
                  <User className="w-5 h-5" />
                </div>
                <span className="font-medium">{post.author_nickname}</span>
              </div>
              
              <div className="w-1 h-1 bg-white/50 rounded-full hidden sm:block" />
              
              <div className="flex items-center">
                <Calendar className="w-4 h-4 mr-2 opacity-80" />
                {formatDate(post.created_at)}
              </div>
              
              <div className="w-1 h-1 bg-white/50 rounded-full hidden sm:block" />

              <div className="flex items-center">
                <Clock className="w-4 h-4 mr-2 opacity-80" />
                {Math.max(1, Math.ceil(post.content.length / 1000))} {t('blog.minRead')}
              </div>

              {/* Location Badges on Detail Page */}
              {(post.visited_country || post.visited_city) && (
                 <>
                   <div className="w-1 h-1 bg-white/50 rounded-full hidden sm:block" />
                   <div className="flex items-center gap-2">
                      {post.visited_country && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur text-white border border-white/20">
                           <MapPin className="w-3 h-3 mr-1" /> {post.visited_country}
                        </span>
                      )}
                      {post.visited_city && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20 backdrop-blur text-white border border-white/20">
                           {post.visited_city}
                        </span>
                      )}
                   </div>
                 </>
              )}
            </div>
          </motion.div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex justify-between items-center mb-8 pb-8 border-b border-gray-100">
           <div className="text-sm text-gray-500">
              {t('blog.lastUpdated')}: {formatDate(post.updated_at)}
           </div>
           <div className="flex gap-2">
             {user && user.id === ADMIN_ID && (
               <>
                 <Button variant="outline" size="sm" onClick={handleEditPost} className="text-blue-600 gap-2 hover:bg-blue-50">
                   <Edit className="w-4 h-4" /> {t('blog.edit')}
                 </Button>
                 
                 <AlertDialog>
                   <AlertDialogTrigger asChild>
                     <Button variant="destructive" size="sm" className="gap-2">
                       <Trash2 className="w-4 h-4" /> {t('blog.delete')}
                     </Button>
                   </AlertDialogTrigger>
                   <AlertDialogContent>
                     <AlertDialogHeader>
                       <AlertDialogTitle>{t('blog.deleteConfirmTitle')}</AlertDialogTitle>
                       <AlertDialogDescription>
                         {t('blog.deleteConfirmDesc')}
                       </AlertDialogDescription>
                     </AlertDialogHeader>
                     <AlertDialogFooter>
                       <AlertDialogCancel>{t('blog.cancel')}</AlertDialogCancel>
                       <AlertDialogAction onClick={handleDeletePost} className="bg-red-600 hover:bg-red-700">
                         {t('blog.confirmDelete')}
                       </AlertDialogAction>
                     </AlertDialogFooter>
                   </AlertDialogContent>
                 </AlertDialog>
               </>
             )}
             <Button variant="outline" size="sm" onClick={handleShare} className="text-gray-600 gap-2">
               <Share2 className="w-4 h-4" /> {t('blog.share')}
             </Button>
           </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="prose prose-lg prose-blue prose-img:rounded-xl prose-headings:font-bold prose-headings:text-gray-900 text-gray-700 leading-relaxed max-w-none"
        >
          <style>{`
            .blog-content p:empty::before {
              content: '\\200b';
            }
            .blog-content p:empty {
              min-height: 1em;
            }
          `}</style>
          <div className="blog-content" dangerouslySetInnerHTML={{ __html: post.content }} />
        </motion.div>

        <div className="mt-16 pt-10 border-t border-gray-100">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">{t('blog.enjoyedStory')}</h3>
          <div className="flex gap-4">
             <Button onClick={() => navigate('/blog')} variant="default" size="lg" className="bg-blue-600 hover:bg-blue-700">
                {t('blog.readMore')}
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BlogDetailPage;