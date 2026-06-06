import { useState, useRef, useMemo } from 'react'
import { 
  Search, 
  Edit2, 
  Trash2, 
  Eye, 
  X,
  UserPlus,
  Phone,
  Mail,
  Layers,
  FileSpreadsheet,
  Upload,
  AlertCircle,
  Check,
  BookOpen,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  Plus,
  GripVertical
} from 'lucide-react'

export default function StudentManager({ students, onAdd, onBulkAdd, onUpdate, onDelete }) {
  const [searchTerm, setSearchTerm] = useState('')
  
  // Collapsible batch cards states (false = expanded, true = collapsed)
  const [collapsedBatches, setCollapsedBatches] = useState({
    elite1: false,
    elite2: false,
    elite3: false,
    normal: false
  })

  // Drag and drop states
  const [draggedStudent, setDraggedStudent] = useState(null)
  const [dragOverBatch, setDragOverBatch] = useState(null)

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('add') // 'add' | 'edit' | 'view'
  const [selectedStudent, setSelectedStudent] = useState(null)
  
  // Import tab selection: 'manual' | 'csv'
  const [importType, setImportType] = useState('manual')

  // CSV parsing state
  const [csvFile, setCsvFile] = useState(null)
  const [csvPreview, setCsvPreview] = useState([])
  const [csvError, setCsvError] = useState('')
  const fileInputRef = useRef(null)

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    roll_no: '',
    official_email: '',
    personal_email: '',
    mobile_number: '',
    student_group: 'Normal',
    batch: '',
    department: '',
    degree: 'B.Tech'
  })

  // Separate students into batches
  const batches = useMemo(() => {
    const filterBySearch = (list) => {
      return list.filter(student => {
        const fullName = (student.name || '').toLowerCase()
        const rollNo = (student.roll_no || '').toLowerCase()
        const email = (student.official_email || '').toLowerCase()
        
        return (
          fullName.includes(searchTerm.toLowerCase()) ||
          email.includes(searchTerm.toLowerCase()) ||
          rollNo.includes(searchTerm.toLowerCase())
        )
      })
    }

    return {
      elite1: filterBySearch(students.filter(s => s.student_group === 'Elite' && String(s.batch) === '1')),
      elite2: filterBySearch(students.filter(s => s.student_group === 'Elite' && String(s.batch) === '2')),
      elite3: filterBySearch(students.filter(s => s.student_group === 'Elite' && String(s.batch) === '3')),
      normal: filterBySearch(students.filter(s => s.student_group === 'Normal' || s.student_group === 'General' || !s.student_group))
    }
  }, [students, searchTerm])

  const toggleCollapse = (batchKey) => {
    setCollapsedBatches(prev => ({
      ...prev,
      [batchKey]: !prev[batchKey]
    }))
  }

  const handleOpenAddModal = () => {
    setModalMode('add')
    setImportType('manual')
    setCsvFile(null)
    setCsvPreview([])
    setCsvError('')
    setFormData({
      name: '',
      roll_no: '',
      official_email: '',
      personal_email: '',
      mobile_number: '',
      student_group: 'Normal',
      batch: '',
      department: '',
      degree: 'B.Tech'
    })
    setIsModalOpen(true)
  }

  // Pre-fill fields when clicking the "+" button on specific table card headers
  const handleOpenAddModalWithBatch = (group, subBatch) => {
    setModalMode('add')
    setImportType('manual')
    setCsvFile(null)
    setCsvPreview([])
    setCsvError('')
    setFormData({
      name: '',
      roll_no: '',
      official_email: '',
      personal_email: '',
      mobile_number: '',
      student_group: group,
      batch: subBatch ? String(subBatch) : '',
      department: '',
      degree: 'B.Tech'
    })
    setIsModalOpen(true)
  }

  const handleOpenEditModal = (student) => {
    setModalMode('edit')
    setSelectedStudent(student)
    setFormData({
      name: student.name || '',
      roll_no: student.roll_no || '',
      official_email: student.official_email || '',
      personal_email: student.personal_email || '',
      mobile_number: student.mobile_number || '',
      student_group: student.student_group || 'Normal',
      batch: student.batch ? String(student.batch) : '',
      department: student.department || '',
      degree: student.degree || 'B.Tech'
    })
    setIsModalOpen(true)
  }

  const handleOpenViewModal = (student) => {
    setModalMode('view')
    setSelectedStudent(student)
    setIsModalOpen(true)
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    
    if (name === 'student_group' && value === 'Normal') {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        batch: ''
      }))
    } else if (name === 'student_group' && value === 'Elite' && !formData.batch) {
      setFormData(prev => ({
        ...prev,
        [name]: value,
        batch: '1'
      }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
  }

  // CSV Text Parser
  const parseCSVText = (text) => {
    const lines = text.split(/\r?\n/)
    if (lines.length < 2) throw new Error('CSV file must contain a header and at least one row.')
    
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/^["']|["']$/g, ''))
    
    const requiredHeaders = ['name', 'roll_no', 'official_email']
    const missing = requiredHeaders.filter(h => !headers.includes(h))
    
    if (missing.length > 0) {
      throw new Error(`CSV is missing required columns: ${missing.join(', ')}`)
    }

    const parsed = []
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim()
      if (!line) continue
      
      const values = line.split(',').map(v => v.trim().replace(/^["']|["']$/g, ''))
      
      const record = {}
      headers.forEach((header, index) => {
        if (index < values.length) {
          record[header] = values[index] || null
        }
      })
      
      record.student_group = record.student_group || 'Normal'
      record.degree = record.degree || 'B.Tech'
      
      if (record.student_group === 'Normal') {
        record.batch = null
      } else if (record.student_group === 'Elite' && !record.batch) {
        record.batch = '1'
      }

      parsed.push(record)
    }

    return parsed
  }

  const handleCsvFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    setCsvFile(file)
    setCsvError('')
    setCsvPreview([])

    const reader = new FileReader()
    reader.onload = (event) => {
      try {
        const text = event.target.result
        const data = parseCSVText(text)
        setCsvPreview(data)
      } catch (err) {
        setCsvError(err.message)
      }
    }
    reader.readAsText(file)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (modalMode === 'add') {
      if (importType === 'manual') {
        const payload = {
          ...formData,
          batch: formData.student_group === 'Elite' ? formData.batch : null
        }
        onAdd(payload)
      } else {
        if (csvPreview.length === 0) return
        onBulkAdd(csvPreview)
      }
    } else if (modalMode === 'edit') {
      const payload = {
        ...formData,
        batch: formData.student_group === 'Elite' ? formData.batch : null
      }
      onUpdate(selectedStudent.student_id, payload)
    }
    
    setIsModalOpen(false)
  }

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this student record?')) {
      onDelete(id)
    }
  }

  // --- DRAG AND DROP HANDLERS ---
  const handleDragStart = (e, student) => {
    setDraggedStudent(student)
    e.dataTransfer.setData('text/plain', String(student.student_id))
    e.dataTransfer.effectAllowed = 'move'
  }

  const handleDragEnd = () => {
    setDraggedStudent(null)
    setDragOverBatch(null)
  }

  const handleDragOver = (e, batchKey) => {
    e.preventDefault()
    if (dragOverBatch !== batchKey) {
      setDragOverBatch(batchKey)
    }
  }

  const handleDragLeave = () => {
    setDragOverBatch(null)
  }

  const handleDrop = (e, targetGroup, targetSubBatch) => {
    e.preventDefault()
    setDragOverBatch(null)
    
    if (!draggedStudent) return
    
    const targetSubBatchStr = targetSubBatch ? String(targetSubBatch) : null
    const currentSubBatchStr = draggedStudent.batch ? String(draggedStudent.batch) : null
    
    // If dropped on the same batch, ignore
    if (draggedStudent.student_group === targetGroup && currentSubBatchStr === targetSubBatchStr) {
      return
    }
    
    const updatedPayload = {
      name: draggedStudent.name,
      roll_no: draggedStudent.roll_no,
      official_email: draggedStudent.official_email,
      personal_email: draggedStudent.personal_email,
      mobile_number: draggedStudent.mobile_number,
      student_group: targetGroup,
      batch: targetGroup === 'Elite' ? targetSubBatchStr : null,
      department: draggedStudent.department,
      degree: draggedStudent.degree
    }
    
    onUpdate(draggedStudent.student_id, updatedPayload)
  }

  const getInitials = (name) => {
    if (!name) return 'S'
    const parts = name.trim().split(/\s+/)
    if (parts.length > 1) {
      return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
    }
    return parts[0].substring(0, 2).toUpperCase()
  }

  // Render a single collapsible batch table card
  const renderBatchTable = (batchKey, title, list, subtitle, groupType, subBatchNum) => {
    const isCollapsed = collapsedBatches[batchKey]
    const isDragOver = dragOverBatch === batchKey
    
    return (
      <div 
        className={`batch-table-card card-glow ${isCollapsed ? 'collapsed' : ''} ${isDragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => handleDragOver(e, batchKey)}
        onDragLeave={handleDragLeave}
        onDrop={(e) => handleDrop(e, groupType, subBatchNum)}
      >
        <div 
          className="batch-table-header" 
          onClick={() => toggleCollapse(batchKey)}
          style={{ cursor: 'pointer', userSelect: 'none' }}
        >
          <div className="header-meta-group">
            <button 
              className="icon-btn-collapse" 
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(batchKey);
              }}
              title={isCollapsed ? 'Expand Table' : 'Collapse Table'}
            >
              {isCollapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
            </button>
            <h3>{title}</h3>
            <span className="batch-count-pill">{list.length} Students</span>
            
            {/* Quick Registration Shortcut button inside header */}
            <button
              className="icon-btn-add-shortcut"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenAddModalWithBatch(groupType, subBatchNum);
              }}
              title={`Register Student directly into ${title}`}
            >
              <Plus size={14} />
            </button>
          </div>
          <p className="panel-desc" style={{ paddingLeft: '28px' }}>{subtitle}</p>
        </div>

        {!isCollapsed && (
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th className="drag-handle-col"></th>
                  <th>Student</th>
                  <th>Roll Number</th>
                  <th>Degree / Dept</th>
                  <th>Mobile Number</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map(student => {
                  return (
                    <tr 
                      key={student.student_id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, student)}
                      onDragEnd={handleDragEnd}
                      className="draggable-student-row"
                      data-dragging={draggedStudent && draggedStudent.student_id === student.student_id ? 'true' : 'false'}
                    >
                      <td className="drag-handle-cell">
                        <GripVertical size={14} className="drag-handle-icon" />
                      </td>
                      <td>
                        <div className="student-profile-cell">
                          <div className="student-avatar-initials">
                            {getInitials(student.name)}
                          </div>
                          <div className="student-profile-info">
                            <span className="student-name-text">{student.name}</span>
                            <span className="student-email-text">{student.official_email}</span>
                          </div>
                        </div>
                      </td>
                      <td><code className="roll-badge">{student.roll_no}</code></td>
                      <td>
                        <span className="font-size-11">
                          {student.degree} • {student.department || 'General'}
                        </span>
                      </td>
                      <td>{student.mobile_number || '-'}</td>
                      <td>
                        <div className="action-buttons-group">
                          <button 
                            className="action-btn view" 
                            title="View Details"
                            onClick={() => handleOpenViewModal(student)}
                          >
                            <Eye size={14} />
                          </button>
                          <button 
                            className="action-btn edit" 
                            title="Edit Details"
                            onClick={() => handleOpenEditModal(student)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            className="action-btn delete" 
                            title="Remove Record"
                            onClick={() => handleDelete(student.student_id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
                {list.length === 0 && (
                  <tr>
                    <td colSpan="6" className="text-center empty-row">
                      No active student records match search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="student-manager">
      <header className="view-header">
        <div>
          <h2>Student Directory</h2>
          <p className="subtitle">View and update student cohort profiles and batch registries.</p>
        </div>
        <button className="primary-btn" onClick={handleOpenAddModal}>
          <UserPlus size={16} />
          <span>Register Student</span>
        </button>
      </header>

      {/* Directory Filters bar */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search by name, email, roll no..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Renders Separate Collapsible Cohort Grid Tables */}
      <div className="batch-tables-grid">
        {renderBatchTable("elite1", "Elite - Batch 1", batches.elite1, "Students in Elite training block 1.", "Elite", 1)}
        {renderBatchTable("elite2", "Elite - Batch 2", batches.elite2, "Students in Elite training block 2.", "Elite", 2)}
        {renderBatchTable("elite3", "Elite - Batch 3", batches.elite3, "Students in Elite training block 3.", "Elite", 3)}
        {renderBatchTable("normal", "Normal Cohort", batches.normal, "Students registered in standard cohort batches.", "Normal", null)}
      </div>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-container glassmorphic max-w-lg">
            <header className="modal-header">
              <h3>
                {modalMode === 'add' && 'Register Student(s)'}
                {modalMode === 'edit' && 'Edit Student Record'}
                {modalMode === 'view' && 'Student Profile Details'}
              </h3>
              <button className="icon-btn-close" onClick={() => setIsModalOpen(false)}>
                <X size={18} />
              </button>
            </header>

            {modalMode === 'view' ? (
              // VIEW MODE
              <div className="modal-body student-view-profile">
                <div className="view-profile-header">
                  <div className="view-profile-avatar-initials">
                    {getInitials(selectedStudent.name)}
                  </div>
                  <h3>{selectedStudent.name}</h3>
                  <code className="roll-badge-large">{selectedStudent.roll_no}</code>
                </div>

                <div className="profile-details-grid">
                  <div className="detail-item">
                    <Mail size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Official Email</span>
                      <span className="detail-value">{selectedStudent.official_email || 'Not provided'}</span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <Mail size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Personal Email</span>
                      <span className="detail-value">{selectedStudent.personal_email || 'Not provided'}</span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <Phone size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Mobile Number</span>
                      <span className="detail-value">{selectedStudent.mobile_number || 'Not provided'}</span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <Layers size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Cohort Allocation</span>
                      <span className="detail-value text-capitalize">
                        {selectedStudent.student_group} {selectedStudent.batch ? `(Batch ${selectedStudent.batch})` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <BookOpen size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Department</span>
                      <span className="detail-value">{selectedStudent.department || 'Not provided'}</span>
                    </div>
                  </div>

                  <div className="detail-item">
                    <GraduationCap size={15} className="detail-icon" />
                    <div>
                      <span className="detail-label">Degree</span>
                      <span className="detail-value">{selectedStudent.degree || 'Not provided'}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              // ADD & EDIT FORM / CSV IMPORT
              <div className="modal-body-container">
                {modalMode === 'add' && (
                  <div className="import-tabs">
                    <button 
                      className={`tab-btn ${importType === 'manual' ? 'active' : ''}`}
                      onClick={() => setImportType('manual')}
                    >
                      <UserPlus size={14} />
                      Manual Entry
                    </button>
                    <button 
                      className={`tab-btn ${importType === 'csv' ? 'active' : ''}`}
                      onClick={() => setImportType('csv')}
                    >
                      <FileSpreadsheet size={14} />
                      CSV Bulk Upload
                    </button>
                  </div>
                )}

                {modalMode === 'add' && importType === 'csv' ? (
                  // CSV PARSER IMPORT TAB
                  <div className="csv-upload-section">
                    <div 
                      className="upload-dropzone"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={32} className="upload-icon" />
                      <p className="upload-title">Click to upload or drag & drop CSV file</p>
                      <p className="upload-desc">Accepts .csv format file only</p>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleCsvFileSelect} 
                        accept=".csv" 
                        style={{ display: 'none' }}
                      />
                    </div>

                    {csvFile && (
                      <div className="selected-file-badge">
                        <Check size={14} className="text-success" />
                        <span>Selected file: <strong>{csvFile.name}</strong></span>
                      </div>
                    )}

                    {csvError && (
                      <div className="csv-error-message">
                        <AlertCircle size={14} className="err-icon" />
                        <span>{csvError}</span>
                      </div>
                    )}

                    {csvPreview.length > 0 && (
                      <div className="csv-preview-table-container">
                        <h4>Parsed Preview ({csvPreview.length} Students)</h4>
                        <div className="preview-table-scroll">
                          <table className="mini-preview-table">
                            <thead>
                              <tr>
                                <th>Name</th>
                                <th>Roll No</th>
                                <th>Email</th>
                                <th>Group</th>
                                <th>Batch</th>
                              </tr>
                            </thead>
                            <tbody>
                              {csvPreview.map((row, idx) => (
                                <tr key={idx}>
                                  <td>{row.name}</td>
                                  <td><code>{row.roll_no}</code></td>
                                  <td>{row.official_email}</td>
                                  <td>{row.student_group}</td>
                                  <td>{row.batch || '-'}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    <div className="csv-instructions-box">
                      <h5>Required CSV Headers format:</h5>
                      <code>name, roll_no, official_email, personal_email, mobile_number, student_group, batch, department, degree</code>
                    </div>

                    <footer className="form-actions">
                      <button type="button" className="secondary-btn" onClick={() => setIsModalOpen(false)}>
                        Cancel
                      </button>
                      <button 
                        type="button" 
                        className="primary-btn"
                        disabled={csvPreview.length === 0}
                        onClick={handleSubmit}
                      >
                        Import {csvPreview.length} Students
                      </button>
                    </footer>
                  </div>
                ) : (
                  // MANUAL FORM (ADD / EDIT)
                  <form onSubmit={handleSubmit} className="modal-body-form">
                    <div className="form-group">
                      <label>Student Full Name</label>
                      <input 
                        type="text" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleInputChange} 
                        required 
                        placeholder="YUVAN RAJA V"
                      />
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Roll Number</label>
                        <input 
                          type="text" 
                          name="roll_no" 
                          value={formData.roll_no} 
                          onChange={handleInputChange} 
                          required 
                          placeholder="23AIB62"
                        />
                      </div>
                      <div className="form-group">
                        <label>Official Email</label>
                        <input 
                          type="email" 
                          name="official_email" 
                          value={formData.official_email} 
                          onChange={handleInputChange} 
                          required 
                          placeholder="yuvan.raja@institution.edu"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Personal Email</label>
                        <input 
                          type="email" 
                          name="personal_email" 
                          value={formData.personal_email} 
                          onChange={handleInputChange} 
                          placeholder="yuvan.personal@gmail.com"
                        />
                      </div>
                      <div className="form-group">
                        <label>Mobile Number</label>
                        <input 
                          type="tel" 
                          name="mobile_number" 
                          value={formData.mobile_number} 
                          onChange={handleInputChange} 
                          placeholder="+91 9876543210"
                        />
                      </div>
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Cohort Group</label>
                        <select name="student_group" value={formData.student_group} onChange={handleInputChange}>
                          <option value="Normal">Normal Batch</option>
                          <option value="Elite">Elite Batch</option>
                        </select>
                      </div>
                      {formData.student_group === 'Elite' && (
                        <div className="form-group">
                          <label>Elite Batch</label>
                          <select 
                            name="batch" 
                            value={formData.batch} 
                            onChange={handleInputChange}
                            required
                          >
                            <option value="1">Batch 1</option>
                            <option value="2">Batch 2</option>
                            <option value="3">Batch 3</option>
                          </select>
                        </div>
                      )}
                    </div>

                    <div className="form-row">
                      <div className="form-group">
                        <label>Department</label>
                        <input 
                          type="text" 
                          name="department" 
                          value={formData.department} 
                          onChange={handleInputChange} 
                          placeholder="AI & DS"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label>Degree</label>
                        <input 
                          type="text" 
                          name="degree" 
                          value={formData.degree} 
                          onChange={handleInputChange} 
                          placeholder="B.Tech"
                          required
                        />
                      </div>
                    </div>

                    <footer className="form-actions">
                      <button type="button" className="secondary-btn" onClick={() => setIsModalOpen(false)}>
                        Cancel
                      </button>
                      <button type="submit" className="primary-btn">
                        Save Student
                      </button>
                    </footer>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
