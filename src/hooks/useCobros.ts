import { useState, useEffect, useCallback } from 'react';
import type { Cobro } from '../types/loan.types';
import { supabase } from '../lib/supabase';

export function useCobros() {
  const [cobros, setCobros] = useState<Cobro[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCobros();
  }, []);

  async function fetchCobros() {
    setLoading(true);
    const { data, error } = await supabase
      .from('cobros')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching cobros:', error);
      return;
    }
    setCobros(data ?? []);
    setLoading(false);
  }

  const addCobro = useCallback(async (name: string) => {
    const { data, error } = await supabase
      .from('cobros')
      .insert({ name: name.trim() })
      .select()
      .single();

    if (error) {
      console.error('Error adding cobro:', error);
      throw new Error(error.message);
    }

    setCobros((prev) => [data, ...prev]);
    return data;
  }, []);

  const updateCobro = useCallback(async (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) throw new Error('El nombre del cobro es obligatorio');

    const { data, error } = await supabase
      .from('cobros')
      .update({ name: trimmed })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Error updating cobro:', error);
      throw new Error(error.message);
    }

    setCobros((prev) => prev.map((c) => (c.id === id ? data : c)));
    return data;
  }, []);

  const getCobro = useCallback(
    (id: string) => cobros.find((c) => c.id === id),
    [cobros],
  );

  return { cobros, loading, addCobro, updateCobro, getCobro };
}
