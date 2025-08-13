import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api';

export default function Users() {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ username: '', password: '', role: 'staff' });
  const [editingId, setEditingId] = useState(null);

  async function load() {
    const res = await api.get('/users');
    setUsers(res.data.users);
  }

  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault();
    if (editingId) {
      const payload = { username: form.username, role: form.role };
      if (form.password) payload.password = form.password;
      await api.put(`/users/${editingId}`, payload);
    } else {
      await api.post('/users', form);
    }
    setForm({ username: '', password: '', role: 'staff' });
    setEditingId(null);
    await load();
  }

  async function edit(u) {
    setEditingId(u.id);
    setForm({ username: u.username, password: '', role: u.role });
  }

  async function remove(id) {
    if (!confirm(t('common.confirmDelete'))) return;
    await api.delete(`/users/${id}`);
    await load();
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">{t('nav.users')}</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{editingId ? t('users.edit') : t('users.add')}</h2>
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('auth.username')}</label>
              <input className="border rounded w-full px-3 py-2" value={form.username} onChange={(e)=>setForm({...form, username: e.target.value})} required />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('auth.password')}</label>
              <input type="password" className="border rounded w-full px-3 py-2" value={form.password} onChange={(e)=>setForm({...form, password: e.target.value})} placeholder={editingId ? t('users.leaveBlank') : ''} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">{t('users.role')}</label>
              <select className="border rounded w-full px-3 py-2" value={form.role} onChange={(e)=>setForm({...form, role: e.target.value})}>
                <option value="admin">Admin</option>
                <option value="staff">Staff</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button className="bg-blue-600 text-white px-4 py-2 rounded">{t('common.save')}</button>
              {editingId && <button type="button" className="border px-4 py-2 rounded" onClick={()=>{setEditingId(null); setForm({ username:'', password:'', role:'staff'});}}>{t('common.cancel')}</button>}
            </div>
          </form>
        </div>
        <div className="bg-white p-4 rounded shadow">
          <h2 className="font-semibold mb-3">{t('users.list')}</h2>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left border-b">
                  <th className="py-2">ID</th>
                  <th className="py-2">{t('auth.username')}</th>
                  <th className="py-2">{t('users.role')}</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b">
                    <td className="py-2 pr-2">{u.id}</td>
                    <td className="py-2 pr-2">{u.username}</td>
                    <td className="py-2 pr-2">{u.role}</td>
                    <td className="py-2 pr-2">
                      <div className="flex gap-2">
                        <button className="text-blue-600" onClick={()=>edit(u)}>{t('common.edit')}</button>
                        <button className="text-red-600" onClick={()=>remove(u.id)}>{t('common.delete')}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}