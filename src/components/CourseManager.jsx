import { useState, useMemo } from 'react'
import { 
  Plus, 
  UserPlus, 
  Users, 
  X,
  Search,
  BookMarked
} from 'lucide-react'

export default function CourseManager({ 
  courses, 
  students, 
  enrollments, 
  onCreateCourse, 
  onEnrollStudent,
  onRemoveEnrollment 
}) {
  const [searchTerm, setSearchTerm] = useState('')
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false)
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false)
  const [selectedCourse, setSelectedCourse] = useState(null)
  
  // Create Course form state
  const [courseForm, setCourseForm] = useState({
    course_code: '',
    course_name: '',
    description: '',
    teacher_name: '',
    credits: 3
  })

  // Enroll Student form state
  const [enrollForm, setEnrollForm] = useState({
    student_id: '',
    course_id: '',
    grade: 'A',
    status: 'Active'
  })

  // Filter courses based on search
  const filteredCourses = useMemo(() => {
    return courses.filter(c => 
      c.course_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.course_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.teacher_name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [courses, searchTerm])

  // Get enrolled students for a selected course
  const enrolledStudents = useMemo(() => {
    if (!selectedCourse) return []
    return enrollments
      .filter(e => e.course_id === selectedCourse.id)
      .map(e => {
        const student = students.find(s => s.id === e.student_id)
        return {
          enrollmentId: e.id,
          studentId: e.student_id,
          studentName: student ? `${student.first_name} ${student.last_name}` : 'Unknown Student',
          rollNumber: student ? student.roll_number : 'N/A',
          class: student ? student.class_name : 'N/A',
          enrollmentDate: e.enrollment_date,
          grade: e.grade,
          status: e.status
        }
      })
  }, [selectedCourse, enrollments, students])

  // Handle course form submission
  const handleCreateCourse = (e) => {
    e.preventDefault()
    onCreateCourse(courseForm)
    setIsCourseModalOpen(false)
    setCourseForm({
      course_code: '',
      course_name: '',
      description: '',
      teacher_name: '',
      credits: 3
    })
  }

  // Handle enrollment form submission
  const handleEnrollStudent = (e) => {
    e.preventDefault()
    
    // Check if enrollment already exists
    const exists = enrollments.some(
      e => e.student_id === enrollForm.student_id && e.course_id === enrollForm.course_id
    )

    if (exists) {
      alert('This student is already enrolled in this course!')
      return
    }

    onEnrollStudent(enrollForm)
    setIsEnrollModalOpen(false)
    setEnrollForm({
      student_id: '',
      course_id: '',
      grade: 'A',
      status: 'Active'
    })
  }

  const handleOpenEnrollModal = (courseId) => {
    setEnrollForm(prev => ({ ...prev, course_id: courseId }))
    setIsEnrollModalOpen(true)
  }

  return (
    <div className="course-manager">
      <header className="view-header">
        <div>
          <h2>Courses & Academics</h2>
          <p className="subtitle">Manage courses, teachers, and track enrollments.</p>
        </div>
        <div className="header-actions">
          <button className="secondary-btn" onClick={() => setIsEnrollModalOpen(true)}>
            <UserPlus size={16} />
            <span>Enroll Student</span>
          </button>
          <button className="primary-btn" onClick={() => setIsCourseModalOpen(true)}>
            <Plus size={16} />
            <span>New Course</span>
          </button>
        </div>
      </header>

      {/* Search Bar */}
      <div className="filter-bar">
        <div className="search-box">
          <Search size={18} className="search-icon" />
          <input 
            type="text" 
            placeholder="Search courses by name, code or teacher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Courses Layout */}
      <div className="courses-layout-grid">
        {/* Course Catalog */}
        <div className="course-list-panel">
          <div className="courses-grid-view">
            {filteredCourses.map(course => {
              const enrolledCount = enrollments.filter(e => e.course_id === course.id).length
              return (
                <div key={course.id} className="course-card card-glow">
                  <div className="course-card-header">
                    <span className="course-code-badge">{course.course_code}</span>
                    <span className="credits-badge">{course.credits} Credits</span>
                  </div>
                  <h3>{course.course_name}</h3>
                  <p className="course-teacher">Taught by <strong>{course.teacher_name}</strong></p>
                  <p className="course-desc">{course.description || 'No description available for this course.'}</p>
                  
                  <div className="course-card-footer">
                    <span className="enrollment-stat">
                      <Users size={16} />
                      <strong>{enrolledCount}</strong> Enrolled
                    </span>
                    <div className="course-card-actions">
                      <button 
                        className="text-btn" 
                        onClick={() => setSelectedCourse(course)}
                      >
                        Enrolled Lists
                      </button>
                      <button 
                        className="icon-btn-accent" 
                        title="Quick Enroll"
                        onClick={() => handleOpenEnrollModal(course.id)}
                      >
                        <UserPlus size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
            {filteredCourses.length === 0 && (
              <div className="no-courses text-center card-glow">
                <p>No courses match your search.</p>
              </div>
            )}
          </div>
        </div>

        {/* Selected Course's Enrolled Students List Panel */}
        <div className="enrolled-students-panel card-glow">
          {selectedCourse ? (
            <>
              <div className="panel-section-header">
                <div>
                  <span className="small-tag">{selectedCourse.course_code}</span>
                  <h3>Enrolled Directory</h3>
                  <p className="panel-desc">Students enrolled in <strong>{selectedCourse.course_name}</strong>.</p>
                </div>
                <button className="icon-btn-close" onClick={() => setSelectedCourse(null)}>
                  <X size={18} />
                </button>
              </div>

              <div className="enrolled-list-scroll">
                {enrolledStudents.map(student => (
                  <div key={student.enrollmentId} className="enrolled-student-row">
                    <div className="student-profile-mini">
                      <div>
                        <strong>{student.studentName}</strong>
                        <span>{student.rollNumber} • {student.class}</span>
                      </div>
                    </div>
                    <div className="enrolled-student-meta">
                      <span className={`grade-pill ${student.grade ? student.grade.charAt(0) : 'none'}`}>
                        {student.grade || 'NG'}
                      </span>
                      <button 
                        className="icon-delete-mini"
                        title="Unenroll student"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to unenroll ${student.studentName} from this course?`)) {
                            onRemoveEnrollment(student.enrollmentId)
                          }
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
                {enrolledStudents.length === 0 && (
                  <div className="empty-panel-state">
                    <Users size={32} className="muted-icon" />
                    <p>No students enrolled in this course yet.</p>
                    <button 
                      className="primary-btn-sm"
                      onClick={() => handleOpenEnrollModal(selectedCourse.id)}
                    >
                      Enroll Now
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="empty-panel-state fill-container">
              <BookMarked size={48} className="muted-icon" />
              <h3>No Course Selected</h3>
              <p>Click "Enrolled Lists" on any course card to manage its registered students.</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Course Modal */}
      {isCourseModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleCreateCourse} className="modal-container glassmorphic max-w-md">
            <header className="modal-header">
              <h3>Create New Course</h3>
              <button type="button" className="icon-btn-close" onClick={() => setIsCourseModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Course Code</label>
                <input 
                  type="text" 
                  value={courseForm.course_code}
                  onChange={(e) => setCourseForm(prev => ({ ...prev, course_code: e.target.value }))}
                  placeholder="CS-102"
                  required
                />
              </div>

              <div className="form-group">
                <label>Course Name</label>
                <input 
                  type="text" 
                  value={courseForm.course_name}
                  onChange={(e) => setCourseForm(prev => ({ ...prev, course_name: e.target.value }))}
                  placeholder="Data Structures & Algorithms"
                  required
                />
              </div>

              <div className="form-group">
                <label>Teacher Name</label>
                <input 
                  type="text" 
                  value={courseForm.teacher_name}
                  onChange={(e) => setCourseForm(prev => ({ ...prev, teacher_name: e.target.value }))}
                  placeholder="Prof. Charles Babbage"
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Credits</label>
                  <input 
                    type="number" 
                    min="1" 
                    max="5"
                    value={courseForm.credits}
                    onChange={(e) => setCourseForm(prev => ({ ...prev, credits: parseInt(e.target.value) || 3 }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description</label>
                <textarea 
                  rows="3"
                  value={courseForm.description}
                  onChange={(e) => setCourseForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Introduction to lists, queues, stacks, heaps, sorting algorithms, and complexity analysis."
                />
              </div>
            </div>

            <footer className="form-actions">
              <button type="button" className="secondary-btn" onClick={() => setIsCourseModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="primary-btn">
                Create Course
              </button>
            </footer>
          </form>
        </div>
      )}

      {/* Enroll Student Modal */}
      {isEnrollModalOpen && (
        <div className="modal-overlay">
          <form onSubmit={handleEnrollStudent} className="modal-container glassmorphic max-w-md">
            <header className="modal-header">
              <h3>Enroll Student in Course</h3>
              <button type="button" className="icon-btn-close" onClick={() => setIsEnrollModalOpen(false)}>
                <X size={18} />
              </button>
            </header>
            
            <div className="modal-body">
              <div className="form-group">
                <label>Select Course</label>
                <select 
                  value={enrollForm.course_id}
                  onChange={(e) => setEnrollForm(prev => ({ ...prev, course_id: e.target.value }))}
                  required
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>{c.course_name} ({c.course_code})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Select Student</label>
                <select 
                  value={enrollForm.student_id}
                  onChange={(e) => setEnrollForm(prev => ({ ...prev, student_id: e.target.value }))}
                  required
                >
                  <option value="">-- Choose Student --</option>
                  {students.filter(s => s.status === 'Active').map(s => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.roll_number})</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Initial Grade (Optional)</label>
                  <select 
                    value={enrollForm.grade}
                    onChange={(e) => setEnrollForm(prev => ({ ...prev, grade: e.target.value }))}
                  >
                    <option value="">No Grade Yet</option>
                    <option value="A+">A+</option>
                    <option value="A">A</option>
                    <option value="A-">A-</option>
                    <option value="B+">B+</option>
                    <option value="B">B</option>
                    <option value="B-">B-</option>
                    <option value="C+">C+</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                    <option value="F">F</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Enrollment Status</label>
                  <select 
                    value={enrollForm.status}
                    onChange={(e) => setEnrollForm(prev => ({ ...prev, status: e.target.value }))}
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="Dropped">Dropped</option>
                  </select>
                </div>
              </div>
            </div>

            <footer className="form-actions">
              <button type="button" className="secondary-btn" onClick={() => setIsEnrollModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="primary-btn">
                Save Enrollment
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  )
}
