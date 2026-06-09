import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, ScanLine, GraduationCap, FlaskConical, Mail, IdCard, Lock } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { cn } from '../lib/cn';
import type { UserRole } from '../types';

const portals: { role: UserRole; label: string; icon: LucideIcon; desc: string }[] = [
  { role: 'ADMIN', label: 'Admin', icon: ShieldCheck, desc: 'Full system access' },
  { role: 'LAB_INCHARGE', label: 'Lab Incharge', icon: ScanLine, desc: 'Scan & manage' },
  { role: 'STUDENT', label: 'Student', icon: GraduationCap, desc: 'View your history' },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [email, setEmail] = useState('');
  const [rollNo, setRollNo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email: selectedRole !== 'STUDENT' ? email : undefined,
        rollNo: selectedRole === 'STUDENT' ? rollNo : undefined,
        password,
        role: selectedRole,
      });

      login(res.data.data.token, res.data.data.user);

      if (selectedRole === 'STUDENT') navigate('/my-history');
      else if (selectedRole === 'LAB_INCHARGE') navigate('/scan');
      else navigate('/');
    } catch (err: unknown) {
      let message = 'Login failed. Check your credentials.';
      if (typeof err === 'object' && err !== null) {
        const e = err as { response?: { data?: { error?: string } } };
        message = e.response?.data?.error || message;
      }
      setError(message);
      setPassword('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-canvas bg-grid-canvas p-4">
      {/* Drifting glow blobs */}
      <motion.div
        className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl"
        animate={{ x: [0, 40, 0], y: [0, 30, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl"
        animate={{ x: [0, -30, 0], y: [0, -40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="glass relative z-10 w-full max-w-md rounded-3xl p-8 shadow-card"
      >
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-gradient shadow-glow">
            <FlaskConical size={26} className="text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-50">SmartLab</h1>
          <p className="mt-1 text-sm text-slate-400">Chemical Management System</p>
        </div>

        {/* Portal selection */}
        <p className="mb-3 text-sm font-medium text-slate-300">Select your portal</p>
        <div className="mb-6 grid grid-cols-3 gap-2">
          {portals.map((p) => {
            const Icon = p.icon;
            const active = selectedRole === p.role;
            return (
              <button
                key={p.role}
                type="button"
                onClick={() => {
                  setSelectedRole(p.role);
                  setError('');
                }}
                className={cn(
                  'relative flex flex-col items-center rounded-2xl border p-3 text-center transition-all',
                  active
                    ? 'border-brand-500/60 bg-brand-500/10 shadow-glow'
                    : 'border-hairline bg-surface-2/40 hover:border-slate-600',
                )}
              >
                <Icon size={22} className={active ? 'text-accent-400' : 'text-slate-400'} />
                <span className="mt-1.5 text-xs font-medium text-slate-200">{p.label}</span>
                <span className="mt-0.5 text-[10px] text-slate-500">{p.desc}</span>
              </button>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRole === 'STUDENT' ? 'roll' : 'email'}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              transition={{ duration: 0.18 }}
            >
              {selectedRole === 'STUDENT' ? (
                <Input
                  label="Roll Number"
                  icon={<IdCard size={16} />}
                  value={rollNo}
                  onChange={(e) => setRollNo(e.target.value)}
                  placeholder="e.g. 21-CS-45"
                  required
                />
              ) : (
                <Input
                  label="Email Address"
                  type="email"
                  icon={<Mail size={16} />}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@smartlab.com"
                  required
                />
              )}
            </motion.div>
          </AnimatePresence>

          <Input
            label="Password"
            type="password"
            icon={<Lock size={16} />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />

          {error && (
            <motion.p
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
              transition={{ duration: 0.4 }}
              className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
            >
              {error}
            </motion.p>
          )}

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Sign In
          </Button>
        </form>

        {/* Demo credentials */}
        <div className="mt-6 rounded-xl border border-hairline bg-surface-2/40 p-3 text-xs text-slate-400">
          <p className="mb-1 font-medium text-slate-300">Demo accounts</p>
          <p>Admin: admin@smartlab.com / admin123</p>
          <p>Incharge: incharge@smartlab.com / incharge123</p>
          <p>Student: 21-CS-45 / student123</p>
        </div>
      </motion.div>
    </div>
  );
}
