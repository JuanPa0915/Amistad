import { useState, useEffect, useCallback } from 'react';
import type { Client, Loan, NewLoanForm } from '../types/loan.types';
import { getDayOfWeek, parseMoneyInput } from '../lib/loanCalculations';
import { supabase } from '../lib/supabase';

export function useLoans(cobroId?: string | null) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loans, setLoans]     = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClients();
  }, []);

  useEffect(() => {
    fetchLoans();
  }, [cobroId]);

  async function fetchClients() {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching clients:', error);
      return;
    }
    setClients(data ?? []);
  }

  async function fetchLoans() {
    setLoading(true);
    let query = supabase
      .from('loans')
      .select('*')
      .order('created_at', { ascending: false });

    if (cobroId) {
      query = query.eq('cobro_id', cobroId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Error fetching loans:', error);
      return;
    }
    setLoans(data ?? []);
    setLoading(false);
  }

  const getClient = useCallback(
    (clientId: string) => clients.find((c) => c.id === clientId),
    [clients],
  );

  const addLoan = useCallback(async (form: NewLoanForm) => {
    // El formulario se llena en miles de pesos; en BD se guardan pesos completos.
    const capital     = parseMoneyInput(form.capital);
    const rate        = parseFloat(form.interest_rate);
    const monthsNum   = parseInt(form.months) || 2;
    const clientName  = form.client_name.trim();

    let clientId: string;

    try {
      const { data: existing } = await supabase
        .from('clients')
        .select('id, phone')
        .eq('name', clientName)
        .maybeSingle();

      if (existing) {
        clientId = existing.id;
        const phone = form.client_phone?.trim();
        if (phone && !existing.phone) {
          const { error: updateError } = await supabase
            .from('clients')
            .update({ phone })
            .eq('id', existing.id);
          if (!updateError) {
            setClients((prev) =>
              prev.map((c) => (c.id === existing.id ? { ...c, phone } : c)),
            );
          }
        }
      } else {
        const { data: newClient, error: createError } = await supabase
          .from('clients')
          .insert({ name: clientName, cedula: `TEMP-${Date.now()}`, phone: form.client_phone || null })
          .select()
          .single();

        if (createError) {
          console.error('Error creating client:', createError);
          throw new Error(createError.message);
        }
        clientId = newClient.id;
        setClients((prev) => [...prev, newClient as Client]);
      }
    } catch (e) {
      console.error('Error in client lookup/creation:', e);
      throw e;
    }

    const newLoan = {
      client_id:       clientId,
      cobro_id:        cobroId || null,
      capital,
      delivery_amount: capital * 0.96,
      interest_rate:   rate,
      months:          monthsNum,
      total_interest:  capital * (rate / 100) * monthsNum,
      loan_date:       new Date(form.loan_date).toISOString(),
      day_of_week:     getDayOfWeek(form.loan_date),
      status:          'active' as const,
    };

    try {
      const { data, error } = await supabase
        .from('loans')
        .insert(newLoan)
        .select()
        .single();

      if (error) {
        console.error('Error adding loan:', error);
        throw new Error(error.message);
      }

      setLoans((prev) => [data, ...prev]);
      return data;
    } catch (e) {
      console.error('Error adding loan:', e);
      throw e;
    }
  }, [cobroId]);

  const updateLoanStatus = useCallback(
    async (loanId: string, status: Loan['status']) => {
      const { error } = await supabase
        .from('loans')
        .update({ status })
        .eq('id', loanId);

      if (error) {
        console.error('Error updating loan status:', error);
        return;
      }

      setLoans((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status } : l)),
      );
    },
    [],
  );

  const updateClient = useCallback(
    async (clientId: string, loanId: string, changes: {
      name: string;
      phone: string;
      capital: number;
      interest_rate: number;
      months: number;
      loan_date: string;
    }) => {
      const { name, phone, capital, interest_rate, months, loan_date } = changes;
      const { data: clientData, error: clientError } = await supabase
        .from('clients')
        .update({ name, phone })
        .eq('id', clientId)
        .select()
        .single();

      if (clientError) {
        console.error('Error updating client:', clientError);
        return false;
      }

      const { data: loanData, error: loanError } = await supabase
        .from('loans')
        .update({
          capital,
          delivery_amount: capital * 0.96,
          interest_rate,
          months,
          total_interest: capital * (interest_rate / 100) * months,
          loan_date,
          day_of_week: getDayOfWeek(loan_date),
        })
        .eq('id', loanId)
        .select()
        .single();

      if (loanError) {
        console.error('Error updating loan:', loanError);
        return false;
      }

      setClients((prev) => prev.map((client) => client.id === clientId ? clientData : client));
      setLoans((prev) => prev.map((loan) => loan.id === loanId ? loanData : loan));
      return true;
    },
    [],
  );

  const addClient = useCallback(async (client: Omit<Client, 'id' | 'created_at'>) => {
    const { data, error } = await supabase
      .from('clients')
      .insert(client)
      .select()
      .single();

    if (error) {
      console.error('Error adding client:', error);
      return;
    }

    setClients((prev) => [...prev, data]);
    return data;
  }, []);

  return { clients, loans, loading, getClient, addLoan, updateLoanStatus, updateClient, addClient };
}
