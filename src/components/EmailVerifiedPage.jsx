import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Helmet } from 'react-helmet';

const EmailVerifiedPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Redirect to home (which serves as the main entry point with login modal availability) after 3 seconds
    const timer = setTimeout(() => {
      navigate('/');
    }, 3000);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <Helmet>
        <title>Email Verified - MyTravelMate</title>
      </Helmet>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center border border-gray-100"
      >
        <motion.div 
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.2 }}
          className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6"
        >
          <CheckCircle className="w-10 h-10 text-green-600" />
        </motion.div>
        
        <h1 className="text-2xl font-bold text-gray-900 mb-3">
          이메일 인증이 완료되었습니다!
        </h1>
        
        <p className="text-gray-500 mb-8 leading-relaxed">
          계정이 성공적으로 활성화되었습니다.<br />
          잠시 후 메인 페이지로 이동합니다...
        </p>

        <div className="w-full bg-gray-100 rounded-full h-1.5 mb-6 overflow-hidden">
          <motion.div 
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "linear" }}
            className="h-full bg-green-500 rounded-full"
          />
        </div>

        <Button 
          onClick={() => navigate('/')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
        >
          지금 이동하기
        </Button>
      </motion.div>
    </div>
  );
};

export default EmailVerifiedPage;