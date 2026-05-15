import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/customSupabaseClient';
import { Loader2, AlertCircle, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

const SitemapPage = () => {
  const [xmlContent, setXmlContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchSitemap = async () => {
      try {
        // We request 'text' responseType because the edge function returns XML string
        const { data, error } = await supabase.functions.invoke('generate-sitemap', {
          responseType: 'text'
        });

        if (error) throw error;
        setXmlContent(data);
      } catch (err) {
        console.error('Failed to fetch sitemap:', err);
        setError(err.message || 'Failed to generate sitemap');
      } finally {
        setLoading(false);
      }
    };

    fetchSitemap();
  }, []);

  const handleCopy = () => {
    navigator.clipboard.writeText(xmlContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-600">Generating Sitemap...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-red-200 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Error Generating Sitemap</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 font-mono text-sm">
        <div className="max-w-5xl mx-auto">
            <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
                <div className="bg-gray-100 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
                    <span className="font-semibold text-gray-700">sitemap.xml</span>
                    <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleCopy}
                        className="flex items-center gap-2 h-8"
                    >
                        {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copied ? 'Copied' : 'Copy XML'}
                    </Button>
                </div>
                <div className="p-0 overflow-x-auto">
                    {/* 
                      We render the raw XML string. 
                      Note: To act as a real sitemap for Google Search Console, 
                      this content usually needs to be served from a server route, 
                      not a client-side React page. 
                    */}
                    <pre className="p-4 text-blue-800 whitespace-pre-wrap break-all">
                        {xmlContent}
                    </pre>
                </div>
            </div>
            <p className="mt-4 text-center text-gray-500 text-xs">
                Generated via Supabase Edge Function • {xmlContent.length} bytes
            </p>
        </div>
    </div>
  );
};

export default SitemapPage;