import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, User, ArrowRight, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useBlogLanguage } from '@/contexts/BlogLanguageContext';

const BlogPostCard = ({ post, className }) => {
  const { t, formatDate } = useBlogLanguage();

  // Function to strip HTML tags for the excerpt
  const getExcerpt = (htmlContent, length = 150) => {
    if (!htmlContent) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = htmlContent;
    const text = tmp.textContent || tmp.innerText || '';
    return text.length > length ? text.substring(0, length) + '...' : text;
  };

  // Generate a consistent placeholder color based on the title length
  const colors = [
    'from-blue-400 to-indigo-500',
    'from-emerald-400 to-teal-500',
    'from-orange-400 to-pink-500',
    'from-purple-400 to-indigo-500'
  ];
  const colorIndex = post.title.length % colors.length;
  const gradientClass = colors[colorIndex];

  return (
    <motion.div
      whileHover={{ y: -5, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={cn(
        "group relative bg-white rounded-xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col h-full border border-gray-100",
        className
      )}
    >
      <Link to={`/blog/${post.id}`} className="block flex-col flex h-full">
        {/* Cover Image / Placeholder */}
        <div className={`h-48 w-full bg-gradient-to-br ${gradientClass} relative overflow-hidden`}>
           {post.cover_image ? (
             <img 
               src={post.cover_image} 
               alt={post.title} 
               className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
             />
           ) : (
             <div className="absolute inset-0 flex items-center justify-center opacity-30">
                <svg className="w-24 h-24 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z" />
                </svg>
             </div>
           )}
           <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-300" />
        </div>

        {/* Content */}
        <div className="p-6 flex flex-col flex-grow">
          {/* Metadata */}
          <div className="flex flex-wrap items-center gap-2 mb-3">
             <span className="flex items-center text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-full border border-gray-100">
               <Calendar className="w-3 h-3 mr-1" />
               {formatDate(post.created_at)}
             </span>
             {post.author_nickname && (
               <span className="flex items-center text-xs text-gray-500 bg-gray-50 px-2 py-1 rounded-full border border-gray-100">
                 <User className="w-3 h-3 mr-1" />
                 {post.author_nickname}
               </span>
             )}
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-2 leading-tight group-hover:text-blue-600 transition-colors line-clamp-2">
            {post.title}
          </h3>

          {/* Location Badges */}
          {(post.visited_country || post.visited_city) && (
             <div className="flex flex-wrap gap-2 mb-3">
                {post.visited_country && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                        <MapPin className="w-3 h-3 mr-1" /> {post.visited_country}
                    </span>
                )}
                {post.visited_city && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-100">
                        {post.visited_city}
                    </span>
                )}
             </div>
          )}

          <p className="text-gray-600 text-sm mb-4 line-clamp-3 flex-grow">
            {getExcerpt(post.content)}
          </p>

          <div className="mt-auto pt-4 border-t border-gray-50 flex items-center text-blue-600 font-medium text-sm group-hover:translate-x-1 transition-transform">
            {t('blog.readArticle')} <ArrowRight className="w-4 h-4 ml-1" />
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default BlogPostCard;