import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';

// ==========================================
// KONFIGURACJA SUPABASE
// ==========================================
const SUPABASE_URL = 'https://duppwwefhgwuooxzlvlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_qXeESnFAJ6swyYsZ-pq3Bg_7J_A4weC';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==========================================
// TYPY DANYCH
// ==========================================
type PaymentStatus = 'unpaid' | 'deposit' | 'paid' | 'overdue';
type JobStatus = 'in_progress' | 'completed';

interface Job {
  id: string;
  user_id: string;
  title: string;
  client_name: string;
  labor_hours: number;
  hourly_rate: number;
  materials_cost: number;
  extra_cost: number;
  travel_cost: number;
  margin_percent: number;
  price_net: number;
  price_gross: number;
  payment_status: PaymentStatus;
  deposit_paid: number;
  due_date: string;
  job_status: JobStatus;
  created_at?: string;
}

interface Expense {
  id: string;
  job_id: string;
  user_id: string;
  description: string;
  amount: number;
  category: string;
  created_at?: string;
}

// ==========================================
// FORMATOWANIE I POMOCNICY
// ==========================================
const formatPLN = (val: number) =>
  new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 }).format(Math.round(val)) + ' zł';

const formatDatePL = (isoDate: string) => {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
};

const getOverdueDays = (dueDate: string): number => {
  const due = new Date(dueDate);
  const now = new Date();
  due.setHours(0, 0, 0, 0);
  now.setHours(0, 0, 0, 0);
  const diff = Math.floor((now.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
};

// ==========================================
// GŁÓWNA APLIKACJA ZLEVO
// ==========================================
export default function App() {
  const [session, setSession] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Nawigacja i dane
  const [activeTab, setActiveTab] = useState<'dashboard' | 'jobs' | 'quote' | 'payments' | 'more'>('dashboard');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [appError, setAppError] = useState('');

  // Widok szczegółów zlecenia
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [jobFilter, setJobFilter] = useState<'all' | 'in_progress' | 'completed' | 'overdue'>('all');

  // Formularz wydatku
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expDesc, setExpDesc] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expCategory, setExpCategory] = useState('Materiały');
  const [expenseError, setExpenseError] = useState('');

  // Kalkulator wyceny
  const [qTitle, setQTitle] = useState('');
  const [qClient, setQClient] = useState('');
  const [qHours, setQHours] = useState('10');
  const [qRate, setQRate] = useState('120');
  const [qMaterials, setQMaterials] = useState('1500');
  const [qExtra, setQExtra] = useState('0');
  const [qTravel, setQTravel] = useState('150');
  const [qMargin, setQMargin] = useState('25');
  const [qVat, setQVat] = useState<'23' | '8' | '0'>('23');
  const [qDueDate, setQDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [quoteError, setQuoteError] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);

  // Modal przypomnienia o płatności
  const [reminderJob, setReminderJob] = useState<Job | null>(null);
  const [copiedToast, setCopiedToast] = useState(false);

  // 1. Sprawdzenie sesji logowania
  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data: { session }, error }) => {
        if (error) {
          setAuthError(error.message);
        }
        setSession(session);
        setAuthLoading(false);
      })
      .catch((err) => {
        setAuthError(err?.message || 'Błąd połączenia z uwierzytelnianiem.');
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 2. Pobranie danych z Supabase po zalogowaniu
  useEffect(() => {
    if (session?.user) {
      fetchAllData();
    }
  }, [session]);

  const fetchAllData = async () => {
    if (!session?.user) return;
    setLoadingData(true);
    setAppError('');

    const { data: jobsData, error: jobsErr } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });

    const { data: expData, error: expErr } = await supabase
      .from('expenses')
      .select('*')
      .order('created_at', { ascending: false });

    if (jobsErr) {
      setAppError(`Błąd odczytu zleceń: ${jobsErr.message}`);
      setLoadingData(false);
      return;
    }

    if (expErr) {
      setAppError(`Błąd odczytu wydatków: ${expErr.message}`);
    }

    if (jobsData) {
      if (jobsData.length === 0) {
        await seedDemoData(session.user.id);
      } else {
        setJobs(jobsData);
        setExpenses(expData || []);
      }
    }
    setLoadingData(false);
  };

  // Przykładowe zlecenia dla nowego konta
  const seedDemoData = async (userId: string) => {
    const today = new Date();
    const dPast = new Date(today);
    dPast.setDate(today.getDate() - 4);
    const dFuture1 = new Date(today);
    dFuture1.setDate(today.getDate() + 12);
    const dDone = new Date(today);
    dDone.setDate(today.getDate() - 10);

    const demoJobs = [
      {
        user_id: userId,
        title: 'Malowanie i panele — mieszkanie M3',
        client_name: 'Wspólnota Zielona',
        labor_hours: 35,
        hourly_rate: 120,
        materials_cost: 3370,
        extra_cost: 200,
        travel_cost: 150,
        margin_percent: 25,
        price_net: 9800,
        price_gross: 10584,
        payment_status: 'deposit',
        deposit_paid: 4000,
        due_date: dFuture1.toISOString().split('T')[0],
        job_status: 'in_progress',
      },
      {
        user_id: userId,
        title: 'Wymiana instalacji elektrycznej — lokal gastronomiczny',
        client_name: 'Bar Mazzo sp. z o.o.',
        labor_hours: 45,
        hourly_rate: 140,
        materials_cost: 5100,
        extra_cost: 300,
        travel_cost: 100,
        margin_percent: 20,
        price_net: 14200,
        price_gross: 17466,
        payment_status: 'overdue',
        deposit_paid: 0,
        due_date: dPast.toISOString().split('T')[0],
        job_status: 'in_progress',
      },
      {
        user_id: userId,
        title: 'Remont łazienki — ul. Polna 14',
        client_name: 'Kowalski Anna',
        labor_hours: 60,
        hourly_rate: 130,
        materials_cost: 6800,
        extra_cost: 400,
        travel_cost: 200,
        margin_percent: 22,
        price_net: 18750,
        price_gross: 20250,
        payment_status: 'paid',
        deposit_paid: 18750,
        due_date: dDone.toISOString().split('T')[0],
        job_status: 'completed',
      },
    ];

    const { data: insertedJobs, error: insErr } = await supabase.from('jobs').insert(demoJobs).select();
    if (insErr) {
      setAppError(`Nie udało się dodać przykładowych zleceń: ${insErr.message}`);
      return;
    }

    if (insertedJobs && insertedJobs.length >= 2) {
      const demoExpenses = [
        {
          job_id: insertedJobs[0].id,
          user_id: userId,
          description: 'Farby, grunt i panele podłogowe',
          amount: 3370,
          category: 'Materiały',
        },
        {
          job_id: insertedJobs[1].id,
          user_id: userId,
          description: 'Przewody YDYp, rozdzielnica i bezpieczniki',
          amount: 5500,
          category: 'Materiały',
        },
      ];
      await supabase.from('expenses').insert(demoExpenses);
    }
    await fetchAllData();
  };

  // Logowanie / Rejestracja
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!email || !password) {
      setAuthError('Podaj adres e-mail i hasło.');
      return;
    }
    const { error } =
      authMode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    if (error) {
      setAuthError(error.message);
    }
  };

  // Obliczenia kalkulatora wyceny
  const quoteCalc = useMemo(() => {
    const hours = parseFloat(qHours) || 0;
    const rate = parseFloat(qRate) || 0;
    const mat = parseFloat(qMaterials) || 0;
    const extra = parseFloat(qExtra) || 0;
    const travel = parseFloat(qTravel) || 0;
    const margin = parseFloat(qMargin) || 0;
    const vat = parseFloat(qVat) || 0;

    const baseCost = hours * rate + mat + extra + travel;
    const priceNet = Math.round(baseCost * (1 + margin / 100));
    const priceGross = Math.round(priceNet * (1 + vat / 100));
    const estimatedProfit = priceNet - (mat + extra + travel);

    return { baseCost, priceNet, priceGross, estimatedProfit };
  }, [qHours, qRate, qMaterials, qExtra, qTravel, qMargin, qVat]);

  // Zapis nowej wyceny jako zlecenia w Supabase (wywoływany bezpośrednio przez onClick)
  const handleCreateJobFromQuote = async () => {
    setQuoteError('');

    if (!session?.user) {
      setQuoteError('Brak aktywnej sesji użytkownika. Zaloguj się ponownie w zakładce Więcej.');
      return;
    }

    if (!qTitle.trim() || !qClient.trim()) {
      setQuoteError('Wpisz nazwę zlecenia oraz nazwę klienta przed zapisaniem.');
      return;
    }

    setSavingQuote(true);

    const newJob = {
      user_id: session.user.id,
      title: qTitle.trim(),
      client_name: qClient.trim(),
      labor_hours: parseFloat(qHours) || 0,
      hourly_rate: parseFloat(qRate) || 0,
      materials_cost: parseFloat(qMaterials) || 0,
      extra_cost: parseFloat(qExtra) || 0,
      travel_cost: parseFloat(qTravel) || 0,
      margin_percent: parseFloat(qMargin) || 0,
      price_net: quoteCalc.priceNet,
      price_gross: quoteCalc.priceGross,
      payment_status: 'unpaid',
      deposit_paid: 0,
      due_date: qDueDate || new Date().toISOString().split('T')[0],
      job_status: 'in_progress',
    };

    try {
      const { data, error } = await supabase.from('jobs').insert([newJob]).select();
      if (error) {
        setQuoteError(`Błąd zapisu w Supabase: ${error.message}`);
        setSavingQuote(false);
        return;
      }

      if (data && data[0]) {
        setJobs([data[0], ...jobs]);
        setQTitle('');
        setQClient('');
        setQuoteError('');
        setActiveTab('jobs');
      } else {
        setQuoteError('Zlecenie mogło nie zostać zwrócone przez bazę. Sprawdź tabelę jobs w Supabase.');
      }
    } catch (err: any) {
      setQuoteError(`Nieoczekiwany błąd zapisu: ${err?.message || 'spróbuj ponownie'}`);
    } finally {
      setSavingQuote(false);
    }
  };

  // Dodanie wydatku do zlecenia
  const handleAddExpense = async () => {
    setExpenseError('');
    if (!session?.user || !selectedJobId) {
      setExpenseError('Brak wybranego zlecenia lub sesji użytkownika.');
      return;
    }
    if (!expDesc.trim() || !expAmount) {
      setExpenseError('Podaj nazwę wydatku i kwotę.');
      return;
    }

    const newExp = {
      job_id: selectedJobId,
      user_id: session.user.id,
      description: expDesc.trim(),
      amount: parseFloat(expAmount) || 0,
      category: expCategory,
    };

    const { data, error } = await supabase.from('expenses').insert([newExp]).select();
    if (error) {
      setExpenseError(`Błąd zapisu wydatku: ${error.message}`);
      return;
    }

    if (data && data[0]) {
      setExpenses([data[0], ...expenses]);
      setExpDesc('');
      setExpAmount('');
      setShowExpenseModal(false);
    }
  };

  // Usunięcie wydatku
  const handleDeleteExpense = async (expenseId: string) => {
    const { error } = await supabase.from('expenses').delete().eq('id', expenseId);
    if (error) {
      setAppError(`Błąd usuwania wydatku: ${error.message}`);
      return;
    }
    setExpenses(expenses.filter((ex) => ex.id !== expenseId));
  };

  // Zmiana statusu płatności lub realizacji
  const handleUpdateJob = async (jobId: string, patch: Partial<Job>) => {
    const { data, error } = await supabase.from('jobs').update(patch).eq('id', jobId).select();
    if (error) {
      setAppError(`Błąd aktualizacji zlecenia: ${error.message}`);
      return;
    }
    if (data && data[0]) {
      setJobs(jobs.map((j) => (j.id === jobId ? data[0] : j)));
    }
  };

  // Wyliczenia KPI na pulpit
  const kpi = useMemo(() => {
    let netProfitPaid = 0;
    let awaitingPayment = 0;
    let overdueAmount = 0;

    jobs.forEach((job) => {
      const jobExp = expenses
        .filter((e) => e.job_id === job.id)
        .reduce((sum, e) => sum + Number(e.amount), 0);

      if (job.payment_status === 'paid') {
        netProfitPaid += Number(job.price_net) - jobExp;
      } else {
        const remaining = Math.max(0, Number(job.price_net) - Number(job.deposit_paid || 0));
        awaitingPayment += remaining;
        if (job.payment_status === 'overdue' || getOverdueDays(job.due_date) > 0) {
          overdueAmount += remaining;
        }
      }
    });

    return { netProfitPaid, awaitingPayment, overdueAmount };
  }, [jobs, expenses]);

  // ==========================================
  // EKRAN LOGOWANIA / REJESTRACJI
  // ==========================================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center text-slate-600 font-medium">
        Ładowanie ZLEVO...
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-100 flex flex-col">
        <header className="bg-[#0f172a] text-white px-5 py-5 flex items-center gap-3 shadow-md">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center font-bold text-slate-950 text-lg">
            Z
          </div>
          <div>
            <h1 className="font-bold text-lg tracking-wide">ZLEVO</h1>
            <p className="text-xs text-slate-400">Wyceny, zlecenia i finanse w jednym miejscu</p>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex rounded-xl bg-slate-100 p-1 mb-6">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  authMode === 'login' ? 'bg-[#0f172a] text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Logowanie
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition ${
                  authMode === 'register' ? 'bg-[#0f172a] text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Rejestracja
              </button>
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Adres e-mail</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jan@firma.pl"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Hasło (min. 6 znaków)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm transition shadow-sm"
              >
                {authMode === 'login' ? 'Zaloguj się do ZLEVO' : 'Utwórz darmowe konto'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  // ==========================================
  // WIDOK SZCZEGÓŁÓW ZLECENIA
  // ==========================================
  const selectedJob = jobs.find((j) => j.id === selectedJobId);
  if (selectedJob) {
    const jobExpenses = expenses.filter((e) => e.job_id === selectedJob.id);
    const totalExpenses = jobExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const netProfit = Number(selectedJob.price_net) - totalExpenses;

    return (
      <div className="min-h-screen bg-slate-100 pb-36">
        <header className="bg-[#0f172a] text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-slate-950">
              Z
            </div>
            <span className="font-bold tracking-wide">ZLEVO</span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedJobId(null)}
            className="px-3.5 py-1.5 rounded-full bg-slate-800 text-xs font-semibold text-slate-200"
          >
            ← Wróć
          </button>
        </header>

        <div className="bg-[#0f172a] text-white px-4 pb-6 pt-1 rounded-b-3xl shadow-sm">
          <p className="text-xs text-slate-400">{selectedJob.client_name}</p>
          <h2 className="text-lg font-bold mt-0.5 leading-snug">{selectedJob.title}</h2>
          <div className="flex items-center gap-3 mt-3">
            <StatusBadge job={selectedJob} />
            <span className="text-xs text-slate-300">
              Termin płatności: {formatDatePL(selectedJob.due_date)}
            </span>
          </div>
        </div>

        <main className="p-4 space-y-4 max-w-lg mx-auto">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5">
            <h3 className="font-bold text-slate-800 text-sm mb-2">Porównanie</h3>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cena netto</span>
              <span className="font-bold text-slate-900">{formatPLN(selectedJob.price_net)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Wydatki</span>
              <span className="font-semibold text-slate-800">{formatPLN(totalExpenses)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Wpłaty (zaliczki)</span>
              <span className="font-semibold text-slate-800">{formatPLN(selectedJob.deposit_paid || 0)}</span>
            </div>
            <div className="border-t border-slate-100 pt-2.5 flex justify-between text-base">
              <span className="font-semibold text-slate-700">Zysk na czysto</span>
              <span className={`font-bold ${netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatPLN(netProfit)}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 text-sm">Wydatki ({jobExpenses.length})</h3>
              <button
                type="button"
                onClick={() => {
                  setExpenseError('');
                  setShowExpenseModal(true);
                }}
                className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200"
              >
                + Dodaj wydatek
              </button>
            </div>

            {jobExpenses.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">Brak dodanych wydatków dla tego zlecenia.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {jobExpenses.map((exp) => (
                  <div key={exp.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{exp.description}</p>
                      <span className="text-[11px] text-slate-400">{exp.category}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">{formatPLN(exp.amount)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="text-xs font-semibold text-rose-500 hover:text-rose-700"
                      >
                        Usuń
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Płatność</h3>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'unpaid', label: 'Nieopłacone' },
                { key: 'deposit', label: 'Zaliczka' },
                { key: 'paid', label: 'Opłacone' },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() =>
                    handleUpdateJob(selectedJob.id, {
                      payment_status: st.key as PaymentStatus,
                      deposit_paid: st.key === 'paid' ? selectedJob.price_net : selectedJob.deposit_paid,
                    })
                  }
                  className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                    selectedJob.payment_status === st.key
                      ? 'bg-[#0f172a] text-white border-[#0f172a]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <h3 className="font-bold text-slate-800 text-sm mb-3">Etap prac</h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleUpdateJob(selectedJob.id, { job_status: 'in_progress' })}
                className={`py-2.5 rounded-xl text-xs font-bold border ${
                  selectedJob.job_status === 'in_progress'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                W trakcie
              </button>
              <button
                type="button"
                onClick={() => handleUpdateJob(selectedJob.id, { job_status: 'completed' })}
                className={`py-2.5 rounded-xl text-xs font-bold border ${
                  selectedJob.job_status === 'completed'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                Zakończone
              </button>
            </div>
          </div>
        </main>

        {showExpenseModal && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-slate-900">Nowy wydatek</h3>
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="text-slate-400 font-bold"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nazwa / opis</label>
                  <input
                    type="text"
                    value={expDesc}
                    onChange={(e) => setExpDesc(e.target.value)}
                    placeholder="np. Materiały budowlane"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Kwota (zł)</label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="500"
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Kategoria</label>
                    <select
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>Materiały</option>
                      <option>Paliwo / dojazd</option>
                      <option>Podwykonawca</option>
                      <option>Inne</option>
                    </select>
                  </div>
                </div>

                {expenseError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {expenseError}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAddExpense}
                  className="w-full py-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
                >
                  Zapisz wydatek w bazie
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==========================================
  // GŁÓWNE EKRANY (ZAKŁADKI)
  // ==========================================
  const filteredJobs = jobs.filter((job) => {
    if (jobFilter === 'in_progress') return job.job_status === 'in_progress';
    if (jobFilter === 'completed') return job.job_status === 'completed';
    if (jobFilter === 'overdue')
      return (
        job.payment_status !== 'paid' &&
        (job.payment_status === 'overdue' || getOverdueDays(job.due_date) > 0)
      );
    return true;
  });

  const unpaidJobs = jobs.filter((j) => j.payment_status !== 'paid');

  return (
    <div className="min-h-screen bg-slate-100 pb-36">
      <header className="bg-[#0f172a] text-white px-4 py-3.5 flex items-center justify-between sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center font-bold text-slate-950">
            Z
          </div>
          <span className="font-bold tracking-wide text-base">ZLEVO</span>
        </div>
        <span className="text-[11px] text-emerald-400 font-medium bg-emerald-950/60 px-2.5 py-1 rounded-full border border-emerald-800">
          ● Chmura aktywna
        </span>
      </header>

      <main className="p-4 max-w-lg mx-auto space-y-4">
        {loadingData && (
          <div className="text-center text-xs text-slate-500 py-2">Synchronizacja z Supabase...</div>
        )}

        {appError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {appError}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                <p className="text-[10px] font-semibold text-emerald-800 leading-tight">Zysk na czysto</p>
                <p className="text-sm font-extrabold text-emerald-700 mt-1.5">{formatPLN(kpi.netProfitPaid)}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3">
                <p className="text-[10px] font-semibold text-amber-800 leading-tight">Oczekuje na wpłatę</p>
                <p className="text-sm font-extrabold text-amber-700 mt-1.5">{formatPLN(kpi.awaitingPayment)}</p>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3">
                <p className="text-[10px] font-semibold text-rose-800 leading-tight">Po terminie</p>
                <p className="text-sm font-extrabold text-rose-700 mt-1.5">{formatPLN(kpi.overdueAmount)}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setQuoteError('');
                  setActiveTab('quote');
                }}
                className="py-3 rounded-xl bg-[#0f172a] text-white font-bold text-xs shadow-sm"
              >
                + Nowa wycena
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('jobs')}
                className="py-3 rounded-xl bg-white text-slate-800 font-bold text-xs border border-slate-200 shadow-sm"
              >
                + Dodaj wydatek
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-800 text-sm">Aktywne zlecenia</h2>
                <span className="text-xs text-slate-400">{jobs.length} pozycji</span>
              </div>

              {jobs.slice(0, 4).map((job) => {
                const jobExp = expenses
                  .filter((e) => e.job_id === job.id)
                  .reduce((s, e) => s + Number(e.amount), 0);
                const profit = Number(job.price_net) - jobExp;
                const pct = Math.min(100, Math.round((jobExp / Math.max(1, Number(job.price_net))) * 100));

                return (
                  <div
                    key={job.id}
                    onClick={() => setSelectedJobId(job.id)}
                    className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 active:scale-[0.99] transition cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm leading-snug">{job.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">{job.client_name}</p>
                      </div>
                      <StatusBadge job={job} />
                    </div>

                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                        <span>
                          Wydatki: {formatPLN(jobExp)} z {formatPLN(job.price_net)}
                        </span>
                        <span>{pct}% budżetu</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-xs font-bold text-emerald-700 mt-2">
                        Zysk na koncie: {formatPLN(profit)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'jobs' && (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'all', label: 'Wszystkie' },
                { id: 'in_progress', label: 'W trakcie' },
                { id: 'completed', label: 'Zakończone' },
                { id: 'overdue', label: 'Po terminie' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setJobFilter(f.id as any)}
                  className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                    jobFilter === f.id
                      ? 'bg-[#0f172a] text-white border-[#0f172a]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  onClick={() => setSelectedJobId(job.id)}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{job.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{job.client_name}</p>
                    </div>
                    <StatusBadge job={job} />
                  </div>
                  <div className="flex justify-between items-center mt-3 pt-2.5 border-t border-slate-100 text-xs">
                    <span className="text-slate-600">
                      Cena netto: <strong className="text-slate-900">{formatPLN(job.price_net)}</strong>
                    </span>
                    <span className="text-slate-400">Termin: {formatDatePL(job.due_date)}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === 'quote' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
              <h2 className="font-bold text-slate-900 text-base">Kalkulator wyceny</h2>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Nazwa zlecenia</label>
                <input
                  type="text"
                  value={qTitle}
                  onChange={(e) => {
                    setQTitle(e.target.value);
                    if (quoteError) setQuoteError('');
                  }}
                  placeholder="np. Montaż klimatyzacji — biuro"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Klient</label>
                <input
                  type="text"
                  value={qClient}
                  onChange={(e) => {
                    setQClient(e.target.value);
                    if (quoteError) setQuoteError('');
                  }}
                  placeholder="np. Jan Kowalski / Firma ABC"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Robocizna (godz.)</label>
                  <input
                    type="number"
                    value={qHours}
                    onChange={(e) => setQHours(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stawka (zł/h)</label>
                  <input
                    type="number"
                    value={qRate}
                    onChange={(e) => setQRate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Materiały (zł)</label>
                  <input
                    type="number"
                    value={qMaterials}
                    onChange={(e) => setQMaterials(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Dojazd (zł)</label>
                  <input
                    type="number"
                    value={qTravel}
                    onChange={(e) => setQTravel(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Inne (zł)</label>
                  <input
                    type="number"
                    value={qExtra}
                    onChange={(e) => setQExtra(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Marża (%)</label>
                  <input
                    type="number"
                    value={qMargin}
                    onChange={(e) => setQMargin(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stawka VAT</label>
                  <select
                    value={qVat}
                    onChange={(e) => setQVat(e.target.value as any)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="23">23%</option>
                    <option value="8">8%</option>
                    <option value="0">0% / zw.</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Termin płatności</label>
                  <input
                    type="date"
                    value={qDueDate}
                    onChange={(e) => setQDueDate(e.target.value)}
                    className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#0f172a] text-white rounded-2xl p-4 space-y-2">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Koszt bazowy:</span>
                <span>{formatPLN(quoteCalc.baseCost)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-300">Cena dla klienta (netto):</span>
                <span className="font-bold text-lg text-emerald-400">{formatPLN(quoteCalc.priceNet)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span>Cena brutto (z VAT {qVat}%):</span>
                <span className="font-semibold">{formatPLN(quoteCalc.priceGross)}</span>
              </div>

              {quoteError && (
                <div className="p-3 mt-2 rounded-xl bg-rose-950/90 border border-rose-500/60 text-rose-200 text-xs font-medium">
                  {quoteError}
                </div>
              )}

              <button
                type="button"
                disabled={savingQuote}
                onClick={handleCreateJobFromQuote}
                className="w-full mt-3 py-3.5 rounded-xl bg-emerald-500 active:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-sm"
              >
                {savingQuote ? 'Zapisywanie w bazie...' : 'Zapisz jako nowe zlecenie'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="space-y-3">
            <h2 className="font-bold text-slate-800 text-sm">Oczekujące płatności ({unpaidJobs.length})</h2>
            {unpaidJobs.map((job) => {
              const overdue = getOverdueDays(job.due_date);
              const toPay = Math.max(0, Number(job.price_net) - Number(job.deposit_paid || 0));

              return (
                <div
                  key={job.id}
                  className={`rounded-2xl p-4 border shadow-sm space-y-3 ${
                    overdue > 0 || job.payment_status === 'overdue'
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{job.title}</h3>
                      <p className="text-xs text-slate-500">{job.client_name}</p>
                    </div>
                    <StatusBadge job={job} />
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-600">
                      Do zapłaty: <strong className="text-slate-900 text-sm">{formatPLN(toPay)}</strong>
                    </span>
                    {overdue > 0 && (
                      <span className="font-bold text-rose-600">{overdue} dni po terminie</span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReminderJob(job)}
                    className="w-full py-2.5 rounded-xl bg-[#0f172a] text-white font-bold text-xs"
                  >
                    Przypomnij o płatności
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'more' && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base">Konto ZLEVO</h2>
              <p className="text-xs text-slate-500 mt-0.5">Zalogowano jako: {session.user.email}</p>
            </div>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="w-full py-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-sm"
            >
              Wyloguj się
            </button>
          </div>
        )}
      </main>

      {reminderJob && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-slate-900">Wiadomość do klienta</h3>
              <button
                type="button"
                onClick={() => setReminderJob(null)}
                className="text-slate-400 font-bold"
              >
                ✕
              </button>
            </div>

            {(() => {
              const overdue = getOverdueDays(reminderJob.due_date);
              const toPay = Math.max(0, Number(reminderJob.price_net) - Number(reminderJob.deposit_paid || 0));
              const msg = `Dzień dobry, przypominamy o płatności za zlecenie „${reminderJob.title}” — kwota ${formatPLN(
                toPay
              )}${
                overdue > 0
                  ? `, termin minął ${overdue} dni temu (${formatDatePL(reminderJob.due_date)})`
                  : `, termin płatności: ${formatDatePL(reminderJob.due_date)}`
              }. Prosimy o przelew na dotychczasowy numer konta. Pozdrawiamy, ZLEVO.`;

              return (
                <>
                  <div className="p-3.5 rounded-xl bg-slate-100 text-xs text-slate-700 leading-relaxed">
                    {msg}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(msg);
                      setCopiedToast(true);
                      setTimeout(() => setCopiedToast(false), 2000);
                    }}
                    className="w-full py-3 rounded-xl bg-[#0f172a] text-white font-bold text-sm"
                  >
                    {copiedToast ? '✓ Skopiowano do schowka!' : 'Kopiuj wiadomość'}
                  </button>
                  <p className="text-[11px] text-center text-slate-400">
                    Wiadomość możesz wkleić do SMS-a lub e-maila.
                  </p>
                </>
              );
            })()}
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 px-2 py-2 flex justify-around z-30">
        {[
          { id: 'dashboard', label: 'Pulpit', icon: '🏠' },
          { id: 'jobs', label: 'Zlecenia', icon: '📋' },
          { id: 'quote', label: 'Wycena', icon: '➕' },
          { id: 'payments', label: 'Płatności', icon: '💰' },
          { id: 'more', label: 'Więcej', icon: '⚙️' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-bold transition ${
              activeTab === tab.id ? 'text-emerald-600' : 'text-slate-400'
            }`}
          >
            <span className="text-base">{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

// ==========================================
// KOMPONENT ODZNAKI STATUSU
// ==========================================
function StatusBadge({ job }: { job: Job }) {
  const overdue = getOverdueDays(job.due_date);

  if (job.payment_status === 'paid') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 whitespace-nowrap">
        Opłacone
      </span>
    );
  }
  if (job.payment_status === 'overdue' || overdue > 0) {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700 text-center leading-tight">
        Po terminie ({overdue > 0 ? overdue : 4} dni)
      </span>
    );
  }
  if (job.payment_status === 'deposit') {
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-sky-100 text-sky-700 whitespace-nowrap">
        Zaliczka
      </span>
    );
  }
  return (
    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 whitespace-nowrap">
      Nieopłacone
    </span>
  );
}
