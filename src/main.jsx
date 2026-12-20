import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';

const endpoint = '/api/comptes';
const initial = { solde: '', dateCreation: new Date().toLocaleDateString('en-CA'), type: 'COURANT' };

async function request(path = '', options = {}) {
  const response = await fetch(endpoint + path, {
    ...options,
    headers: { Accept: 'application/json', ...options.headers },
  });
  if (!response.ok) throw new Error(`La requête a échoué (HTTP ${response.status}).`);
  return response.status === 204 ? null : response.json();
}

function CompteForm({ id, value, onChange, onSave, onCancel, disabled }) {
  function bind(name) {
    return { name, value: value[name], onChange: event => onChange({ ...value, [name]: event.target.value }) };
  }

  return <form className="card card-body gap-3" onSubmit={onSave}>
    <h2 className="h5">{id ? 'Modifier le compte' : 'Nouveau compte'}</h2>
    <label className="form-label">Solde
      <input type="number" min="0" step="0.01" required className="form-control" {...bind('solde')} />
    </label>
    <label className="form-label">Date de création
      <input type="date" required className="form-control" {...bind('dateCreation')} />
    </label>
    <label className="form-label">Type
      <select className="form-select" {...bind('type')}>
        <option value="COURANT">Courant</option>
        <option value="EPARGNE">Épargne</option>
      </select>
    </label>
    <div className="d-flex gap-2">
      <button className="btn btn-primary" disabled={disabled}>Enregistrer</button>
      {id && <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Annuler</button>}
    </div>
  </form>;
}

function CompteList({ comptes, onEdit, onDelete, disabled }) {
  if (comptes.length === 0) return <p>Aucun compte pour le moment.</p>;
  return <div className="table-responsive"><table className="table align-middle">
    <thead><tr><th>Compte</th><th>Solde</th><th>Type</th><th>Création</th><th>Actions</th></tr></thead>
    <tbody>{comptes.map(compte => <tr key={compte.id}>
      <th scope="row">{compte.id}</th>
      <td>{Number(compte.solde).toLocaleString('fr', { minimumFractionDigits: 2 })}</td>
      <td>{compte.type === 'EPARGNE' ? 'Épargne' : 'Courant'}</td>
      <td>{compte.dateCreation}</td>
      <td className="d-flex gap-2">
        <button className="btn btn-sm btn-outline-primary" disabled={disabled} onClick={() => onEdit(compte)}>Modifier</button>
        <button className="btn btn-sm btn-outline-danger" disabled={disabled} onClick={() => onDelete(compte.id)}>Supprimer</button>
      </td>
    </tr>)}</tbody>
  </table></div>;
}

function App() {
  const [comptes, setComptes] = useState([]);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initial);
  const [waiting, setWaiting] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    request('', { signal: controller.signal })
      .then(setComptes)
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setWaiting(false); });
    return () => controller.abort();
  }, []);

  function reset() {
    setEditing(null);
    setForm(initial);
  }

  async function perform(action, message) {
    setWaiting(true);
    setError('');
    setNotice('');
    try {
      await action();
      setComptes(await request());
      setNotice(message);
    } catch (err) {
      setError(err.message);
    } finally {
      setWaiting(false);
    }
  }

  function save(event) {
    event.preventDefault();
    perform(async () => {
      await request(editing ? `/${editing}` : '', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, solde: Number(form.solde) }),
      });
      reset();
    }, 'Compte enregistré.');
  }

  function remove(id) {
    if (window.confirm(`Supprimer le compte ${id} ?`)) {
      perform(async () => {
        await request(`/${id}`, { method: 'DELETE' });
        if (editing === id) reset();
      }, 'Compte supprimé.');
    }
  }

  return <main className="container py-4">
    <h1 className="mb-4">Comptes bancaires</h1>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {notice && <p className="alert alert-success" role="status">{notice}</p>}
    {waiting && <p role="status">Chargement…</p>}
    <div className="row g-4">
      <section className="col-lg-8">
        <h2 className="h5">Liste des comptes</h2>
        <CompteList comptes={comptes} disabled={waiting} onDelete={remove}
          onEdit={compte => { setEditing(compte.id); setForm(compte); }} />
      </section>
      <div className="col-lg-4">
        <CompteForm id={editing} value={form} onChange={setForm} onSave={save} onCancel={reset} disabled={waiting} />
      </div>
    </div>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
