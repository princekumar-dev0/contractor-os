import { useEffect, useMemo, useState } from "react";
import { createUser, deleteUser, getUsers, updateUser } from "../services/api";

const emptyForm = { name: "", email: "", password: "", role: "manager", phone: "", status: "active" };
const roleLabels = { admin: "Administrator", manager: "Manager", accountant: "Accountant", driver: "Driver" };

export default function Users() {
    const [users, setUsers] = useState([]);
    const [form, setForm] = useState(emptyForm);
    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadUsers = async () => {
        setLoading(true); setError("");
        try {
            const data = await getUsers();
            if (!data.success) throw new Error(data.message || "Unable to load users.");
            setUsers(data.users || []);
        } catch (e) { setError(e.message || "Unable to load users."); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadUsers(); }, []);

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return users.filter(u =>
            (!q || [u.name, u.email, u.phone].some(v => String(v || "").toLowerCase().includes(q))) &&
            (!roleFilter || u.role === roleFilter) &&
            (!statusFilter || u.status === statusFilter)
        );
    }, [users, search, roleFilter, statusFilter]);

    const handleChange = e => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
    const resetForm = () => { setEditingId(null); setForm(emptyForm); };
    const editUser = u => { setEditingId(u.id); setForm({ name:u.name||"", email:u.email||"", password:"", role:u.role||"manager", phone:u.phone||"", status:u.status||"active" }); window.scrollTo({top:0,behavior:"smooth"}); };

    const handleSubmit = async e => {
        e.preventDefault(); setError(""); setMessage("");
        if (!form.name.trim() || !form.email.trim()) return setError("Name and email are required.");
        if (!editingId && form.password.length < 6) return setError("Password must be at least 6 characters.");
        if (form.role === "driver" && !form.phone.trim()) return setError("Phone is required for a driver account.");
        setSaving(true);
        try {
            const payload = { ...form, name:form.name.trim(), email:form.email.trim(), phone:form.phone.trim() };
            const data = editingId ? await updateUser({ id:editingId, ...payload }) : await createUser(payload);
            if (!data.success) throw new Error(data.message || "Operation failed.");
            setMessage(data.message || "User saved successfully."); resetForm(); await loadUsers();
        } catch(e) { setError(e.message || "Unable to save user."); }
        finally { setSaving(false); }
    };

    const handleDelete = async id => {
        if (!window.confirm("Delete this user? This cannot be undone.")) return;
        setError(""); setMessage("");
        try { const data=await deleteUser(id); if(!data.success) throw new Error(data.message||"Unable to delete user."); setMessage(data.message||"User deleted successfully."); await loadUsers(); }
        catch(e){setError(e.message||"Unable to delete user.");}
    };

    const page={minHeight:"100vh",padding:"28px",background:"#f5f6fa",boxSizing:"border-box",color:"#111827"};
    const card={background:"#fff",borderRadius:"14px",padding:"22px",boxShadow:"0 2px 12px rgba(0,0,0,.06)",marginBottom:"20px"};
    const input={width:"100%",boxSizing:"border-box",padding:"11px 12px",border:"1px solid #d1d5db",borderRadius:"8px",fontSize:"14px",background:"#fff"};
    const grid={display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:"14px"};
    const button={border:0,borderRadius:"8px",padding:"11px 16px",fontWeight:700,cursor:"pointer"};

    return <div style={page}><div style={{maxWidth:"1500px",margin:"0 auto"}}>
        <div style={{marginBottom:"22px"}}><h1 style={{margin:0}}>Users & Roles</h1><p style={{color:"#6b7280",margin:"7px 0 0"}}>Manage company accounts and their permissions.</p></div>
        {message && <div style={{...card,padding:"13px 16px",color:"#166534",background:"#f0fdf4"}}>{message}</div>}
        {error && <div style={{...card,padding:"13px 16px",color:"#991b1b",background:"#fef2f2"}}>{error}</div>}
        <div style={card}><h2 style={{marginTop:0}}>{editingId?"Edit user":"Create user"}</h2><form onSubmit={handleSubmit}><div style={grid}>
            <label>Name<input style={input} name="name" value={form.name} onChange={handleChange} required /></label>
            <label>Email<input style={input} type="email" name="email" value={form.email} onChange={handleChange} required /></label>
            <label>Password{editingId && <small style={{color:"#6b7280"}}> (leave blank to keep)</small>}<input style={input} type="password" name="password" value={form.password} onChange={handleChange} minLength={editingId?0:6} required={!editingId} /></label>
            <label>Role<select style={input} name="role" value={form.role} onChange={handleChange}>{Object.entries(roleLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
            <label>Phone<input style={input} name="phone" value={form.phone} onChange={handleChange} placeholder="9876543210" /></label>
            <label>Status<select style={input} name="status" value={form.status} onChange={handleChange}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        </div><div style={{display:"flex",gap:"10px",justifyContent:"flex-end",marginTop:"18px"}}>{editingId&&<button type="button" style={{...button,background:"#e5e7eb"}} onClick={resetForm}>Cancel</button>}<button disabled={saving} style={{...button,background:"#2563eb",color:"#fff"}}>{saving?"Saving…":editingId?"Update User":"Create User"}</button></div></form></div>
        <div style={card}><div style={{...grid,marginBottom:"16px"}}><input style={input} placeholder="Search name, email or phone" value={search} onChange={e=>setSearch(e.target.value)} /><select style={input} value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="">All roles</option>{Object.entries(roleLabels).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select style={input} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="">All status</option><option value="active">Active</option><option value="inactive">Inactive</option></select></div>
            {loading?<p>Loading users…</p>:filteredUsers.length===0?<p style={{color:"#6b7280"}}>No users found.</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",minWidth:"760px"}}><thead><tr>{["Name","Email","Role","Phone","Status","Actions"].map(h=><th key={h} style={{textAlign:"left",padding:"12px",background:"#f9fafb",borderBottom:"1px solid #e5e7eb"}}>{h}</th>)}</tr></thead><tbody>{filteredUsers.map(u=><tr key={u.id}><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0",fontWeight:600}}>{u.name}</td><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0"}}>{u.email}</td><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0"}}>{roleLabels[u.role]||u.role}</td><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0"}}>{u.phone||"—"}</td><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0"}}>{u.status}</td><td style={{padding:"12px",borderBottom:"1px solid #f0f0f0",whiteSpace:"nowrap"}}><button style={{...button,padding:"7px 11px",background:"#f59e0b",color:"#fff",marginRight:6}} onClick={()=>editUser(u)}>Edit</button><button style={{...button,padding:"7px 11px",background:"#dc2626",color:"#fff"}} onClick={()=>handleDelete(u.id)}>Delete</button></td></tr>)}</tbody></table></div>}
        </div>
    </div></div>;
}
