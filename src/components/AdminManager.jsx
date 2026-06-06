import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'
import { ShieldAlert, Trash2, UserPlus, RefreshCw, Key, ShieldCheck, Search, Check } from 'lucide-react'
import { useUser } from '@clerk/clerk-react'

export default function AdminManager() {
  const { user } = useUser()
  const currentUserEmail = user?.primaryEmailAddress?.emailAddress

  const [faculties, setFaculties] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  
  // Form state
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [isAdminRole, setIsAdminRole] = useState(false)
  
  // Notification state
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    let active = true
    const fetchFaculties = async () => {
      try {
        const { data, error } = await supabase
          .from('allowed_faculties')
          .select('*')
          .order('created_at', { ascending: false })
        
        if (error) throw error
        if (active) {
          setFaculties(data || [])
        }
      } catch (err) {
        console.error('Failed to load faculties:', err)
        if (active) {
          setMessage({ text: 'Error loading faculty whitelist.', type: 'error' })
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    fetchFaculties()
    return () => {
      active = false
    }
  }, [])

  const handleAddFaculty = async (e) => {
    e.preventDefault()
    if (!email) return

    setIsAdding(true)
    setMessage({ text: '', type: '' })

    try {
      const { data, error } = await supabase
        .from('allowed_faculties')
        .insert([{
          email: email.trim().toLowerCase(),
          name: name.trim() || null,
          is_admin: isAdminRole
        }])
        .select()

      if (error) throw error

      setFaculties(prev => [data[0], ...prev])
      setEmail('')
      setName('')
      setIsAdminRole(false)
      setMessage({ text: 'Faculty email whitelisted successfully!', type: 'success' })
      setTimeout(() => setMessage({ text: '', type: '' }), 3000)
    } catch (err) {
      console.error('Failed to add faculty:', err)
      setMessage({ 
        text: err.code === '23505' ? 'This email address is already whitelisted.' : 'Database error: ' + err.message, 
        type: 'error' 
      })
    } finally {
      setIsAdding(false)
    }
  }

  const handleDeleteFaculty = async (id, targetEmail) => {
    const primaryAdmin = import.meta.env.VITE_PRIMARY_ADMIN_EMAIL?.trim().toLowerCase()
    const targetClean = targetEmail?.trim().toLowerCase()

    if (targetClean === currentUserEmail) {
      alert('Security violation: You cannot remove your own admin access.')
      return
    }

    if (primaryAdmin && targetClean === primaryAdmin) {
      alert('Security violation: The primary bootstrap administrator cannot be removed from the whitelist.')
      return
    }

    if (!window.confirm(`Are you sure you want to remove access for ${targetEmail}?`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('allowed_faculties')
        .delete()
        .eq('id', id)

      if (error) throw error

      setFaculties(prev => prev.filter(f => f.id !== id))
      setMessage({ text: 'Access removed successfully.', type: 'success' })
      setTimeout(() => setMessage({ text: '', type: '' }), 3000)
    } catch (err) {
      console.error('Failed to delete faculty:', err)
      setMessage({ text: 'Failed to remove faculty access.', type: 'error' })
    }
  }

  const filteredFaculties = faculties.filter(f => {
    const fEmail = (f.email || '').toLowerCase()
    const fName = (f.name || '').toLowerCase()
    const search = searchTerm.toLowerCase()
    return fEmail.includes(search) || fName.includes(search)
  })

  return (
    <div className="admin-manager animate-fade-in">
      <header className="view-header">
        <div>
          <h2>Access Whitelist</h2>
          <p className="subtitle">Restrict application dashboard access to whitelisted Google accounts only.</p>
        </div>
      </header>

      {/* Notifications */}
      {message.text && (
        <div className={`notification-banner ${message.type}`}>
          <span>{message.text}</span>
        </div>
      )}

      <div className="admin-grid">
        {/* Left: Add Faculty Whitelist Form */}
        <div className="admin-panel-card card-glow">
          <div className="panel-card-header">
            <UserPlus size={18} className="accent-color" />
            <h3>Whitelist New Account</h3>
          </div>
          <p className="panel-desc">Register a new faculty email. They will be authorized to log in via Gmail.</p>

          <form onSubmit={handleAddFaculty} className="admin-form">
            <div className="form-group">
              <label>Gmail Address</label>
              <input 
                type="email" 
                placeholder="faculty.name@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="admin-input"
              />
            </div>

            <div className="form-group">
              <label>Faculty Name (Optional)</label>
              <input 
                type="text" 
                placeholder="Dr. Sarah Connor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="admin-input"
              />
            </div>

            <div className="checkbox-group">
              <label className="checkbox-label">
                <input 
                  type="checkbox" 
                  checked={isAdminRole}
                  onChange={(e) => setIsAdminRole(e.target.checked)}
                />
                <span className="checkbox-custom-label">
                  <strong>Grant Admin Privileges</strong>
                  <span className="checkbox-desc">Allows adding/removing other faculty members.</span>
                </span>
              </label>
            </div>

            <button type="submit" className="primary-btn w-full justify-center" disabled={isAdding}>
              {isAdding ? <RefreshCw size={16} className="spin" /> : <Check size={16} />}
              <span>Add to Directory</span>
            </button>
          </form>
        </div>

        {/* Right: Whitelisted Accounts list */}
        <div className="admin-panel-card card-glow flex-grow-2">
          <div className="panel-card-header-split">
            <div className="panel-card-header">
              <Key size={18} className="accent-color" />
              <h3>Authorized Accounts</h3>
            </div>
            <span className="batch-count-pill">{faculties.length} Whitelisted</span>
          </div>

          <div className="search-box mb-4">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Search whitelisted emails..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="table-container min-h-350 max-h-450 overflow-y-auto">
            {isLoading ? (
              <div className="loading-state min-h-250">
                <RefreshCw size={24} className="spin accent-color" />
                <p>Loading whitelist...</p>
              </div>
            ) : filteredFaculties.length === 0 ? (
              <div className="empty-panel-state min-h-250">
                <ShieldAlert size={32} className="warning-icon" />
                <p>No whitelisted accounts match your search.</p>
              </div>
            ) : (
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Gmail Address</th>
                    <th className="text-center">Role</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFaculties.map((fac) => (
                    <tr key={fac.id} className={fac.email === currentUserEmail ? 'highlight-self-row' : ''}>
                      <td>
                        <strong>{fac.name || 'Unnamed Faculty'}</strong>
                        {fac.email === currentUserEmail && <span className="self-badge">You</span>}
                      </td>
                      <td><code>{fac.email}</code></td>
                      <td className="text-center">
                        {fac.is_admin ? (
                          <span className="role-tag admin">
                            <ShieldCheck size={12} />
                            <span>Admin</span>
                          </span>
                        ) : (
                          <span className="role-tag faculty">Faculty</span>
                        )}
                      </td>
                      <td>
                        <div className="action-buttons-group justify-end">
                          <button 
                            className="action-btn delete" 
                            title={fac.email === currentUserEmail ? 'You cannot remove yourself' : 'Revoke Access'}
                            disabled={fac.email === currentUserEmail}
                            onClick={() => handleDeleteFaculty(fac.id, fac.email)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
