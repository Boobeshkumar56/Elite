import { useState, useEffect } from 'react'
import { Check, RefreshCw, Star, ShieldAlert } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function GradeManager({ 
  courses, 
  students, 
  enrollments, 
  onSaveGrades,
  dbStatus
}) {
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [gradeList, setGradeList] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  // Load enrollees when selected course changes
  useEffect(() => {
    if (!selectedCourseId) {
      Promise.resolve().then(() => setGradeList([]))
      return
    }

    const loadGrades = async () => {
      setIsLoading(true)
      setMessage({ text: '', type: '' })

      try {
        let currentEnrollments = []

        if (dbStatus.connected) {
          // Fetch from Supabase
          const { data, error } = await supabase
            .from('enrollments')
            .select('*')
            .eq('course_id', selectedCourseId)

          if (error) throw error
          currentEnrollments = data || []
        } else {
          // Fallback to local
          currentEnrollments = enrollments.filter(e => e.course_id === selectedCourseId)
        }

        // Map enrollments to students
        const list = currentEnrollments.map(enroll => {
          const student = students.find(s => s.id === enroll.student_id)
          return {
            enrollmentId: enroll.id,
            studentId: enroll.student_id,
            studentName: student ? `${student.first_name} ${student.last_name}` : 'Unknown Student',
            rollNumber: student ? student.roll_number : 'N/A',
            class: student ? student.class_name : 'N/A',
            grade: enroll.grade || '',
            status: enroll.status || 'Active'
          }
        })

        setGradeList(list)
      } catch (err) {
        console.error('Failed to load grades:', err)
        setMessage({ text: 'Error fetching grade records.', type: 'error' })

        // Local fallback
        const list = enrollments
          .filter(e => e.course_id === selectedCourseId)
          .map(enroll => {
            const student = students.find(s => s.id === enroll.student_id)
            return {
              enrollmentId: enroll.id,
              studentId: enroll.student_id,
              studentName: student ? `${student.first_name} ${student.last_name}` : 'Unknown Student',
              rollNumber: student ? student.roll_number : 'N/A',
              class: student ? student.class_name : 'N/A',
              grade: enroll.grade || '',
              status: enroll.status || 'Active'
            }
          })
        setGradeList(list)
      } finally {
        setIsLoading(false)
      }
    }

    loadGrades()
  }, [selectedCourseId, enrollments, students, dbStatus.connected])

  const handleGradeChange = (enrollmentId, newGrade) => {
    setGradeList(prev => 
      prev.map(row => row.enrollmentId === enrollmentId ? { ...row, grade: newGrade } : row)
    )
  }

  const handleStatusChange = (enrollmentId, newStatus) => {
    setGradeList(prev => 
      prev.map(row => row.enrollmentId === enrollmentId ? { ...row, status: newStatus } : row)
    )
  }

  const handleSave = async () => {
    if (!selectedCourseId) return
    setIsLoading(true)
    setMessage({ text: '', type: '' })

    const updates = gradeList.map(row => ({
      id: row.enrollmentId,
      grade: row.grade || null,
      status: row.status
    }))

    try {
      await onSaveGrades(updates, selectedCourseId)
      setMessage({ text: 'Academic grades saved successfully!', type: 'success' })
      setTimeout(() => setMessage({ text: '', type: '' }), 3000)
    } catch (err) {
      console.error(err)
      setMessage({ text: 'Failed to update grades in database.', type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="grade-manager">
      <header className="view-header">
        <div>
          <h2>Grades & Academic Standing</h2>
          <p className="subtitle">Evaluate and record student performance indices by course.</p>
        </div>
      </header>

      {/* Select Course dropdown */}
      <div className="filter-bar border-bottom-none">
        <div className="filter-selectors inline-filters">
          <div className="selector-group">
            <label>Course Select</label>
            <select 
              value={selectedCourseId} 
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="styled-input-select"
            >
              <option value="">-- Choose Course --</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.course_name} ({c.course_code})</option>
              ))}
            </select>
          </div>
        </div>

        {selectedCourseId && gradeList.length > 0 && (
          <button 
            className="primary-btn" 
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? <RefreshCw size={16} className="spin" /> : <Check size={16} />}
            <span>Save Grades</span>
          </button>
        )}
      </div>

      {/* Notifications */}
      {message.text && (
        <div className={`notification-banner ${message.type}`}>
          <span>{message.text}</span>
        </div>
      )}

      {/* Grades Sheet Table */}
      {!selectedCourseId ? (
        <div className="empty-panel-state card-glow min-h-350">
          <Star size={48} className="muted-icon" />
          <h3>No Course Selected</h3>
          <p>Please select an academic course above to list its enrolled students and record grades.</p>
        </div>
      ) : isLoading ? (
        <div className="loading-state card-glow min-h-350">
          <RefreshCw size={32} className="spin accent-color" />
          <p>Loading enrollees & transcripts...</p>
        </div>
      ) : gradeList.length === 0 ? (
        <div className="empty-panel-state card-glow min-h-350">
          <ShieldAlert size={48} className="warning-icon" />
          <h3>No Enrolled Students</h3>
          <p>No active student enrollments found for this course. Enroll students first in the Courses tab.</p>
        </div>
      ) : (
        <div className="table-container card-glow animate-fade-in">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Roll Number</th>
                <th>Class</th>
                <th>Enrolled Status</th>
                <th className="text-right width-180">Performance Grade</th>
              </tr>
            </thead>
            <tbody>
              {gradeList.map(row => (
                <tr key={row.enrollmentId}>
                  <td><strong>{row.studentName}</strong></td>
                  <td><code className="roll-badge">{row.rollNumber}</code></td>
                  <td>{row.class}</td>
                  <td>
                    <select
                      value={row.status}
                      onChange={(e) => handleStatusChange(row.enrollmentId, e.target.value)}
                      className="table-select-mini"
                    >
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="Dropped">Dropped</option>
                    </select>
                  </td>
                  <td className="text-right">
                    <select
                      value={row.grade}
                      onChange={(e) => handleGradeChange(row.enrollmentId, e.target.value)}
                      className={`grade-dropdown-selector ${row.grade ? row.grade.charAt(0) : 'empty'}`}
                    >
                      <option value="">No Grade Yet</option>
                      <option value="A+">A+ (Excellent)</option>
                      <option value="A">A (Excellent)</option>
                      <option value="A-">A- (Very Good)</option>
                      <option value="B+">B+ (Very Good)</option>
                      <option value="B">B (Good)</option>
                      <option value="B-">B- (Good)</option>
                      <option value="C+">C+ (Average)</option>
                      <option value="C">C (Average)</option>
                      <option value="D">D (Pass)</option>
                      <option value="F">F (Fail)</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
