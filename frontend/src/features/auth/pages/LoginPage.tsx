import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm as useRHForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, ShieldAlert, KeyRound, HelpCircle, X } from 'lucide-react';
import api from '../../../services/api';
import { useAuth } from '../../../contexts/AuthContext';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useRHForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true);
    setLoginError(null);
    try {
      const response = await api.post('/auth/login', {
        username: data.username.trim(),
        password: data.password,
      });

      if (response.data.success || response.data.status === 'success') {
        const { accessToken, refreshToken, user } = response.data.data;
        login(accessToken, refreshToken, user);
        toast.success('Login successful');
        navigate('/dashboard');
      }
    } catch (error: any) {
      const status = error?.response?.status;
      const serverMsg = error?.response?.data?.message;

      let finalMessage = 'INVALID USERNAME OR PASSWORD';

      if (status === 403) {
        // Account Deactivated Error
        finalMessage = serverMsg || 'Your account has been deactivated by the Administrator. Please contact your Class Teacher or Administrator.';
      } else if (status === 423) {
        // Account Locked Error
        finalMessage = serverMsg || 'Account has been locked due to too many failed login attempts.';
      } else if (status === 401 || status === 400) {
        finalMessage = serverMsg || 'INVALID USERNAME OR PASSWORD';
      } else if (serverMsg) {
        finalMessage = serverMsg;
      }

      setLoginError(finalMessage);
      toast.error(finalMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100"
      >
        <div className="p-8">
          <div className="text-center mb-8 flex flex-col items-center">
            <img src="/logo/logo.jpeg" alt="Inspire Educational Academy Logo" className="w-20 h-20 rounded-2xl object-cover mb-4 shadow-sm" />
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent mb-2">Inspire Educational Academy</h1>
            <p className="text-slate-500">Sign in to your account</p>
          </div>

          {/* Login Error Banner */}
          {loginError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-700 text-xs font-bold leading-relaxed animate-fade-in">
              <ShieldAlert className="w-5 h-5 shrink-0 text-red-600 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input
                type="text"
                {...register('username', {
                  onChange: () => setLoginError(null)
                })}
                className={`w-full px-4 py-3 rounded-lg border ${errors.username || loginError ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'} focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
                placeholder="Enter your username"
              />
              {errors.username && <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-slate-700">Password</label>
                <button
                  type="button"
                  onClick={() => setIsForgotModalOpen(true)}
                  className="text-xs text-blue-600 hover:text-blue-800 font-semibold transition-colors focus:outline-none"
                >
                  Forgot username or password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', {
                    onChange: () => setLoginError(null)
                  })}
                  className={`w-full px-4 py-3 pr-11 rounded-lg border ${errors.password || loginError ? 'border-red-500 focus:ring-red-500' : 'border-slate-200 focus:ring-blue-500'} focus:outline-none focus:ring-2 focus:border-transparent transition-all`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg transition-colors flex justify-center items-center font-bold"
            >
              {isLoading ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>
      </motion.div>

      {/* Forgot Credentials Help Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsForgotModalOpen(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-slide-in space-y-4 border border-slate-100">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-blue-600" />
                Account Recovery Guide
              </h3>
              <button onClick={() => setIsForgotModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-slate-600 leading-relaxed">
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl space-y-1">
                <p className="font-extrabold text-blue-900 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-600" /> Parents & Students
                </p>
                <p className="text-blue-800">
                  If you have forgotten your username or password, please contact your <strong>Class Teacher</strong> or <strong>School Administrator</strong>. They will issue a secure temporary password reset.
                </p>
              </div>

              <div className="p-3 bg-purple-50 border border-purple-100 rounded-xl space-y-1">
                <p className="font-extrabold text-purple-900 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-purple-600" /> Teachers & Staff
                </p>
                <p className="text-purple-800">
                  Please reach out to the <strong>System Administrator</strong> or <strong>IT Helpdesk</strong> to reset your credentials.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="font-semibold text-slate-700">🔒 First Time Login & Password Changes:</p>
                <p className="text-slate-500 mt-0.5">
                  When logging in with temporary credentials, you will be prompted to choose a new secret password upon your first successful login.
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsForgotModalOpen(false)}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors shadow-soft"
              >
                Understood
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
