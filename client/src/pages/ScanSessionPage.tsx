import { useState } from 'react';
import { Card }    from '../components/ui/Card';
import { Button }  from '../components/ui/Button';
import { Input }   from '../components/ui/Input';
import { Badge }   from '../components/ui/Badge';
import api         from '../services/api';
import type { AxiosError } from 'axios';

type ScanStep = 'student' | 'bottle' | 'confirm' | 'complete';

interface ScanData {
  transaction?: {
    bottle?: {
      chemicalName?: string;
    };
    student?: {
      name?: string;
    };
  };
  student?: {
    id?: string;
    name?: string;
    rollNo?: string;
    department?: string;
  };
  bottle?: {
    id?: string;
    rfidTag?: string;
  };
}

export default function ScanSessionPage() {
  const [mode,      setMode]      = useState<'take' | 'return'>('take');
  const [step,      setStep]      = useState<ScanStep>('student');
  const [scanData,  setScanData]  = useState<ScanData>({});
  const [studentRfid, setStudentRfid] = useState('');
  const [bottleRfid,  setBottleRfid]  = useState('');
  const [weight,      setWeight]      = useState('');
  const [error,       setError]       = useState('');
  const [loading,     setLoading]     = useState(false);

  const reset = () => {
    setStep('student'); setScanData({});
    setStudentRfid(''); setBottleRfid(''); setWeight(''); setError('');
  };

  const handleScanStudent = async () => {
    if (!studentRfid.trim()) { setError('Enter student RFID'); return; }
    setLoading(true); setError('');
    try {
      // Validate student exists
      const res = await api.get('/students');
const student = res.data.data.find((s: { rfidTag?: string }) =>
  s.rfidTag === studentRfid.toUpperCase()
);


      if (!student) { setError('Student RFID not recognized'); setLoading(false); return; }
      setScanData(prev => ({ ...prev, student }));
      setStep('bottle');
    } catch { setError('Failed to verify student'); }
    finally { setLoading(false); }
  };

  const handleScanBottle = async () => {
    if (!bottleRfid.trim() || !weight.trim()) { setError('Enter bottle RFID and weight'); return; }
    setLoading(true); setError('');
    try {
      const res = await api.post('/scan/start', {
        studentRfid: studentRfid.toUpperCase(),
        bottleRfid:  bottleRfid.toUpperCase(),
        initialWeight: Number(weight),
      });
      setScanData(prev => ({ ...prev, ...res.data.data }));
      setStep('confirm');
    } catch (err) {
  const error = err as AxiosError<{ error?: string }>;
  setError(error.response?.data?.error || 'Scan failed');
}
  };

  const stepNumber = { student: 1, bottle: 2, confirm: 3, complete: 4 };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Mode Toggle */}
      <div className="flex gap-3">
        <button
          onClick={() => { setMode('take'); reset(); }}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-colors
            ${mode === 'take' ? 'bg-brand text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
        >
          📤 Chemical Take
        </button>
        <button
          onClick={() => { setMode('return'); reset(); }}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-colors
            ${mode === 'return' ? 'bg-brand text-white' : 'bg-white border border-gray-200 text-gray-600'}`}
        >
          📥 Chemical Return
        </button>
      </div>

      {/* Step Indicator */}
      <div className="flex items-center gap-2">
        {(['student', 'bottle', 'confirm', 'complete'] as ScanStep[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold
              ${stepNumber[step] > i + 1 ? 'bg-brand text-white' :
                step === s ? 'bg-brand text-white ring-4 ring-brand/30' :
                'bg-gray-200 text-gray-500'}`}>
              {i + 1}
            </div>
            <span className={`text-xs font-medium capitalize hidden sm:block
              ${step === s ? 'text-brand' : 'text-gray-400'}`}>
              {s === 'student' ? 'Student' : s === 'bottle' ? 'Chemical' : s === 'confirm' ? 'Confirm' : 'Done'}
            </span>
            {i < 3 && <div className="flex-1 h-px bg-gray-200 w-4" />}
          </div>
        ))}
      </div>

      {error && <div className="bg-red-50 text-red-600 px-4 py-3 rounded-lg text-sm">{error}</div>}

      {/* Step 1: Scan Student */}
      {step === 'student' && (
        <Card className="p-6">
          <h2 className="font-semibold text-lg mb-1">Step 1: Scan Student RFID Card</h2>
          <p className="text-gray-500 text-sm mb-6">
            Ask the student to place their RFID card on the reader, or enter the card UID manually.
          </p>
          <Input
            label="Student RFID Card UID"
            value={studentRfid}
            onChange={e => setStudentRfid(e.target.value.toUpperCase())}
            placeholder="e.g. A3F2B1C4"
            autoFocus
          />
          <div className="mt-4">
            <Button onClick={handleScanStudent} loading={loading} className="w-full" size="lg">
              Verify Student Card →
            </Button>
          </div>
        </Card>
      )}

      {/* Student Found */}
      {step !== 'student' && scanData.student && (
        <Card className="p-4 border-2 border-green-200 bg-green-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-green-500 text-white flex items-center justify-center font-bold">
              {scanData.student.name?.[0]}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{scanData.student.name}</p>
              <p className="text-sm text-gray-500">{scanData.student.rollNo} · {scanData.student.department}</p>
            </div>
            <Badge label="✓ Verified" severity="SUCCESS" />
          </div>
        </Card>
      )}

      {/* Step 2: Scan Bottle */}
      {step === 'bottle' && (
        <Card className="p-6">
          <h2 className="font-semibold text-lg mb-1">Step 2: Scan Chemical Bottle RFID</h2>
          <p className="text-gray-500 text-sm mb-6">
            Scan the RFID tag on the chemical bottle and enter the current weight from the load cell.
          </p>
          <div className="space-y-4">
            <Input
              label="Bottle RFID Tag"
              value={bottleRfid}
              onChange={e => setBottleRfid(e.target.value.toUpperCase())}
              placeholder="e.g. B4C3D2E1"
              autoFocus
            />
            <Input
              label="Initial Weight (grams)"
              type="number"
              value={weight}
              onChange={e => setWeight(e.target.value)}
              placeholder="e.g. 850"
            />
          </div>
          <div className="flex gap-3 mt-6">
            <Button variant="secondary" onClick={() => setStep('student')}>← Back</Button>
            <Button onClick={handleScanBottle} loading={loading} className="flex-1">
              Confirm & Record →
            </Button>
          </div>
        </Card>
      )}

      {/* Step 3: Confirm */}
      {step === 'confirm' && scanData.transaction && (
        <Card className="p-6">
          <h2 className="font-semibold text-lg mb-4 text-green-700">✅ Transaction Recorded!</h2>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Chemical</span>
              <span className="text-sm font-medium">{scanData.transaction?.bottle?.chemicalName}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Student</span>
              <span className="text-sm font-medium">{scanData.transaction?.student?.name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Initial Weight</span>
              <span className="text-sm font-medium">{weight} g</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-sm text-gray-500">Time</span>
              <span className="text-sm font-medium">{new Date().toLocaleTimeString()}</span>
            </div>
          </div>
          <Button onClick={reset} className="w-full" size="lg">
            Start New Scan Session
          </Button>
        </Card>
      )}
    </div>
  );
}