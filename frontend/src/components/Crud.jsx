import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Crud({ title, endpoint, fields, columns, toPayload = (f) => f, onSaved }) {
  const empty = Object.fromEntries(
    fields.map((f) => [f.key, f.type === 'checkbox' ? false : ''])
  );
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(empty);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState('');

  // Category -> Categories, Book -> Books, Author -> Authors
  const plural = title.endsWith('y') ? `${title.slice(0, -1)}ies` : `${title}s`;

  const load = () => api(endpoint).then(setRows).catch((e) => setMsg(e.message));
  useEffect(() => {
    load();
  }, [endpoint]);

  const set = (key, value) => setForm({ ...form, [key]: value });

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const body = toPayload(form);
      if (editId) await api(`${endpoint}/${editId}`, { method: 'PUT', body });
      else await api(endpoint, { method: 'POST', body });
      setForm(empty);
      setEditId(null);
      load();
      if (onSaved) onSaved();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const edit = (row) => {
    setEditId(row.id);
    setForm(
      Object.fromEntries(
        fields.map((f) => [f.key, f.type === 'checkbox' ? !!row[f.key] : row[f.key] ?? ''])
      )
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (row) => {
    if (!window.confirm('Delete this record?')) return;
    try {
      await api(`${endpoint}/${row.id}`, { method: 'DELETE' });
      load();
      if (onSaved) onSaved();
    } catch (err) {
      setMsg(err.message);
    }
  };

  return (
    <section>
      <h2 className="section-title">{editId ? `Edit ${title}` : `Add ${title}`}</h2>
      <form onSubmit={save} className="bg-white border border-line rounded-lg p-4 mb-4 grid gap-x-4 md:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className={`label ${f.type === 'textarea' ? 'md:col-span-2' : ''}`}>
            {f.label}
            {f.type === 'textarea' ? (
              <textarea className="field" rows={3} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)} />
            ) : f.type === 'checkbox' ? (
              <input type="checkbox" className="ml-2" checked={form[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
            ) : f.type === 'select' ? (
              <select className="field" required={f.required} value={form[f.key]} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">-- Select --</option>
                {(f.options || []).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            ) : f.type === 'combo' ? (
              <>
                <input
                  className="field"
                  list={`list-${f.key}`}
                  required={f.required}
                  autoComplete="off"
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                />
                <datalist id={`list-${f.key}`}>
                  {(f.options || []).map((o) => (
                    <option key={o.value} value={o.label} />
                  ))}
                </datalist>
              </>
            ) : (
              <input
                className="field"
                type={f.type || 'text'}
                step={f.type === 'number' ? '0.01' : undefined}
                required={f.required}
                value={form[f.key]}
                onChange={(e) => set(f.key, e.target.value)}
              />
            )}
          </label>
        ))}
        <div className="md:col-span-2 mt-4 flex gap-2 items-center">
          <button className="btn" type="submit">{editId ? 'Save Changes' : 'Add'}</button>
          {editId && (
            <button type="button" className="btn-light" onClick={() => { setEditId(null); setForm(empty); }}>
              Cancel
            </button>
          )}
          {msg && <span className="text-danger text-sm">{msg}</span>}
        </div>
      </form>

      <h2 className="section-title">All {plural}</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((c) => <th key={c.label}>{c.label}</th>)}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                {columns.map((c) => <td key={c.label}>{c.render(row)}</td>)}
                <td className="whitespace-nowrap">
                  <button className="btn-light mr-2" onClick={() => edit(row)}>Edit</button>
                  <button className="btn-danger" onClick={() => remove(row)}>Delete</button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={columns.length + 1}>Nothing here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}