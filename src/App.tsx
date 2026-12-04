import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';

// ==========================================
// KONFIGURACJA SUPABASE
// ==========================================
const SUPABASE_URL = 'https://duppwwefhgwuooxzlvlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_qXeESnFAJ6swyYsZ-pq3Bg_7J_A4weC';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==========================================
// BAZA STAWEK RYNKOWYCH 2026 (PL)
// ==========================================
type WorkUnit = 'm²' | 'mb' | 'szt.' | 'godz.';

interface MarketRateItem {
  id: string;
  keywords: string[];
  name: string;
  unit: WorkUnit;
  laborMin: number;
  laborMax: number;
  laborRec: number;
  withMatMin: number;
  withMatMax: number;
  withMatRec: number;
  note: string;
}

const MARKET_RATES_2026: MarketRateItem[] = [
  {
    id: 'gk-sciana',
    keywords: ['karton', 'gips', 'gk', 'g-k', 'scianka', 'ścianka', 'zabudowa', 'regips'],
    name: 'Zabudowa z płyt G-K (ścianka działowa / stelaż)',
    unit: 'm²',
    laborMin: 65,
    laborMax: 105,
    laborRec: 85,
    withMatMin: 120,
    withMatMax: 185,
    withMatRec: 150,
    note: 'Bez szpachlowania na gotowo. Przy skosach poddasza dolicz +20%.',
  },
  {
    id: 'gk-sufit',
    keywords: ['sufit', 'podwieszany', 'karton', 'gips', 'gk', 'g-k'],
    name: 'Sufit podwieszany G-K na stelażu krzyżowym',
    unit: 'm²',
    laborMin: 80,
    laborMax: 130,
    laborRec: 105,
    withMatMin: 145,
    withMatMax: 220,
    withMatRec: 180,
    note: 'Cena bazowa za sufit jednopoziomowy; zabudowy LED liczone dodatkowo w mb.',
  },
  {
    id: 'gladz',
    keywords: ['gladz', 'gładź', 'szpachlowanie', 'szlifowanie', 'sciany', 'ściany'],
    name: 'Gładź gipsowa (2x szpachlowanie + szlifowanie bezpyłowe)',
    unit: 'm²',
    laborMin: 38,
    laborMax: 65,
    laborRec: 50,
    withMatMin: 50,
    withMatMax: 85,
    withMatRec: 65,
    note: 'Standard Q3 pod malowanie. Gruntowanie dolicz osobno lub +6 zł/m².',
  },
  {
    id: 'malowanie',
    keywords: ['malowanie', 'farba', 'gruntowanie', 'scian', 'ścian', 'sufitow'],
    name: 'Gruntowanie + dwukrotne malowanie ścian/sufitów',
    unit: 'm²',
    laborMin: 18,
    laborMax: 32,
    laborRec: 24,
    withMatMin: 28,
    withMatMax: 48,
    withMatRec: 36,
    note: 'Przy ciemnych kolorach lub trudnym kryciu dodaj +15% na trzecią warstwę.',
  },
  {
    id: 'plytki',
    keywords: ['plytki', 'płytki', 'glazura', 'gres', 'terakota', 'lazienka', 'łazienka'],
    name: 'Układanie płytek / gresu (standard 60x60)',
    unit: 'm²',
    laborMin: 110,
    laborMax: 180,
    laborRec: 140,
    withMatMin: 150,
    withMatMax: 240,
    withMatRec: 190,
    note: 'Wielki format (120x60+) to zwykle 170–240 zł/m². Szlifowanie 45° osobno w mb.',
  },
  {
    id: 'szlif45',
    keywords: ['45', 'fazowanie', 'naroznik', 'narożnik', 'plytki', 'płytki', 'gerung'],
    name: 'Szlifowanie krawędzi płytek pod kątem 45° (gerung)',
    unit: 'mb',
    laborMin: 55,
    laborMax: 95,
    laborRec: 75,
    withMatMin: 60,
    withMatMax: 100,
    withMatRec: 80,
    note: 'Liczone za każdy metr bieżący obrabianej krawędzi.',
  },
  {
    id: 'panele',
    keywords: ['panele', 'podloga', 'podłoga', 'winylowe', 'laminowane', 'deska'],
    name: 'Układanie paneli podłogowych / winylowych + podkład',
    unit: 'm²',
    laborMin: 32,
    laborMax: 55,
    laborRec: 42,
    withMatMin: 45,
    withMatMax: 75,
    withMatRec: 58,
    note: 'Jodełka lub klejenie winylu: 65–95 zł/m².',
  },
  {
    id: 'listwy',
    keywords: ['listwy', 'przypodlogowe', 'przypodłogowe', 'cokol', 'mdf'],
    name: 'Montaż listew przypodłogowych (MDF / poliuretan)',
    unit: 'mb',
    laborMin: 18,
    laborMax: 32,
    laborRec: 25,
    withMatMin: 25,
    withMatMax: 42,
    withMatRec: 32,
    note: 'Wraz z docinaniem narożników i akrylowaniem przy ścianie.',
  },
  {
    id: 'elektryka',
    keywords: ['elektryka', 'punkt', 'gniazdko', 'wlacznik', 'włącznik', 'przewod', 'przewód', 'instalacja'],
    name: 'Wykonanie punktu elektrycznego (bruzdowanie + przewód + puszka)',
    unit: 'szt.',
    laborMin: 85,
    laborMax: 145,
    laborRec: 110,
    withMatMin: 130,
    withMatMax: 210,
    withMatRec: 165,
    note: 'W żelbecie dolicz +25–35 zł/pkt. Biały montaż (osprzęt) ok. 20–30 zł/szt.',
  },
  {
    id: 'hydraulika',
    keywords: ['hydraulika', 'woda', 'kanalizacja', 'rury', 'punkt', 'grzejnik', 'odplyw'],
    name: 'Punkt wodno-kanalizacyjny (podejście PEX/PP + odpływ)',
    unit: 'szt.',
    laborMin: 220,
    laborMax: 380,
    laborRec: 290,
    withMatMin: 320,
    withMatMax: 520,
    withMatRec: 410,
    note: 'Stelaż podtynkowy WC osobno ok. 350–500 zł/szt. (robocizna).',
  },
  {
    id: 'tynki',
    keywords: ['tynk', 'tynki', 'maszynowy', 'gipsowy', 'cementowo', 'wapienny'],
    name: 'Tynki maszynowe gipsowe lub cementowo-wapienne',
    unit: 'm²',
    laborMin: 32,
    laborMax: 50,
    laborRec: 40,
    withMatMin: 58,
    withMatMax: 85,
    withMatRec: 70,
    note: 'Cena z narożnikami i zabezpieczeniem okien.',
  },
  {
    id: 'elewacja',
    keywords: ['elewacja', 'ocieplenie', 'styropian', 'fasada', 'klej', 'siatka'],
    name: 'Ocieplenie budynku styropianem (klej + siatka + tynk)',
    unit: 'm²',
    laborMin: 95,
    laborMax: 150,
    laborRec: 120,
    withMatMin: 185,
    withMatMax: 270,
    withMatRec: 225,
    note: 'Bez kosztu wynajmu rusztowania, jeśli budynek wymaga powyżej 1 kondygnacji.',
  },
  {
    id: 'kostka',
    keywords: ['kostka', 'bruk', 'brukowa', 'podjazd', 'chodnik', 'krawężnik'],
    name: 'Układanie kostki brukowej (z korytowaniem i podbudową)',
    unit: 'm²',
    laborMin: 85,
    laborMax: 140,
    laborRec: 110,
    withMatMin: 190,
    withMatMax: 290,
    withMatRec: 235,
    note: 'Krawężniki i obrzeża liczone osobno ok. 35–55 zł/mb.',
  },
  {
    id: 'rozbiorka',
    keywords: ['wyburzenie', 'rozbiorka', 'rozbiórka', 'skuwanie', 'gruz', 'demontaz', 'demontaż'],
    name: 'Skuwanie starych płytek / tynków z wyniesieniem gruzu',
    unit: 'm²',
    laborMin: 35,
    laborMax: 65,
    laborRec: 48,
    withMatMin: 45,
    withMatMax: 80,
    withMatRec: 60,
    note: 'Kontener na gruz dolicz w kosztach dodatkowych zlecenia.',
  },
];

// ==========================================
// TYPY DANYCH
// ==========================================
type PaymentStatus = 'unpaid' | 'deposit' | 'paid' | 'overdue';
type JobStatus = 'in_progress' | 'completed';

interface QuoteLineItem {
  id: string;
  name: string;
  unit: WorkUnit;
  quantity: string;
  unitPrice: string;
  includesMaterial: boolean;
}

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

const normalizePL = (txt: string) =>
  txt
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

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

  // ==========================================
  // STAN KALKULATORA WYCENY (POZYCJE + ASYSTENT RYNKOWY)
  // ==========================================
  const [qTitle, setQTitle] = useState('');
  const [qClient, setQClient] = useState('');
  const [marketSearch, setMarketSearch] = useState('');
  const [rateType, setRateType] = useState<'labor' | 'with_mat'>('labor');

  const [quoteItems, setQuoteItems] = useState<QuoteLineItem[]>([
    {
      id: 'item-1',
      name: 'Zabudowa z płyt G-K (ścianka działowa)',
      unit: 'm²',
      quantity: '30',
      unitPrice: '85',
      includesMaterial: false,
    },
  ]);

  const [qMaterials, setQMaterials] = useState('0');
  const [qTravel, setQTravel] = useState('150');
  const [qExtra, setQExtra] = useState('0');
  const [qMargin, setQMargin] = useState('0');
  const [qVat, setQVat] = useState<'8' | '23' | '0'>('8');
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
        if (error) setAuthError(error.message);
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

  // 2. Pobranie danych z Supabase po zalogowaniu (bez sztucznych zleceń demo)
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

    setJobs(jobsData || []);
    setExpenses(expData || []);
    setLoadingData(false);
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

    if (error) setAuthError(error.message);
  };

  // Filtrowanie podpowiedzi stawek rynkowych
  const matchingMarketRates = useMemo(() => {
    const q = normalizePL(marketSearch.trim());
    if (!q) return MARKET_RATES_2026.slice(0, 4);
    return MARKET_RATES_2026.filter(
      (item) =>
        normalizePL(item.name).includes(q) ||
        item.keywords.some((kw) => normalizePL(kw).includes(q) || q.includes(normalizePL(kw)))
    );
  }, [marketSearch]);

  // Dodanie pozycji z rekomendacji rynkowej
  const handleApplyMarketRate = (rateItem: MarketRateItem) => {
    const chosenPrice = rateType === 'labor' ? rateItem.laborRec : rateItem.withMatRec;
    const newItem: QuoteLineItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: rateItem.name,
      unit: rateItem.unit,
      quantity: '20',
      unitPrice: String(chosenPrice),
      includesMaterial: rateType === 'with_mat',
    };

    // Jeśli jedyna pozycja jest jeszcze nietknięta/pusta, podmień ją, w przeciwnym razie dopisz kolejną
    if (quoteItems.length === 1 && !quoteItems[0].name.trim()) {
      setQuoteItems([newItem]);
    } else {
      setQuoteItems([...quoteItems, newItem]);
    }

    if (!qTitle.trim()) {
      setQTitle(rateItem.name.split('(')[0].trim());
    }
  };

  const handleAddEmptyItem = () => {
    setQuoteItems([
      ...quoteItems,
      {
        id: `item-${Date.now()}`,
        name: '',
        unit: 'm²',
        quantity: '10',
        unitPrice: '50',
        includesMaterial: false,
      },
    ]);
  };

  const handleUpdateQuoteItem = (id: string, patch: Partial<QuoteLineItem>) => {
    setQuoteItems(quoteItems.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleRemoveQuoteItem = (id: string) => {
    if (quoteItems.length <= 1) return;
    setQuoteItems(quoteItems.filter((it) => it.id !== id));
  };

  // Obliczenia kalkulatora wyceny
  const quoteCalc = useMemo(() => {
    const itemsTotal = quoteItems.reduce((sum, it) => {
      const qty = parseFloat(it.quantity) || 0;
      const price = parseFloat(it.unitPrice) || 0;
      return sum + qty * price;
    }, 0);

    const totalQuantity = quoteItems.reduce((sum, it) => sum + (parseFloat(it.quantity) || 0), 0);
    const matCost = parseFloat(qMaterials) || 0;
    const travelCost = parseFloat(qTravel) || 0;
    const extraCost = parseFloat(qExtra) || 0;
    const margin = parseFloat(qMargin) || 0;
    const vat = parseFloat(qVat) || 0;

    // Koszty własne wykonawcy (materiały kupowane przez Ciebie + paliwo + pomocnik/sprzęt)
    const ownCosts = matCost + travelCost + extraCost;

    // Wartość pozycji + ewentualne materiały doliczane klientowi + narzut %
    const subtotalBeforeMargin = itemsTotal + matCost + travelCost + extraCost;
    const priceNet = Math.round(subtotalBeforeMargin * (1 + margin / 100));
    const priceGross = Math.round(priceNet * (1 + vat / 100));

    // Czysty zarobek wykonawcy po odjęciu kosztów materiałów, dojazdu i ekstra wydatków
    const netEarnings = priceNet - ownCosts;
    const earningsPerUnit = totalQuantity > 0 ? Math.round(netEarnings / totalQuantity) : 0;

    return {
      itemsTotal,
      ownCosts,
      priceNet,
      priceGross,
      netEarnings,
      earningsPerUnit,
      totalQuantity,
    };
  }, [quoteItems, qMaterials, qTravel, qExtra, qMargin, qVat]);

  // Zapis nowej wyceny jako zlecenia w Supabase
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

    // Zbudowanie krótkiego podsumowania pozycji kosztorysowych do tytułu, żeby nic nie zginęło w bazie
    const validItems = quoteItems.filter((it) => it.name.trim() && (parseFloat(it.quantity) || 0) > 0);
    const scopeSummary = validItems
      .map((it) => `${it.name.trim()} (${it.quantity} ${it.unit} × ${it.unitPrice} zł)`)
      .join(' + ');

    const fullTitle =
      scopeSummary && !qTitle.includes('×')
        ? `${qTitle.trim()} [${scopeSummary}]`
        : qTitle.trim();

    const firstItem = validItems[0];
    const firstQty = firstItem ? parseFloat(firstItem.quantity) || 0 : 0;
    const firstPrice = firstItem ? parseFloat(firstItem.unitPrice) || 0 : 0;

    setSavingQuote(true);

    const newJob = {
      user_id: session.user.id,
      title: fullTitle,
      client_name: qClient.trim(),
      labor_hours: firstQty,
      hourly_rate: firstPrice,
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
        setQMaterials('0');
        setQExtra('0');
        setQuoteError('');
        setActiveTab('jobs');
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

  // Usunięcie całego zlecenia
  const handleDeleteJob = async (jobId: string) => {
    await supabase.from('expenses').delete().eq('job_id', jobId);
    const { error } = await supabase.from('jobs').delete().eq('id', jobId);
    if (error) {
      setAppError(`Błąd usuwania zlecenia: ${error.message}`);
      return;
    }
    setExpenses(expenses.filter((ex) => ex.job_id !== jobId));
    setJobs(jobs.filter((j) => j.id !== jobId));
    setSelectedJobId(null);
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
            <p className="text-xs text-slate-400">Wyceny, zlecenia i finanse dla fachowców</p>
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
    const plannedCosts =
      Number(selectedJob.materials_cost || 0) +
      Number(selectedJob.travel_cost || 0) +
      Number(selectedJob.extra_cost || 0);
    const effectiveCosts = totalExpenses > 0 ? totalExpenses : plannedCosts;
    const netProfit = Number(selectedJob.price_net) - effectiveCosts;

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
          <h2 className="text-base font-bold mt-0.5 leading-snug">{selectedJob.title}</h2>
          <div className="flex items-center gap-3 mt-3">
            <StatusBadge job={selectedJob} />
            <span className="text-xs text-slate-300">
              Termin płatności: {formatDatePL(selectedJob.due_date)}
            </span>
          </div>
        </div>

        <main className="p-4 space-y-4 max-w-lg mx-auto">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-2.5">
            <h3 className="font-bold text-slate-800 text-sm mb-2">Rozliczenie zlecenia</h3>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cena dla klienta (netto)</span>
              <span className="font-bold text-slate-900">{formatPLN(selectedJob.price_net)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Cena brutto</span>
              <span className="font-semibold text-slate-700">{formatPLN(selectedJob.price_gross)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">
                {totalExpenses > 0 ? 'Wydatki z paragonów' : 'Koszty z wyceny (materiały/dojazd)'}
              </span>
              <span className="font-semibold text-slate-800">{formatPLN(effectiveCosts)}</span>
            </div>
            <div className="border-t border-slate-100 pt-2.5 flex justify-between text-base">
              <span className="font-semibold text-slate-700">Twój zysk na czysto</span>
              <span className={`font-bold ${netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {formatPLN(netProfit)}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 text-sm">Wydatki rzeczywiste ({jobExpenses.length})</h3>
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
              <p className="text-xs text-slate-400 py-3 text-center">
                Brak wpisanych paragonów — możesz je dodawać w trakcie roboty.
              </p>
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
            <h3 className="font-bold text-slate-800 text-sm mb-3">Status płatności</h3>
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

          <button
            type="button"
            onClick={() => handleDeleteJob(selectedJob.id)}
            className="w-full py-3 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs"
          >
            Usuń to zlecenie
          </button>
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
                    placeholder="np. Płyty G-K, profile UD/CD, wkręty"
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
                className="py-3.5 rounded-xl bg-[#0f172a] text-white font-bold text-xs shadow-sm"
              >
                + Nowa wycena (m² / szt.)
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('jobs')}
                className="py-3.5 rounded-xl bg-white text-slate-800 font-bold text-xs border border-slate-200 shadow-sm"
              >
                Lista zleceń ({jobs.length})
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-slate-800 text-sm">Twoje zlecenia</h2>
                <span className="text-xs text-slate-400">{jobs.length} pozycji</span>
              </div>

              {jobs.length === 0 ? (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
                  <p className="text-sm font-bold text-slate-800">Brak zapisanych zleceń</p>
                  <p className="text-xs text-slate-500">
                    Zrób pierwszą wycenę w zakładce Wycena — podpowiemy średnie stawki rynkowe za m², mb lub szt.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quote')}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                  >
                    Przejdź do wyceny →
                  </button>
                </div>
              ) : (
                jobs.slice(0, 5).map((job) => {
                  const jobExp = expenses
                    .filter((e) => e.job_id === job.id)
                    .reduce((s, e) => s + Number(e.amount), 0);
                  const plannedCosts =
                    Number(job.materials_cost || 0) +
                    Number(job.travel_cost || 0) +
                    Number(job.extra_cost || 0);
                  const costs = jobExp > 0 ? jobExp : plannedCosts;
                  const profit = Number(job.price_net) - costs;
                  const pct = Math.min(100, Math.round((costs / Math.max(1, Number(job.price_net))) * 100));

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
                            Koszty: {formatPLN(costs)} z {formatPLN(job.price_net)}
                          </span>
                          <span>{pct}% budżetu</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-xs font-bold text-emerald-700 mt-2">
                          Zysk na czysto: {formatPLN(profit)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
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

            {filteredJobs.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center text-xs text-slate-500">
                Brak zleceń w tej zakładce.
              </div>
            ) : (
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
            )}
          </>
        )}

        {activeTab === 'quote' && (
          <div className="space-y-4">
            {/* BLOK 1: PODPOWIEDŹ STAWEK RYNKOWYCH 2026 */}
            <div className="bg-[#0f172a] text-white rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-400">
                    Baza stawek rynkowych 2026
                  </span>
                  <h2 className="font-bold text-sm mt-0.5">Sprawdź średnią cenę rynkową</h2>
                </div>
                <div className="flex rounded-lg bg-slate-800 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRateType('labor')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      rateType === 'labor' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    Robocizna
                  </button>
                  <button
                    type="button"
                    onClick={() => setRateType('with_mat')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      rateType === 'with_mat' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300'
                    }`}
                  >
                    Z materiałem
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={marketSearch}
                onChange={(e) => setMarketSearch(e.target.value)}
                placeholder="Wpisz robotę: np. karton gips, gładź, płytki, malowanie, panele..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800/90 border border-slate-700 text-white placeholder-slate-400 text-xs focus:outline-none focus:border-emerald-400"
              />

              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                {matchingMarketRates.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    Brak gotowej pozycji dla tej frazy — wpisz stawkę ręcznie poniżej w kosztorysie.
                  </p>
                ) : (
                  matchingMarketRates.map((item) => {
                    const min = rateType === 'labor' ? item.laborMin : item.withMatMin;
                    const max = rateType === 'labor' ? item.laborMax : item.withMatMax;
                    const rec = rateType === 'labor' ? item.laborRec : item.withMatRec;

                    return (
                      <div
                        key={item.id}
                        className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80 flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <p className="text-xs font-bold text-white leading-snug">{item.name}</p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span className="text-slate-300">
                              Rynek: <strong>{min}–{max} zł/{item.unit}</strong>
                            </span>
                            <span className="text-emerald-400 font-bold">
                              Rekomendacja: {rec} zł/{item.unit}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-tight">{item.note}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleApplyMarketRate(item)}
                          className="shrink-0 px-3 py-2 rounded-xl bg-emerald-500 active:bg-emerald-600 text-slate-950 font-bold text-xs"
                        >
                          + Wstaw
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* BLOK 2: DANE ZLECENIA I POZYCJE KOSZTORYSOWE */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
              <h3 className="font-bold text-slate-900 text-sm">Dane zlecenia</h3>
              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Nazwa zlecenia</label>
                  <input
                    type="text"
                    value={qTitle}
                    onChange={(e) => {
                      setQTitle(e.target.value);
                      if (quoteError) setQuoteError('');
                    }}
                    placeholder="np. Zabudowa poddasza G-K + gładź"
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
                    placeholder="np. Marek Nowak / ul. Lipowa"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">Pozycje robót ({quoteItems.length})</h3>
                  <button
                    type="button"
                    onClick={handleAddEmptyItem}
                    className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200"
                  >
                    + Dodaj pozycję
                  </button>
                </div>

                {quoteItems.map((item, idx) => {
                  const rowSum = (parseFloat(item.quantity) || 0) * (parseFloat(item.unitPrice) || 0);
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-500">Pozycja #{idx + 1}</span>
                        {quoteItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveQuoteItem(item.id)}
                            className="text-xs font-semibold text-rose-600"
                          >
                            Usuń
                          </button>
                        )}
                      </div>

                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => handleUpdateQuoteItem(item.id, { name: e.target.value })}
                        placeholder="Nazwa roboty (np. Ścianka G-K)"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Ilość</label>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleUpdateQuoteItem(item.id, { quantity: e.target.value })}
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Jednostka</label>
                          <select
                            value={item.unit}
                            onChange={(e) =>
                              handleUpdateQuoteItem(item.id, { unit: e.target.value as WorkUnit })
                            }
                            className="w-full px-2 py-2 rounded-lg bg-white border border-slate-300 text-sm"
                          >
                            <option value="m²">m²</option>
                            <option value="mb">mb</option>
                            <option value="szt.">szt.</option>
                            <option value="godz.">godz.</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Stawka (zł/{item.unit})
                          </label>
                          <input
                            type="number"
                            value={item.unitPrice}
                            onChange={(e) => handleUpdateQuoteItem(item.id, { unitPrice: e.target.value })}
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-sm font-bold"
                          />
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-xs pt-1">
                        <span className="text-slate-500">
                          {item.includesMaterial ? 'Stawka z materiałem' : 'Sama robocizna'}
                        </span>
                        <span className="font-bold text-slate-900">Wartość: {formatPLN(rowSum)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* BLOK 3: DODATKOWE KOSZTY I VAT */}
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <h3 className="font-bold text-slate-900 text-sm">Materiały, dojazd i rozliczenie</h3>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Materiały (zł)
                    </label>
                    <input
                      type="number"
                      value={qMaterials}
                      onChange={(e) => setQMaterials(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Dojazd (zł)</label>
                    <input
                      type="number"
                      value={qTravel}
                      onChange={(e) => setQTravel(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Pomocnik/inne
                    </label>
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
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Narzut (%)</label>
                    <input
                      type="number"
                      value={qMargin}
                      onChange={(e) => setQMargin(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Stawka VAT</label>
                    <select
                      value={qVat}
                      onChange={(e) => setQVat(e.target.value as any)}
                      className="w-full px-2 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="8">8% (mieszkaniówka)</option>
                      <option value="23">23% (firma)</option>
                      <option value="0">0% / zw.</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Termin płatności
                    </label>
                    <input
                      type="date"
                      value={qDueDate}
                      onChange={(e) => setQDueDate(e.target.value)}
                      className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* BLOK 4: PODSUMOWANIE ZAROBKU I ZAPIS */}
            <div className="bg-[#0f172a] text-white rounded-2xl p-4 space-y-2.5">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Wartość robót z pozycji:</span>
                <span>{formatPLN(quoteCalc.itemsTotal)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-400">
                <span>Koszty własne (materiały / dojazd / pomocnik):</span>
                <span>{formatPLN(quoteCalc.ownCosts)}</span>
              </div>

              <div className="border-t border-slate-800 pt-2 flex justify-between items-center">
                <span className="text-xs text-slate-300">Cena dla klienta (netto):</span>
                <span className="font-bold text-lg text-white">{formatPLN(quoteCalc.priceNet)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span>Cena brutto (z VAT {qVat}%):</span>
                <span className="font-semibold">{formatPLN(quoteCalc.priceGross)}</span>
              </div>

              <div className="p-3 rounded-xl bg-emerald-950/70 border border-emerald-700/60 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold text-emerald-300">Twój zarobek na czysto</p>
                  {quoteCalc.totalQuantity > 0 && (
                    <p className="text-[10px] text-emerald-400/80">
                      Średnio {formatPLN(quoteCalc.earningsPerUnit)} na 1 jednostkę roboty
                    </p>
                  )}
                </div>
                <span className="text-lg font-extrabold text-emerald-400">
                  {formatPLN(quoteCalc.netEarnings)}
                </span>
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
                className="w-full mt-2 py-3.5 rounded-xl bg-emerald-500 active:bg-emerald-600 disabled:opacity-60 text-slate-950 font-bold text-sm"
              >
                {savingQuote ? 'Zapisywanie zlecenia...' : 'Zapisz wycenę jako zlecenie'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'payments' && (
          <div className="space-y-3">
            <h2 className="font-bold text-slate-800 text-sm">Oczekujące płatności ({unpaidJobs.length})</h2>
            {unpaidJobs.length === 0 ? (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center text-xs text-slate-500">
                Wszystkie zlecenia są opłacone lub nie masz jeszcze nieopłaconych zleceń.
              </div>
            ) : (
              unpaidJobs.map((job) => {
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
              })
            )}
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
              }. Prosimy o przelew na dotychczasowy numer konta. Pozdrawiamy.`;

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
