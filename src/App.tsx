import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams, useNavigate } from 'react-router-dom';
import { useLoans } from './hooks/useLoans';
import { usePayments } from './hooks/usePayments';
import { useCobros } from './hooks/useCobros';
import Header from './components/layout/Header';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Loans from './pages/Loans';
import CobrosList from './pages/CobrosList';
import NewLoanModal from './components/modals/NewLoanModal';
import AddPaymentModal from './components/modals/AddPaymentModal';
import EditClientModal from './components/modals/EditClientModal';
import Login from './components/auth/Login';
import { supabase } from './lib/supabase';
import type { Client, Loan } from './types/loan.types';
import { calculateLoanSummary } from './lib/loanCalculations';

type View = 'dashboard' | 'loans';
type SearchType = 'name' | 'date';

export default function App() {
  const [sessionReady, setSessionReady] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      setAuthenticated(Boolean(session));
      setSessionReady(true);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthenticated(Boolean(session));
      setSessionReady(true);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!sessionReady) {
    return <div className="min-h-screen bg-gray-50" />;
  }

  if (!authenticated) {
    return <Login />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRoute />} />
        <Route path="/cobro/:id" element={<CobroDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

function HomeRoute() {
  const { cobros, loading, addCobro } = useCobros();
  return <CobrosList cobros={cobros} loading={loading} onCreateCobro={addCobro} />;
}

function CobroDashboard() {
  const { id: cobroId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getCobro } = useCobros();
  const { loans, getClient, addLoan, updateLoanStatus, updateClient } = useLoans(cobroId);
  const { payments, addPayment, deletePayment } = usePayments();

  const cobro = cobroId ? getCobro(cobroId) : undefined;

  const [view, setView] = useState<View>('dashboard');
  const [selectedLoanId, setSelected] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('name');
  const [showNewLoan, setShowNewLoan] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [editingLoan, setEditingLoan] = useState<{ loan: Loan; client: Client } | null>(null);

  function handleSelectLoan(id: string) {
    setSelected(id);
    setView('loans');
  }

  function handleBack() {
    setSelected(null);
  }

  function handleViewChange(v: View) {
    setView(v);
    setSelected(null);
  }

  const activeLoan = selectedLoanId ? loans.find((l) => l.id === selectedLoanId) : null;
  const activeClient = activeLoan ? getClient(activeLoan.client_id) : undefined;
  const activeSummary = activeLoan ? calculateLoanSummary(activeLoan, payments) : null;

  return (
    <>
      <Header
        currentView={view}
        onViewChange={handleViewChange}
        onNewLoan={() => setShowNewLoan(true)}
        searchQuery={searchQuery}
        searchType={searchType}
        onSearchChange={setSearchQuery}
        onSearchTypeChange={setSearchType}
        loans={loans}
        getClient={getClient}
        onSelectLoan={handleSelectLoan}
        cobroName={cobro?.name}
        onBackToCobros={() => navigate('/')}
      />

      <Layout>
        {view === 'dashboard' && (
          <Dashboard
            loans={loans}
            payments={payments}
            getClient={getClient}
            onSelectLoan={handleSelectLoan}
            onEditClient={(loanId) => {
              const loan = loans.find((item) => item.id === loanId);
              const client = loan ? getClient(loan.client_id) : undefined;
              if (loan && client) setEditingLoan({ loan, client });
            }}
            onNewLoan={() => setShowNewLoan(true)}
            searchQuery={searchQuery}
            searchType={searchType}
          />
        )}

        {view === 'loans' && (
          <Loans
            loans={loans}
            payments={payments}
            getClient={getClient}
            selectedLoanId={selectedLoanId}
            onSelectLoan={handleSelectLoan}
            onBack={handleBack}
            onAddPayment={() => setShowPayment(true)}
            onDeletePayment={deletePayment}
            onMarkPaid={(id) => {
              const loan = loans.find((l) => l.id === id);
              if (!loan) return;
              const summary = calculateLoanSummary(loan, payments);
              if (summary.isFullyPaid) {
                updateLoanStatus(id, 'paid');
              }
            }}
            onEditClient={(loanId) => {
              const loan = loans.find((item) => item.id === loanId);
              const client = loan ? getClient(loan.client_id) : undefined;
              if (loan && client) setEditingLoan({ loan, client });
            }}
            searchQuery={searchQuery}
            searchType={searchType}
          />
        )}
      </Layout>

      {showNewLoan && (
        <NewLoanModal
          onSave={addLoan}
          onClose={() => setShowNewLoan(false)}
        />
      )}

      {showPayment && activeLoan && activeSummary && (
        <AddPaymentModal
          clientName={activeClient?.name ?? '—'}
          summary={activeSummary}
          onSave={async (form) => {
            const result = await addPayment(activeLoan.id, form);
            if (!result) return;
            const allPaymentsForLoan = payments
              .filter((p) => p.loan_id === activeLoan.id)
              .concat(result);
            const freshSummary = calculateLoanSummary(activeLoan, allPaymentsForLoan);
            if (freshSummary.isFullyPaid) {
              await updateLoanStatus(activeLoan.id, 'paid');
            } else if (activeLoan.status !== 'active') {
              await updateLoanStatus(activeLoan.id, 'active');
            }
          }}
          onClose={() => setShowPayment(false)}
        />
      )}

      {editingLoan && (
        <EditClientModal
          client={editingLoan.client}
          loan={editingLoan.loan}
          onSave={updateClient}
          onClose={() => setEditingLoan(null)}
        />
      )}
    </>
  );
}
