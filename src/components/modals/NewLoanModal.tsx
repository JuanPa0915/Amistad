import { useState } from 'react';
import type { NewLoanForm } from '../../types/loan.types';
import {
  formatMoney,
  getDayOfWeek,
  groupThousands,
  parseMoneyInput,
  toLocalDateTimeValue,
} from '../../lib/loanCalculations';

interface NewLoanModalProps {
  onSave: (form: NewLoanForm) => void | Promise<void>;
  onClose: () => void;
}

function createEmptyForm(): NewLoanForm {
  return {
    client_name:   '',
    client_phone:  '',
    capital:       '',
    interest_rate: '',
    months:        '2',
    loan_date:     toLocalDateTimeValue(new Date()),
  };
}

export default function NewLoanModal({ onSave, onClose }: NewLoanModalProps) {
  const [form, setForm]     = useState<NewLoanForm>(createEmptyForm);
  const [errors, setErrors] = useState<Partial<NewLoanForm>>({});
  const [saving, setSaving] = useState(false);

  // form.capital viene en miles de pesos; capital queda en pesos para los cálculos.
  const capital  = parseMoneyInput(form.capital);
  const rate     = parseFloat(form.interest_rate) || 0;
  const months   = parseInt(form.months)           || 2;
  const delivery = capital * 0.96;
  const interest = capital * (rate / 100) * months;
  const total    = capital + interest;
  const dayOfWeek = form.loan_date ? getDayOfWeek(form.loan_date) : '';

  function set(field: keyof NewLoanForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  function validate(): boolean {
    const errs: Partial<Record<keyof NewLoanForm, string>> = {};
    if (!form.client_name?.trim())    errs.client_name    = 'Ingresa el nombre del cliente';
    if (!form.client_phone?.trim())   errs.client_phone   = 'Ingresa el número de teléfono';
    if (!form.capital || capital <= 0) errs.capital = 'Ingresa un monto válido';
    if (!form.interest_rate || rate <= 0) errs.interest_rate = 'Ingresa la tasa';
    if (!form.months || months < 1) errs.months = 'Ingresa los meses';
    if (!form.loan_date)    errs.loan_date    = 'Selecciona una fecha';
    setErrors(errs as Partial<NewLoanForm>);
    return Object.keys(errs).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(form);
      onClose();
    } catch (e) {
      console.error('Error al crear préstamo:', e);
      setErrors((prev) => ({ ...prev, client_name: 'Error al guardar. Revisa la consola.' }));
    } finally {
      setSaving(false);
    }
  }

  return (
    /* Overlay */
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-y-auto max-h-[90vh]">

        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Nuevo préstamo</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">

          {/* Cliente */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Cliente <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="Nombre del cliente"
              value={form.client_name}
              onChange={(e) => set('client_name', e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                ${errors.client_name ? 'border-red-400' : 'border-gray-200'}`}
            />
            {errors.client_name && <p className="text-xs text-red-500 mt-1">{errors.client_name}</p>}
          </div>

          {/* Teléfono */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Teléfono del cliente <span className="text-red-500">*</span>
            </label>
            <input
              type="tel"
              placeholder="300 123 4567"
              value={form.client_phone}
              onChange={(e) => set('client_phone', e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                ${errors.client_phone ? 'border-red-400' : 'border-gray-200'}`}
            />
            {errors.client_phone && <p className="text-xs text-red-500 mt-1">{errors.client_phone}</p>}
          </div>

          {/* Préstamo y Tasa */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Préstamo (miles $) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="1.000"
                value={groupThousands(form.capital)}
                onChange={(e) => set('capital', e.target.value.replace(/\D/g, ''))}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                  ${errors.capital ? 'border-red-400' : 'border-gray-200'}`}
              />
              <p className="text-[11px] text-gray-400 mt-1">Ej: 1.000 = $1.000.000</p>
              {errors.capital && <p className="text-xs text-red-500 mt-1">{errors.capital}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Tasa mensual (%) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="0.5"
                placeholder="10"
                value={form.interest_rate}
                onChange={(e) => set('interest_rate', e.target.value)}
                className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                  ${errors.interest_rate ? 'border-red-400' : 'border-gray-200'}`}
              />
              {errors.interest_rate && <p className="text-xs text-red-500 mt-1">{errors.interest_rate}</p>}
            </div>
          </div>

          {/* Fecha */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Fecha y hora del préstamo <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              value={form.loan_date}
              onChange={(e) => set('loan_date', e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                ${errors.loan_date ? 'border-red-400' : 'border-gray-200'}`}
            />
            {dayOfWeek && (
              <p className="text-xs text-blue-600 mt-1">
                📅 Día: <strong>{dayOfWeek}</strong> (calculado automáticamente)
              </p>
            )}
          </div>

          {/* Tiempo */}
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Tiempo del préstamo (meses) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              placeholder="2"
              value={form.months}
              onChange={(e) => set('months', e.target.value)}
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-200 focus:outline-none
                ${errors.months ? 'border-red-400' : 'border-gray-200'}`}
            />
            {errors.months && <p className="text-xs text-red-500 mt-1">{errors.months}</p>}
          </div>

          {/* Vista previa calculada */}
          {capital > 0 && rate > 0 && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
              <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide mb-3">
                Vista previa del préstamo
              </p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                {[
                  { label: 'Préstamo solicitado',   value: formatMoney(capital),   color: 'text-gray-900' },
                  { label: 'Monto a entregar (−4%)',value: formatMoney(delivery),  color: 'text-gray-900' },
                  { label: 'Comisión cobrada',      value: formatMoney(capital * 0.04), color: 'text-green-700' },
                  { label: `Intereses (${months} meses)`,   value: formatMoney(interest),  color: 'text-amber-700' },
                  { label: 'Total a recibir',       value: formatMoney(total),     color: 'text-blue-800' },
                  { label: '% interés total',       value: `${(rate * months).toFixed(0)}%`, color: 'text-blue-800' },
                ].map((item) => (
                  <div key={item.label} className="bg-white rounded-lg p-2">
                    <p className="text-xs text-gray-400">{item.label}</p>
                    <p className={`text-sm font-semibold ${item.color}`}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 p-5 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50
                       rounded-lg border border-gray-200 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors
              ${saving
                ? 'bg-blue-400 text-white cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
          >
            {saving ? 'Guardando…' : 'Crear préstamo'}
          </button>
        </div>
      </div>
    </div>
  );
}
