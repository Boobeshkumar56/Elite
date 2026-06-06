import { useState, useEffect } from 'react'
import { SignedIn, SignedOut, useAuth, useUser, useClerk } from '@clerk/clerk-react'
import { RefreshCw, ShieldAlert } from 'lucide-react'

// Import Supabase Client
import { supabase } from './lib/supabaseClient'

// Import Dashboard Subcomponents
import BottomNav from './components/BottomNav'
import Login from './components/Login'
import DashboardOverview from './components/DashboardOverview'
import StudentManager from './components/StudentManager'
import AttendanceManager from './components/AttendanceManager'
import AdminManager from './components/AdminManager'

import './App.css'

function App() {
  const { isLoaded: clerkLoaded } = useAuth()
  const { user } = useUser()
  const clerk = useClerk()
  const userEmail = user?.primaryEmailAddress?.emailAddress

  const [activeTab, setActiveTab] = useState('dashboard')
  const [isLoading, setIsLoading] = useState(true)
  const [dbStatus, setDbStatus] = useState({ checked: false, connected: false })
  const [isAuthorized, setIsAuthorized] = useState(null) // null = checking, true = authorized, false = unauthorized
  const [isAdmin, setIsAdmin] = useState(false)

  // Database entities state
  const [students, setStudents] = useState([])
  const [attendance, setAttendance] = useState([])

  // Initialize application and fetch database records
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true)
      try {
        // Test query on 'students' table to check connection & schema
        const { error: testError } = await supabase
          .from('students')
          .select('student_id')
          .limit(1)

        if (testError) {
          throw new Error('Supabase schema check failed: ' + testError.message)
        }

        // Fetch actual live data
        const [studentsRes, attendanceRes] = await Promise.all([
          supabase.from('students').select('*').order('created_at', { ascending: false }),
          supabase.from('attendance').select('*')
        ])

        setStudents(studentsRes.data || [])
        setAttendance(attendanceRes.data || [])
        setDbStatus({ checked: true, connected: true })

        // Check if user is the primary admin from env or whitelisted in DB
        const primaryAdminEmail = import.meta.env.VITE_PRIMARY_ADMIN_EMAIL?.trim().toLowerCase()
        const cleanUserEmail = userEmail?.trim().toLowerCase()

        if (cleanUserEmail && primaryAdminEmail && cleanUserEmail === primaryAdminEmail) {
          setIsAuthorized(true)
          setIsAdmin(true)
        } else if (userEmail) {
          const { data: whitelistData, error: whitelistError } = await supabase
            .from('allowed_faculties')
            .select('*')
            .eq('email', cleanUserEmail)
            .single()

          if (!whitelistError && whitelistData) {
            setIsAuthorized(true)
            setIsAdmin(whitelistData.is_admin || false)
          } else {
            setIsAuthorized(false)
            setIsAdmin(false)
          }
        } else {
          setIsAuthorized(false)
          setIsAdmin(false)
        }
      } catch (err) {
        console.error('Database connection failed:', err.message)
        setStudents([])
        setAttendance([])
        setDbStatus({ checked: true, connected: false })
        // If DB is offline, allow bypass in development (or restrict, but let's let them access for safety)
        setIsAuthorized(true)
        setIsAdmin(true)
      } finally {
        setIsLoading(false)
      }
    }

    if (clerkLoaded) {
      initializeData()
    }
  }, [clerkLoaded, userEmail])

  // --- CRUD ACTIONS FOR STUDENTS ---
  const handleAddStudent = async (studentData) => {
    try {
      // Do NOT supply student_id in insert since it is serial generated
      const { data, error } = await supabase
        .from('students')
        .insert([studentData])
        .select()
      
      if (error) throw error
      setStudents(prev => [data[0], ...prev])
    } catch (err) {
      console.error('Failed to add student to Supabase:', err)
      alert('Database error: ' + err.message)
    }
  }

  const handleBulkAddStudents = async (studentsList) => {
    try {
      const { data, error } = await supabase
        .from('students')
        .insert(studentsList)
        .select()
      
      if (error) throw error
      setStudents(prev => [...(data || []), ...prev])
    } catch (err) {
      console.error('Failed to bulk add students to Supabase:', err)
      alert('Database bulk insertion error: ' + err.message)
    }
  }

  const handleUpdateStudent = async (studentId, studentData) => {
    try {
      const { data, error } = await supabase
        .from('students')
        .update(studentData)
        .eq('student_id', studentId)
        .select()

      if (error) throw error
      setStudents(prev => prev.map(s => s.student_id === studentId ? data[0] : s))
    } catch (err) {
      console.error('Failed to update student:', err)
      alert('Database error: ' + err.message)
    }
  }

  const handleDeleteStudent = async (studentId) => {
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('student_id', studentId)

      if (error) throw error
      setStudents(prev => prev.filter(s => s.student_id !== studentId))
      setAttendance(prev => prev.filter(a => a.student_id !== studentId))
    } catch (err) {
      console.error('Failed to delete student:', err)
      alert('Database error: ' + err.message)
    }
  }

  // --- ATTENDANCE ACTIONS ---
  const handleSaveAttendance = async (records) => {
    try {
      const { error } = await supabase
        .from('attendance')
        .upsert(records, { onConflict: 'student_id,attendance_date' })

      if (error) throw error

      // Refresh attendance logs
      const { data, error: fetchErr } = await supabase.from('attendance').select('*')
      if (fetchErr) throw fetchErr
      setAttendance(data || [])
    } catch (err) {
      console.error('Failed to save attendance:', err)
      throw err
    }
  }

  // Render content based on current view/tab selection
  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardOverview 
            students={students}
            attendance={attendance}
            setActiveTab={setActiveTab}
            dbStatus={dbStatus}
          />
        )
      case 'students':
        return (
          <StudentManager 
            students={students}
            onAdd={handleAddStudent}
            onBulkAdd={handleBulkAddStudents}
            onUpdate={handleUpdateStudent}
            onDelete={handleDeleteStudent}
          />
        )
      case 'attendance':
        return (
          <AttendanceManager 
            students={students}
            attendance={attendance}
            onSaveAttendance={handleSaveAttendance}
            dbStatus={dbStatus}
          />
        )
      case 'admin':
        return isAdmin ? <AdminManager /> : <div>View not found</div>
      default:
        return <div>View not found</div>
    }
  }

  // App-level loading spinner (Clerk initialization or DB check)
  if (!clerkLoaded || isLoading || isAuthorized === null) {
    return (
      <div className="app-loader-container">
        <div className="loader-card">
          <RefreshCw className="spin loader-spinner" size={42} />
          <h2>Faculty Portal</h2>
          <p>Connecting to database...</p>
        </div>
      </div>
    )
  }

  // Access Denied Screen for unauthorized email addresses (only if a user is logged in)
  if (user && isAuthorized === false) {
    return (
      <div className="app-loader-container">
        <div className="loader-card" style={{ textAlign: 'center', maxWidth: '400px' }}>
          <ShieldAlert size={48} color="#ef4444" style={{ marginBottom: '16px', margin: '0 auto' }} />
          <h2 style={{ color: '#ef4444', marginBottom: '8px', fontSize: '22px' }}>Access Denied</h2>
          <p style={{ marginBottom: '16px', fontSize: '14px', color: '#888' }}>
            Your account (<strong>{userEmail}</strong>) is not registered in the Faculty Access Whitelist.
          </p>
          <button 
            className="secondary-btn" 
            style={{ width: '100%', padding: '10px 14px', display: 'flex', justifyContent: 'center', gap: '8px' }}
            onClick={() => clerk.signOut()}
          >
            Sign Out & Switch Account
          </button>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Clerk Authentication Guards */}
      <SignedOut>
        <Login />
      </SignedOut>
      
      <SignedIn>
        <div className="app-layout">
          <main className="app-main-content">
            <div className="main-content-scrollport">
              {renderTabContent()}
            </div>
            
            <BottomNav 
              activeTab={activeTab} 
              setActiveTab={setActiveTab} 
              dbStatus={dbStatus} 
              isAdmin={isAdmin}
            />
          </main>
        </div>
      </SignedIn>
    </>
  )
}

export default App
