import React from 'react';
import { CustomFieldDef } from '../../types';

interface CustomFieldsFormProps {
  customFields: CustomFieldDef[];
  values: Record<string, any>;
  onChange: (fieldId: string, value: any) => void;
  readOnly?: boolean;
}

export const CustomFieldsForm: React.FC<CustomFieldsFormProps> = ({
  customFields,
  values,
  onChange,
  readOnly = false,
}) => {
  if (!customFields || customFields.length === 0) return null;

  return (
    <div className="pt-3 border-t border-stone-200 mt-4 space-y-3">
      <div className="flex items-center gap-1.5 text-xs font-bold text-stone-700 uppercase tracking-wider">
        <span>Custom Workspace Fields</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {customFields.map((field) => {
          const val = values?.[field.fieldId] ?? '';

          return (
            <div key={field.fieldId} className={field.type === 'text' ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {field.label}
                {field.required && <span className="text-red-500 ml-0.5">*</span>}
              </label>

              {readOnly ? (
                <div className="p-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-800 font-medium min-h-[38px] flex items-center">
                  {field.type === 'boolean' ? (val ? 'Yes' : 'No') : String(val || '—')}
                </div>
              ) : (
                <>
                  {field.type === 'text' && (
                    <input
                      type="text"
                      value={val}
                      onChange={(e) => onChange(field.fieldId, e.target.value)}
                      required={field.required}
                      placeholder={`Enter ${field.label}`}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
                    />
                  )}

                  {field.type === 'number' && (
                    <input
                      type="number"
                      value={val}
                      onChange={(e) => onChange(field.fieldId, e.target.value === '' ? '' : Number(e.target.value))}
                      required={field.required}
                      placeholder={`Enter ${field.label}`}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
                    />
                  )}

                  {field.type === 'date' && (
                    <input
                      type="date"
                      value={val}
                      onChange={(e) => onChange(field.fieldId, e.target.value)}
                      required={field.required}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
                    />
                  )}

                  {field.type === 'boolean' && (
                    <label className="flex items-center gap-2 cursor-pointer mt-1">
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => onChange(field.fieldId, e.target.checked)}
                        className="w-4 h-4 text-orange-600 rounded focus:ring-orange-500 border-stone-300"
                      />
                      <span className="text-xs font-semibold text-stone-700">Yes</span>
                    </label>
                  )}

                  {field.type === 'select' && (
                    <select
                      value={val}
                      onChange={(e) => onChange(field.fieldId, e.target.value)}
                      required={field.required}
                      className="w-full px-3 py-2 text-xs border border-stone-300 rounded-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 bg-white"
                    >
                      <option value="">Select option...</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
