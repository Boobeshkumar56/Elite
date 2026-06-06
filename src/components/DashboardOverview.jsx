import { useMemo } from 'react'
import { 
  Users, 
  Award, 
  Activity, 
  Calendar, 
  Plus, 
  AlertTriangle,
  Database,
  UserCheck
} from 'lucide-react'

export default function DashboardOverview({ 
  students, 
  attendance, 
  setActiveTab,
  dbStatus 
}) {
  
  // Calculate Cohort Stats
  const totalStudents = students.length
  const eliteStudentsCount = students.filter(s => s.student_group === 'Elite').length
  const normalStudentsCount = students.filter(s => s.student_group === 'Normal').length
  
  // Sub-batch breakdown
  const eliteBatch1 = students.filter(s => s.student_group === 'Elite' && String(s.batch) === '1').length
  const eliteBatch2 = students.filter(s => s.student_group === 'Elite' && String(s.batch) === '2').length
  const eliteBatch3 = students.filter(s => s.student_group === 'Elite' && String(s.batch) === '3').length

  // Calculate Attendance Rate
  const attendanceRate = useMemo(() => {
    const activeAttendance = attendance
    if (!activeAttendance || activeAttendance.length === 0) return 100
    const presentOrOD = activeAttendance.filter(a => a.status === 'Present' || a.status === 'OD' || a.status === 'Leave').length
    return Math.round((presentOrOD / activeAttendance.length) * 100)
  }, [attendance])

  // Status distributions (Present, Absent, OD)
  const statusDist = useMemo(() => {
    const activeAttendance = attendance
    if (!activeAttendance || activeAttendance.length === 0) {
      return { present: 100, absent: 0, od: 0 }
    }
    const total = activeAttendance.length
    const present = activeAttendance.filter(a => a.status === 'Present').length
    const absent = activeAttendance.filter(a => a.status === 'Absent').length
    const od = activeAttendance.filter(a => a.status === 'OD' || a.status === 'Leave').length

    return {
      present: Math.round((present / total) * 100),
      absent: Math.round((absent / total) * 100),
      od: Math.round((od / total) * 100)
    }
  }, [attendance])

  // Identify Students with Low Attendance (under 85%)
  const lowAttendanceStudents = useMemo(() => {
    return students.map(student => {
      const studentLogs = attendance.filter(a => a.student_id === student.student_id)
      if (studentLogs.length === 0) return { ...student, rate: 100, logsCount: 0 }
      
      const attended = studentLogs.filter(a => a.status === 'Present' || a.status === 'OD' || a.status === 'Leave').length
      const rate = Math.round((attended / studentLogs.length) * 100)
      
      return {
        ...student,
        rate,
        logsCount: studentLogs.length
      }
    })
    .filter(s => s.logsCount > 0 && s.rate < 85) // Flags attendance under 85%
    .sort((a, b) => a.rate - b.rate)
    .slice(0, 5)
  }, [students, attendance])

  return (
    <div className="dashboard-overview animate-fade-in">
      <header className="dashboard-header">
        <div>
          <h1>Faculty Dashboard</h1>
          <p className="subtitle">Real-time statistics and student cohort attendance trackers.</p>
        </div>
        <button className="primary-btn" onClick={() => setActiveTab('students')}>
          <Plus size={16} />
          <span>Register Student</span>
        </button>
      </header>

      {/* Database Warning Block */}
      {!dbStatus.connected && (
        <div className="db-notice-banner">
          <div className="notice-icon-container">
            <Database size={20} className="notice-icon" />
          </div>
          <div className="notice-content">
            <h3>Database Seeding Required</h3>
            <p>
              Could not fetch live student tables. Verify your connection credentials.
            </p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper blue">
            <Users size={20} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Total Students</span>
            <span className="stat-value">{totalStudents}</span>
            <span className="stat-trend neutral">{normalStudentsCount} Normal Batch</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper purple">
            <Award size={20} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Elite Cohort</span>
            <span className="stat-value">{eliteStudentsCount}</span>
            <span className="stat-trend positive">{eliteBatch1 + eliteBatch2 + eliteBatch3} Active Elite</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper emerald">
            <Calendar size={20} />
          </div>
          <div className="stat-details">
            <span className="stat-label">Overall Attendance</span>
            <span className="stat-value">{attendanceRate}%</span>
            <div className="progress-bar-small">
              <div className="progress" style={{ width: `${attendanceRate}%` }}></div>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper amber">
            <Activity size={20} />
          </div>
          <div className="stat-details">
            <span className="stat-label">OD Ratio</span>
            <span className="stat-value">{statusDist.od}%</span>
            <span className="stat-trend neutral">On-Duty representations</span>
          </div>
        </div>
      </section>

      {/* Charts & Details Section */}
      <div className="dashboard-grid">
        {/* Left: Elite Cohort Sub-batch breakdown */}
        <div className="dashboard-panel card-glow">
          <h3>Elite Cohort Breakdown</h3>
          <p className="panel-desc">Student allocations inside the Elite division.</p>
          
          <div className="course-distribution-list">
            <div className="distribution-item">
              <div className="dist-header">
                <span className="dist-title">Elite - Batch 1</span>
                <span className="dist-count">{eliteBatch1} Students</span>
              </div>
              <div className="progress-track">
                <div 
                  className="progress-fill" 
                  style={{ width: `${eliteStudentsCount > 0 ? (eliteBatch1 / eliteStudentsCount) * 100 : 33}%`, backgroundColor: 'var(--accent)' }}
                ></div>
              </div>
            </div>

            <div className="distribution-item">
              <div className="dist-header">
                <span className="dist-title">Elite - Batch 2</span>
                <span className="dist-count">{eliteBatch2} Students</span>
              </div>
              <div className="progress-track">
                <div 
                  className="progress-fill" 
                  style={{ width: `${eliteStudentsCount > 0 ? (eliteBatch2 / eliteStudentsCount) * 100 : 33}%`, backgroundColor: 'var(--blue)' }}
                ></div>
              </div>
            </div>

            <div className="distribution-item">
              <div className="dist-header">
                <span className="dist-title">Elite - Batch 3</span>
                <span className="dist-count">{eliteBatch3} Students</span>
              </div>
              <div className="progress-track">
                <div 
                  className="progress-fill" 
                  style={{ width: `${eliteStudentsCount > 0 ? (eliteBatch3 / eliteStudentsCount) * 100 : 33}%`, backgroundColor: 'var(--emerald)' }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel: Demographics & Low Attendance Alert */}
        <div className="dashboard-side-grid">
          {/* Today's Status Ratios Panel */}
          <div className="dashboard-panel">
            <h3>Attendance Ratios</h3>
            <p className="panel-desc">Total Present vs Absent vs OD shares.</p>
            
            <div className="gender-chart-container">
              <div className="gender-ratio-bar">
                <div className="ratio-segment male" style={{ width: `${statusDist.present}%` }} title={`Present: ${statusDist.present}%`}></div>
                <div className="ratio-segment other" style={{ width: `${statusDist.od}%` }} title={`OD: ${statusDist.od}%`}></div>
                <div className="ratio-segment female" style={{ width: `${statusDist.absent}%` }} title={`Absent: ${statusDist.absent}%`}></div>
              </div>
              <div className="chart-legend">
                <div className="legend-item"><span className="legend-dot male"></span> Present ({statusDist.present}%)</div>
                <div className="legend-item"><span className="legend-dot other"></span> OD ({statusDist.od}%)</div>
                <div className="legend-item"><span className="legend-dot female"></span> Absent ({statusDist.absent}%)</div>
              </div>
            </div>
          </div>

          {/* Low Attendance Alert Feed */}
          <div className="dashboard-panel alert-panel">
            <div className="panel-header-action">
              <h3 className="text-danger-title">
                <AlertTriangle size={16} className="text-danger-icon" />
                <span>Low Attendance Alert (&lt; 85%)</span>
              </h3>
            </div>
            <p className="panel-desc">Action required for students lagging in attendance.</p>
            
            <div className="activity-feed">
              {lowAttendanceStudents.map(student => (
                <div key={student.student_id} className="activity-card alert-card">
                  <div className="activity-details">
                    <strong>{student.name}</strong>
                    <span>Cohort: {student.student_group === 'Elite' ? `Elite (${student.batch})` : 'Normal'}</span>
                    <span className="activity-time">Total logs: {student.logsCount} classes</span>
                  </div>
                  <span className="rate-badge red">
                    {student.rate}%
                  </span>
                </div>
              ))}
              {lowAttendanceStudents.length === 0 && (
                <div className="empty-activities text-center">
                  <UserCheck size={24} className="muted-icon margin-auto" />
                  <p className="empty-message">All students satisfy &gt; 85% attendance standing.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
