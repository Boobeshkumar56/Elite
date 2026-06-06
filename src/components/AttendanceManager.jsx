import React, { useState, useEffect } from 'react'
import { Calendar, CheckCircle2, XCircle, Award, Check, RefreshCw, ShieldAlert } from 'lucide-react'
import { supabase } from '../lib/supabaseClient'

export default function AttendanceManager({ 
  students, 
  attendance = [],
  onSaveAttendance,
  dbStatus
}) {
  const [selectedBatch, setSelectedBatch] = useState('') // Default to empty to show summary dashboard initially
  const [selectedDate, setSelectedDate] = useState(() => {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })
  const [attendanceSheet, setAttendanceSheet] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })
  const [isEditing, setIsEditing] = useState(true)

  // Find students matching the selected batch
  const batchStudents = React.useMemo(() => {
    if (!selectedBatch) return []
    
    return students.filter(student => {
      if (selectedBatch.startsWith('Elite-')) {
        const sub = selectedBatch.split('-')[1]
        return student.student_group === 'Elite' && String(student.batch) === sub
      } else {
        if (selectedBatch === 'Normal') {
          return student.student_group === 'Normal' || student.student_group === 'General' || !student.student_group
        }
        return student.student_group === selectedBatch
      }
    })
  }, [selectedBatch, students])

  // Calculate submission status and metrics for all batches for the selected date
  const batchSummary = React.useMemo(() => {
    const dayRecords = attendance.filter(a => a.attendance_date === selectedDate)
    
    const getBatchStats = (batchKey, group, batchNum) => {
      const batchStudents = students.filter(student => {
        if (group === 'Elite') {
          return student.student_group === 'Elite' && String(student.batch) === String(batchNum)
        } else {
          return student.student_group === 'Normal' || student.student_group === 'General' || !student.student_group
        }
      })
      
      const total = batchStudents.length
      if (total === 0) {
        return { 
          key: batchKey, 
          title: group === 'Elite' ? `Elite - Batch ${batchNum}` : 'Normal Batch',
          total: 0, 
          marked: 0, 
          present: 0, 
          absent: 0, 
          od: 0, 
          status: 'No Students' 
        }
      }
      
      const studentIds = batchStudents.map(s => s.student_id)
      const markedRecords = dayRecords.filter(r => studentIds.includes(r.student_id))
      
      const marked = markedRecords.length
      const present = markedRecords.filter(r => r.status === 'Present').length
      const absent = markedRecords.filter(r => r.status === 'Absent').length
      const od = markedRecords.filter(r => r.status === 'OD' || r.status === 'Leave').length
      
      let status = 'Pending'
      if (marked === total) {
        status = 'Submitted'
      } else if (marked > 0) {
        status = 'In Progress'
      }
      
      return {
        key: batchKey,
        title: group === 'Elite' ? `Elite - Batch ${batchNum}` : 'Normal Batch',
        group,
        batchNum,
        total,
        marked,
        present,
        absent,
        od,
        status
      }
    }

    return [
      getBatchStats('Elite-1', 'Elite', 1),
      getBatchStats('Elite-2', 'Elite', 2),
      getBatchStats('Elite-3', 'Elite', 3),
      getBatchStats('Normal', 'Normal', null)
    ]
  }, [students, attendance, selectedDate])

  // Load attendance records for the selected batch and date
  useEffect(() => {
    if (!selectedBatch || !selectedDate) {
      Promise.resolve().then(() => setAttendanceSheet([]))
      return
    }

    const loadAttendance = async () => {
      setIsLoading(true)
      setMessage({ text: '', type: '' })
      
      try {
        let records = []
        
        if (dbStatus.connected) {
          const studentIds = batchStudents.map(s => s.student_id)
          
          if (studentIds.length > 0) {
            // Fetch from Supabase using user's column: attendance_date
            const { data, error } = await supabase
              .from('attendance')
              .select('*')
              .eq('attendance_date', selectedDate)
              .in('student_id', studentIds)
              
            if (error) throw error
            records = data || []
          }
        }

        // Map batch students to their attendance state
        const sheet = batchStudents.map(student => {
          const record = records.find(r => r.student_id === student.student_id)
          return {
            studentId: student.student_id,
            rollNumber: student.roll_no,
            name: student.name,
            status: record ? (record.status === 'Leave' ? 'OD' : record.status) : 'Present', // Map 'Leave' to 'OD' for UI
            remarks: record ? record.remarks || '' : '',
            existingRecordId: record ? record.attendance_id : null
          }
        })

        // Check if there are any existing records to decide edit vs view mode
        const hasExisting = sheet.some(row => row.existingRecordId !== null)
        setIsEditing(!hasExisting)
        setAttendanceSheet(sheet)
      } catch (err) {
        console.error('Failed to load attendance:', err)
        setMessage({ text: 'Error loading attendance logs.', type: 'error' })
        
        // Fallback local setup even on error
        const sheet = batchStudents.map(student => ({
          studentId: student.student_id,
          rollNumber: student.roll_no,
          name: student.name,
          status: 'Present',
          remarks: '',
          existingRecordId: null
        }))
        setIsEditing(true)
        setAttendanceSheet(sheet)
      } finally {
        setIsLoading(false)
      }
    }

    loadAttendance()
  }, [selectedBatch, selectedDate, batchStudents, dbStatus.connected])

  const handleStatusChange = (studentId, newStatus) => {
    setAttendanceSheet(prev => 
      prev.map(row => {
        if (row.studentId === studentId) {
          const remarks = newStatus === 'OD' ? (row.remarks || 'Placement Activity') : ''
          return { ...row, status: newStatus, remarks }
        }
        return row
      })
    )
  }

  const handleRemarksChange = (studentId, text) => {
    setAttendanceSheet(prev => 
      prev.map(row => row.studentId === studentId ? { ...row, remarks: text } : row)
    )
  }

  const handleSave = async () => {
    if (!selectedBatch) return
    
    setIsLoading(true)
    setMessage({ text: '', type: '' })

    const recordsToSave = attendanceSheet.map(row => {
      const record = {
        student_id: row.studentId,
        attendance_date: selectedDate,
        status: row.status === 'OD' ? 'Leave' : row.status, // Map 'OD' to 'Leave' for Supabase CHECK constraint
        remarks: row.status === 'OD' ? row.remarks : null
      }
      if (row.existingRecordId) {
        record.attendance_id = row.existingRecordId
      }
      return record
    })

    try {
      await onSaveAttendance(recordsToSave, selectedBatch, selectedDate)
      setMessage({ text: 'Attendance register saved successfully!', type: 'success' })
      setIsEditing(false)
      
      // Auto-clear message after 3 seconds
      setTimeout(() => setMessage({ text: '', type: '' }), 3000)
    } catch (err) {
      console.error(err)
      setMessage({ text: 'Failed to save attendance records.', type: 'error' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="attendance-manager animate-fade-in">
      <header className="view-header">
        <div>
          <h2>Attendance Ledger</h2>
          <p className="subtitle">
            {selectedBatch ? (
              <span>
                Editing ledger for <strong>{selectedBatch.replace('-', ' - ')}</strong> •{' '}
                <button 
                  onClick={() => setSelectedBatch('')} 
                  className="subtitle-back-btn"
                >
                  Back to batch summary
                </button>
              </span>
            ) : (
              'Select batch group to roll-call daily attendance sheets.'
            )}
          </p>
        </div>
      </header>

      {/* Selector Controls bar */}
      <div className="filter-bar border-bottom-none">
        <div className="filter-selectors inline-filters">
          <div className="selector-group">
            <label>Batch Selection</label>
            <select 
              value={selectedBatch} 
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="styled-input-select"
            >
              <option value="">-- Choose Batch --</option>
              <option value="Elite-1">Elite - Batch 1</option>
              <option value="Elite-2">Elite - Batch 2</option>
              <option value="Elite-3">Elite - Batch 3</option>
              <option value="Normal">Normal Batch</option>
            </select>
          </div>

          <div className="selector-group">
            <label>Roll Date</label>
            <div className="date-input-wrapper">
              <Calendar size={16} className="date-icon" />
              <input 
                type="date" 
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                onClick={(e) => e.target.showPicker && e.target.showPicker()}
                className="styled-input-date"
              />
            </div>
          </div>
        </div>

        {selectedBatch && batchStudents.length > 0 && (
          <div className="action-button-container" style={{ display: 'flex', gap: '8px' }}>
            {!isEditing ? (
              <button 
                className="secondary-btn" 
                onClick={() => setIsEditing(true)}
              >
                <span>Edit Ledger</span>
              </button>
            ) : (
              <button 
                className="primary-btn" 
                onClick={handleSave}
                disabled={isLoading}
              >
                {isLoading ? <RefreshCw size={16} className="spin" /> : <Check size={16} />}
                <span>Save Ledger</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Notifications */}
      {message.text && (
        <div className={`notification-banner ${message.type}`}>
          <span>{message.text}</span>
        </div>
      )}

      {/* Attendance Sheet Table or Summary Dashboard */}
      {!selectedBatch ? (
        <div className="attendance-dashboard">
          <div className="dashboard-summary-header">
            <h3>
              Status for{' '}
              {(() => {
                if (!selectedDate) return 'Invalid Date';
                const d = new Date(selectedDate);
                if (isNaN(d.getTime())) return 'Invalid Date';
                return d.toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                });
              })()}
            </h3>
            <p className="panel-desc">
              Summary of attendance submissions across all batches on this date.
            </p>
          </div>

          <div className="batch-status-grid">
            {batchSummary.map((batch) => (
              <div
                key={batch.key}
                className={`batch-status-card card-glow ${batch.status.toLowerCase().replace(' ', '-')}`}
                onClick={() => setSelectedBatch(batch.key)}
                style={{ cursor: 'pointer' }}
              >
                <div className="batch-status-header">
                  <h4>{batch.title}</h4>
                  <span className={`status-badge ${batch.status.toLowerCase().replace(' ', '-')}`}>
                    {batch.status}
                  </span>
                </div>

                <div className="batch-status-body">
                  <div className="status-detail-row">
                    <span className="detail-label">Total Students</span>
                    <span className="detail-value">{batch.total}</span>
                  </div>

                  {batch.marked > 0 && (
                    <div className="status-breakdown">
                      <div className="breakdown-bar">
                        <div
                          className="segment present"
                          style={{ width: `${(batch.present / batch.total) * 100}%` }}
                          title={`Present: ${batch.present}`}
                        ></div>
                        <div
                          className="segment od"
                          style={{ width: `${(batch.od / batch.total) * 100}%` }}
                          title={`OD: ${batch.od}`}
                        ></div>
                        <div
                          className="segment absent"
                          style={{ width: `${(batch.absent / batch.total) * 100}%` }}
                          title={`Absent: ${batch.absent}`}
                        ></div>
                      </div>
                      <div className="breakdown-labels">
                        <span className="label present">{batch.present} P</span>
                        <span className="label od">{batch.od} OD</span>
                        <span className="label absent">{batch.absent} A</span>
                      </div>
                    </div>
                  )}

                  {batch.marked === 0 && batch.total > 0 && (
                    <p className="status-pending-text">No attendance records filed for this date.</p>
                  )}
                  {batch.total === 0 && (
                    <p className="status-pending-text">No registered students in this batch.</p>
                  )}
                </div>

                <div className="batch-status-footer">
                  <span className="text-btn">
                    {batch.status === 'Pending' ? 'Mark Attendance' : 'View & Edit Ledger'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : isLoading ? (
        <div className="loading-state card-glow min-h-350">
          <RefreshCw size={32} className="spin accent-color" />
          <p>Fetching cohort directories...</p>
        </div>
      ) : batchStudents.length === 0 ? (
        <div className="empty-panel-state card-glow min-h-350">
          <ShieldAlert size={48} className="warning-icon" />
          <h3>No Active Students</h3>
          <p>There are currently no active students registered in this batch.</p>
        </div>
      ) : (
        <div className="table-container-3d">
          <div className="table-container card-glow">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Roll Number</th>
                  <th className="text-center">Attendance Status</th>
                  <th>Remarks / OD Categories</th>
                </tr>
              </thead>
              <tbody>
                {attendanceSheet.map(row => (
                  <tr key={row.studentId}>
                    <td><strong>{row.name}</strong></td>
                    <td><code className="roll-badge">{row.rollNumber}</code></td>
                    <td>
                      <div className="attendance-buttons-container">
                        <button
                          type="button"
                          disabled={!isEditing}
                          onClick={() => isEditing && handleStatusChange(row.studentId, 'Present')}
                          className={`attendance-toggle-btn present ${row.status === 'Present' ? 'active' : ''} ${!isEditing ? 'readonly-mode' : ''}`}
                        >
                          <CheckCircle2 size={15} />
                          <span>Present</span>
                        </button>

                        <button
                          type="button"
                          disabled={!isEditing}
                          onClick={() => isEditing && handleStatusChange(row.studentId, 'Absent')}
                          className={`attendance-toggle-btn absent ${row.status === 'Absent' ? 'active' : ''} ${!isEditing ? 'readonly-mode' : ''}`}
                        >
                          <XCircle size={15} />
                          <span>Absent</span>
                        </button>

                        <button
                          type="button"
                          disabled={!isEditing}
                          onClick={() => isEditing && handleStatusChange(row.studentId, 'OD')}
                          className={`attendance-toggle-btn od ${row.status === 'OD' ? 'active' : ''} ${!isEditing ? 'readonly-mode' : ''}`}
                        >
                          <Award size={15} />
                          <span>OD</span>
                        </button>
                      </div>
                    </td>
                    <td>
                      {row.status === 'OD' ? (
                        (() => {
                          const standardOptions = [
                            'Placement Activity',
                            'Academic Activity',
                            'Sports Representation',
                            'Symposium / Seminar',
                            'Medical Represent'
                          ]
                          const isStandard = standardOptions.includes(row.remarks)
                          const selectValue = isStandard ? row.remarks : (row.remarks ? 'Others' : 'Placement Activity')

                          return (
                            <div className="od-remarks-container">
                              <select
                                value={selectValue}
                                disabled={!isEditing}
                                onChange={(e) => {
                                  const val = e.target.value
                                  if (val === 'Others') {
                                    handleRemarksChange(row.studentId, '')
                                  } else {
                                    handleRemarksChange(row.studentId, val)
                                  }
                                }}
                                className="table-select-mini od-selector"
                              >
                                <option value="Placement Activity">Placement Activity</option>
                                <option value="Academic Activity">Academic Activity</option>
                                <option value="Sports Representation">Sports Representation</option>
                                <option value="Symposium / Seminar">Symposium / Seminar</option>
                                <option value="Medical Represent">Medical Represent</option>
                                <option value="Others">Others (Specify below)</option>
                              </select>
                              
                              {!isStandard && (
                                <input
                                  type="text"
                                  placeholder="Enter custom reason..."
                                  value={row.remarks || ''}
                                  disabled={!isEditing}
                                  onChange={(e) => handleRemarksChange(row.studentId, e.target.value)}
                                  className="table-inline-input inline-od-input"
                                  required
                                />
                              )}
                            </div>
                          )
                        })()
                      ) : (
                        <span className="text-muted font-size-11">None required</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
