'use client';

import {
  ACCESS_LEVEL_LABELS,
  EDITABLE_RESOURCES,
  EXPORTABLE_RESOURCES,
  RESOURCE_LABELS,
  SENDABLE_RESOURCES,
  accessLevelOf,
  withAccess,
  type AccessLevel,
} from '@/lib/permissions';

const LEVELS: AccessLevel[] = ['none', 'read', 'write', 'publish'];

/**
 * Section-by-section access picker, shared by the invitation form ("Accès sur
 * mesure"), a person's "Modifier les accès" and the role editor. Managing users
 * and permanent deletion are not offered: they stay with owners.
 */
export default function PermissionEditor({
  value,
  onChange,
  presets = [],
}: {
  value: string[];
  onChange: (next: string[]) => void;
  /** Roles whose access can be copied as a starting point. */
  presets?: Array<{ key: string; name: string; permissions: string[] }>;
}) {
  const granted = EDITABLE_RESOURCES.filter((r) => accessLevelOf(value, r) !== 'none').length;

  return (
    <div className="rounded-xl border border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
        <p className="text-xs text-white/55">
          {granted} section{granted > 1 ? 's' : ''} accessible{granted > 1 ? 's' : ''}
        </p>
        {presets.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-white/55">
            Partir de
            <select
              defaultValue=""
              onChange={(e) => {
                const preset = presets.find((p) => p.key === e.target.value);
                if (preset) onChange([...preset.permissions]);
                e.target.value = '';
              }}
              className="rounded-lg border border-white/10 bg-white/[0.08] px-2 py-1 text-xs text-white"
            >
              <option value="" className="bg-[#1a0808]">un rôle existant…</option>
              {presets.map((p) => (
                <option key={p.key} value={p.key} className="bg-[#1a0808]">{p.name}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      <ul className="divide-y divide-white/5">
        {EDITABLE_RESOURCES.map((resource) => {
          const level = accessLevelOf(value, resource);
          const canExport = EXPORTABLE_RESOURCES.includes(resource);
          const canSend = SENDABLE_RESOURCES.includes(resource);
          const exportOn = value.includes(`${resource}:export`);
          const sendOn = value.includes(`${resource}:send`);
          const set = (next: AccessLevel, extras = { export: exportOn, send: sendOn }) => onChange(withAccess(value, resource, next, extras));
          return (
            <li key={resource} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
              <span className={`text-sm ${level === 'none' ? 'text-white/45' : 'text-white'}`}>{RESOURCE_LABELS[resource]}</span>
              <div className="flex flex-wrap items-center gap-3">
                {canExport && level !== 'none' && (
                  <label className="flex items-center gap-1.5 text-xs text-white/60">
                    <input type="checkbox" checked={exportOn} onChange={(e) => set(level, { export: e.target.checked, send: sendOn })} />
                    Exporter
                  </label>
                )}
                {canSend && (level === 'write' || level === 'publish') && (
                  <label className="flex items-center gap-1.5 text-xs text-white/60">
                    <input type="checkbox" checked={sendOn} onChange={(e) => set(level, { export: exportOn, send: e.target.checked })} />
                    Envoyer
                  </label>
                )}
                <select
                  aria-label={`Accès : ${RESOURCE_LABELS[resource]}`}
                  value={level}
                  onChange={(e) => set(e.target.value as AccessLevel)}
                  className="rounded-lg border border-white/10 bg-white/[0.08] px-2 py-1.5 text-xs text-white"
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l} className="bg-[#1a0808]">{ACCESS_LEVEL_LABELS[l]}</option>
                  ))}
                </select>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-white/10 px-4 py-2.5 text-[11px] text-white/40">
        La gestion des utilisateurs et la suppression définitive restent réservées aux owners.
      </p>
    </div>
  );
}
