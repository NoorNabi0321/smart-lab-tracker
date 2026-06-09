import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowDownToLine, ArrowUpFromLine, Radio, ScanLine } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { ScanPipeline } from '../components/scan/ScanPipeline';
import api from '../services/api';
import { cn } from '../lib/cn';
import type { AxiosError } from 'axios';

type ScanStep = 'student' | 'bottle' | 'confirm';

interface ScanData {
  transaction?: { bottle?: { chemicalName?: string }; student?: { name?: string } };
  student?: { id?: string; name?: string; rollNo?: string; department?: string };
  bottle?: { id?: string; rfidTag?: string; chemicalName?: string; currentQty?: number; unit?: string };
}

const STEP_INDEX: Record<ScanStep, number> = { student: 0, bottle: 1, confirm: 3 };

export default function ScanSessionPage() {
  const [mode, setMode] = useState<'take' | 'return'>('take');
  const [step, setStep] = useState<ScanStep>('student');
  const [scanData, setScanData] = useState<ScanData>({});
  const [studentRfid, setStudentRfid] = useState('');
  const [bottleRfid, setBottleRfid] = useState('');
  const [weight, setWeight] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const reset = () => {
    setStep('student');
    setScanData({});
    setStudentRfid('');
    setBottleRfid('');
    setWeight('');
    setError('');
  };

  const handleScanStudent = async () => {
    if (!studentRfid.trim()) {
      setError('Enter student RFID');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/students');
      const student = res.data.data.find(
        (s: { rfidTag?: string }) => s.rfidTag === studentRfid.toUpperCase(),
      );
      if (!student) {
        setError('Student RFID not recognized');
        setLoading(false);
        return;
      }
      setScanData((prev) => ({ ...prev, student }));
      setStep('bottle');
    } catch {
      setError('Failed to verify student');
    } finally {
      setLoading(false);
    }
  };

  const handleScanBottle = async () => {
    if (!bottleRfid.trim() || !weight.trim()) {
      setError('Enter bottle RFID and weight');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/scan/start', {
        studentRfid: studentRfid.toUpperCase(),
        bottleRfid: bottleRfid.toUpperCase(),
        initialWeight: Number(weight),
      });
      setScanData((prev) => ({ ...prev, ...res.data.data }));
      setStep('confirm');
      toast.success('Transaction recorded');
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      setError(error.response?.data?.error || 'Scan failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Mode toggle */}
      <div className="flex gap-3">
        {(['take', 'return'] as const).map((m) => {
          const Icon = m === 'take' ? ArrowUpFromLine : ArrowDownToLine;
          return (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                reset();
              }}
              className={cn(
                'flex flex-1 items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all',
                mode === m
                  ? 'bg-brand-gradient text-white shadow-glow'
                  : 'border border-hairline bg-surface-2/40 text-slate-400 hover:text-slate-200',
              )}
            >
              <Icon size={16} />
              {m === 'take' ? 'Chemical Take' : 'Chemical Return'}
            </button>
          );
        })}
      </div>

      {/* Animated tracking pipeline */}
      <Card className="p-6">
        <ScanPipeline current={STEP_INDEX[step]} />
      </Card>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {error}
        </motion.div>
      )}

      {/* Verified student banner */}
      {step !== 'student' && scanData.student && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="flex items-center gap-3 border-success/30 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20 font-bold text-success">
              {scanData.student.name?.[0]}
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">{scanData.student.name}</p>
              <p className="text-sm text-slate-400">
                {scanData.student.rollNo} · {scanData.student.department}
              </p>
            </div>
            <Badge label="Verified" severity="SUCCESS" pulse />
          </Card>
        </motion.div>
      )}

      <AnimatePresence mode="wait">
        {/* Step 1 */}
        {step === 'student' && (
          <motion.div
            key="student"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <Card className="p-6">
              <div className="mb-4 flex items-center gap-2 text-accent-400">
                <Radio size={18} className="animate-pulse" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Step 1 · Scan Student RFID Card
                </h2>
              </div>
              <p className="mb-6 text-sm text-slate-400">
                Ask the student to tap their RFID card on the reader, or enter the card UID manually.
              </p>
              <Input
                label="Student RFID Card UID"
                value={studentRfid}
                onChange={(e) => setStudentRfid(e.target.value.toUpperCase())}
                placeholder="e.g. A3F2B1C4"
                autoFocus
              />
              <div className="mt-4">
                <Button onClick={handleScanStudent} loading={loading} className="w-full" size="lg">
                  <ScanLine size={18} /> Verify Student Card
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Step 2 */}
        {step === 'bottle' && (
          <motion.div
            key="bottle"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <Card className="p-6">
              <div className="mb-4 flex items-center gap-2 text-accent-400">
                <Radio size={18} className="animate-pulse" />
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Step 2 · Scan Chemical Bottle
                </h2>
              </div>
              <p className="mb-6 text-sm text-slate-400">
                Scan the bottle's RFID tag and enter the current weight from the load cell.
              </p>
              <div className="space-y-4">
                <Input
                  label="Bottle RFID Tag"
                  value={bottleRfid}
                  onChange={(e) => setBottleRfid(e.target.value.toUpperCase())}
                  placeholder="e.g. B4C3D2E1"
                  autoFocus
                />
                <Input
                  label="Initial Weight (grams)"
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g. 850"
                />
              </div>
              <div className="mt-6 flex gap-3">
                <Button variant="secondary" onClick={() => setStep('student')}>
                  ← Back
                </Button>
                <Button onClick={handleScanBottle} loading={loading} className="flex-1">
                  Confirm &amp; Record →
                </Button>
              </div>
            </Card>
          </motion.div>
        )}

        {/* Step 3 */}
        {step === 'confirm' && scanData.transaction && (
          <motion.div
            key="confirm"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
          >
            <Card className="p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-success">
                ✅ Transaction Recorded
              </h2>
              <div className="mb-6 space-y-1">
                {[
                  ['Chemical', scanData.transaction?.bottle?.chemicalName],
                  ['Student', scanData.transaction?.student?.name],
                  ['Initial Weight', `${weight} g`],
                  ['Time', new Date().toLocaleTimeString()],
                ].map(([label, value]) => (
                  <div
                    key={label as string}
                    className="flex justify-between border-b border-hairline py-2 text-sm"
                  >
                    <span className="text-slate-400">{label}</span>
                    <span className="font-medium text-slate-100">{value}</span>
                  </div>
                ))}
              </div>
              <Button onClick={reset} className="w-full" size="lg">
                Start New Scan Session
              </Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
