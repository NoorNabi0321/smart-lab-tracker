import      { useState  }      from 'react';
import type { FormEvent }      from 'react';
import      { useNavigate }    from 'react-router-dom';
import      { useAuth }        from '../hooks/useAuth';
import api                     from '../services/api';
import { Button }              from '../components/ui/Button';
import { Input }               from '../components/ui/Input';
import type { UserRole } from '../types';
const portals: { role: UserRole; label: string; icon: string; color: string; desc: string }[] = [
  { role: 'ADMIN',        label: 'Admin',       icon: '🛡️', color: 'border-purple-500 bg-purple-50', desc: 'Full system access' },
  { role: 'LAB_INCHARGE', label: 'Lab Incharge',icon: '👨‍🔬', color: 'border-brand   bg-green-50',  desc: 'Scan & manage chemicals' },
  { role: 'STUDENT',      label: 'Student',     icon: '👨‍🎓', color: 'border-blue-500 bg-blue-50',  desc: 'View your history' },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState<UserRole>('ADMIN');
  const [email,    setEmail]    = useState('');
  const [rollNo,   setRollNo]   = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  const { login }  = useAuth();
  const navigate   = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        email:    selectedRole !== 'STUDENT' ? email : undefined,
        rollNo:   selectedRole === 'STUDENT' ? rollNo : undefined,
        password,
        role: selectedRole,
      });

      // This line reads the token correctly
      login(res.data.data.token, res.data.data.user);

      // This navigates after login
      if (selectedRole === 'STUDENT')           navigate('/my-history');
      else if (selectedRole === 'LAB_INCHARGE') navigate('/scan');
      else                                       navigate('/');
    } 

    
    catch (err: unknown) {
  let message = 'Login failed. Check your credentials.';

  if (typeof err === 'object' && err !== null) {
    const e = err as {
      response?: {
        data?: {
          error?: string;
        };
      };
    };

    message = e.response?.data?.error || message;
  }

  setError(message);
}
finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🔬</div>
          <h1 className="text-2xl font-bold text-gray-900">SmartLab</h1>
          <p className="text-gray-500 text-sm mt-1">Chemical Management System</p>
        </div>

        {/* Portal selection */}
        <p className="text-sm font-medium text-gray-700 mb-3">Select your portal:</p>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {portals.map(p => (
            <button
              key={p.role}
              type="button"
              onClick={() => { setSelectedRole(p.role); setError(''); }}
              className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all text-center
                ${selectedRole === p.role ? p.color + ' border-opacity-100' : 'border-gray-200 hover:border-gray-300'}`}
            >
              <span className="text-2xl mb-1">{p.icon}</span>
              <span className="text-xs font-medium text-gray-800">{p.label}</span>
              <span className="text-xs text-gray-400 mt-0.5">{p.desc}</span>
            </button>
          ))}
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {selectedRole === 'STUDENT' ? (
            <Input
              label="Roll Number"
              value={rollNo}
              onChange={e => setRollNo(e.target.value)}
              placeholder="e.g. 21-CS-45"
              required
            />
          ) : (
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@smartlab.com"
              required
            />
          )}

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password"
            required
          />

          {error && (
            <p className="text-sm text-red-500 bg-red-50 rounded-lg px-3 py-2">{error}</p>
          )}

          <Button type="submit" loading={loading} className="w-full" size="lg">
            Sign In
          </Button>
        </form>

        {/* Demo credentials */}
        <div className="mt-6 p-3 bg-gray-50 rounded-lg text-xs text-gray-500">
          <p className="font-medium mb-1">Demo accounts:</p>
          <p>Admin: admin@smartlab.com / admin123</p>
          <p>Incharge: incharge@smartlab.com / incharge123</p>
          <p>Student: 21-CS-45 / student123</p>
        </div>
      </div>
    </div>
  );
}