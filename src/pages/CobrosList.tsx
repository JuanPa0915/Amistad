import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Cobro } from '../types/loan.types';

interface CobrosListProps {
  cobros: Cobro[];
  loading: boolean;
  onCreateCobro: (name: string) => Promise<Cobro>;
  onUpdateCobro: (id: string, name: string) => Promise<Cobro>;
}

export default function CobrosList({
  cobros, loading, onCreateCobro, onUpdateCobro,
}: CobrosListProps) {
  const navigate = useNavigate();
  const [showModal, setShowModal] = useState(false);
  const [editingCobro, setEditingCobro] = useState<Cobro | null>(null);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function openCreateModal() {
    setEditingCobro(null);
    setName('');
    setError('');
    setShowModal(true);
  }

  function openRenameModal(cobro: Cobro) {
    setEditingCobro(cobro);
    setName(cobro.name);
    setError('');
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingCobro(null);
    setName('');
    setError('');
  }

  async function handleSubmit() {
    if (!name.trim()) {
      setError('Ingresa un nombre para el cobro');
      return;
    }

    setSaving(true);
    setError('');
    try {
      if (editingCobro) {
        await onUpdateCobro(editingCobro.id, name.trim());
        closeModal();
        return;
      }

      const cobro = await onCreateCobro(name.trim());
      closeModal();
      navigate(`/cobro/${cobro.id}`);
    } catch {
      setError(editingCobro ? 'Error al actualizar el cobro' : 'Error al crear el cobro');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mis Cobros</h1>
          <p className="text-sm text-gray-400 mt-1">Selecciona un cobro o crea uno nuevo</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white
                     text-sm font-medium px-4 py-2.5 rounded-xl transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Crear nuevo cobro
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : cobros.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <p className="text-gray-500 font-medium">No hay cobros creados</p>
          <p className="text-sm text-gray-400 mt-1">Crea tu primer cobro para comenzar</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cobros.map((cobro) => (
            <div
              key={cobro.id}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/cobro/${cobro.id}`)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  navigate(`/cobro/${cobro.id}`);
                }
              }}
              className="text-left bg-white border border-gray-200 rounded-2xl p-5
                         hover:border-blue-300 hover:shadow-md transition-all group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-blue-50 flex items-center justify-center
                                  group-hover:bg-blue-100 transition-colors">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate group-hover:text-blue-700 transition-colors">
                      {cobro.name}
                    </h3>
                    {cobro.created_at && (
                      <p className="text-xs text-gray-400">
                        {new Date(cobro.created_at).toLocaleDateString('es-CO')}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    openRenameModal(cobro);
                  }}
                  className="shrink-0 p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50
                             transition-colors"
                  title="Editar nombre del cobro"
                  aria-label={`Editar nombre de ${cobro.name}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M16.862 4.487l1.651 1.651m-1.651-1.651a2.25 2.25 0 00-3.182 0L4.5 13.5 3 21l7.5-1.5L19.68 10.32a2.25 2.25 0 000-3.182l-1.167-1.167a2.25 2.25 0 00-3.182 0z" />
                  </svg>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="flex items-center gap-1 text-gray-400 group-hover:text-blue-600 transition-colors">
                  <span>Ver préstamos</span>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </span>
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    openRenameModal(cobro);
                  }}
                  className="text-xs text-gray-400 hover:text-blue-600 transition-colors"
                >
                  Editar nombre
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal crear / renombrar cobro */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-xl">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">
                {editingCobro ? 'Editar nombre del cobro' : 'Nuevo cobro'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-700">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5">
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Nombre del cobro <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                placeholder="Ej: Cobro Centro"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
                autoFocus
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                  ${error ? 'border-red-400' : 'border-gray-200'}`}
              />
              {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
            </div>
            <div className="flex justify-end gap-2 p-5 border-t border-gray-100">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50
                           rounded-lg border border-gray-200 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleSubmit}
                disabled={saving}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors
                  ${saving
                    ? 'bg-blue-400 text-white cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
              >
                {saving
                  ? (editingCobro ? 'Guardando…' : 'Creando…')
                  : (editingCobro ? 'Guardar' : 'Crear')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
