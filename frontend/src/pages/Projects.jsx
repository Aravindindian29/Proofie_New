import React, { useState, useEffect, useRef } from 'react'
import CrushLoader from '../components/CrushLoader'
import { Link } from 'react-router-dom'
import { Plus, FolderOpen, Users, X, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'

const colors = [
  'linear-gradient(135deg,#0A84FF,#5E5CE6)',
  'linear-gradient(135deg,#5E5CE6,#FF375F)',
  'linear-gradient(135deg,#30D158,#0A84FF)',
  'linear-gradient(135deg,#FF9F0A,#FF375F)',
  'linear-gradient(135deg,#FF375F,#5E5CE6)',
  'linear-gradient(135deg,#FFD60A,#FF9F0A)',
]

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ name: '', description: '' })
  const [selectedReviewers, setSelectedReviewers] = useState([])
  const [availableUsers, setAvailableUsers] = useState([])
  const [selectedUsername, setSelectedUsername] = useState('')
  const [showUserDropdown, setShowUserDropdown] = useState(false)
  const [isReviewersExpanded, setIsReviewersExpanded] = useState(false)
  const [reviewerPermissions, setReviewerPermissions] = useState({})
  const [uploadedFiles, setUploadedFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const usernameInputRef = useRef(null)
  const dropdownRef = useRef(null)
  const itemRefs = useRef([])

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && itemRefs.current[highlightedIndex]) {
      itemRefs.current[highlightedIndex].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      })
    }
  }, [highlightedIndex])

  useEffect(() => { fetchProjects() }, [])

  const fetchProjects = async () => {
    try {
      const response = await api.get('/versioning/projects/')
      setProjects(response.data.results || response.data)
    } catch { toast.error('Failed to fetch projects') }
    finally { setLoading(false) }
  }

  const handleCreateProject = async (e) => {
    e.preventDefault()
    try {
      const response = await api.post('/versioning/projects/', {
        ...formData,
        reviewers: selectedReviewers.map(r => r.id)
      })
      setProjects([response.data, ...projects])
      setFormData({ name: '', description: '' })
      setSelectedReviewers([])
      setReviewerPermissions({})
      setUploadedFiles([])
      setShowModal(false)
      toast.success('Project created!')
    } catch (error) {
      console.error('Project creation error:', error)
      const errorMessage = error.response?.data?.detail || 
                          error.response?.data?.name?.[0] || 
                          error.response?.data?.description?.[0] ||
                          error.message || 
                          'Failed to create project'
      toast.error(errorMessage)
    }
  }

  const fetchUsers = async () => {
    try {
      const response = await api.get('/accounts/users/')
      setAvailableUsers(response.data.results || response.data)
    } catch {
      toast.error('Failed to fetch users')
    }
  }

  const filteredUsers = availableUsers
    .filter(user => 
      !selectedReviewers.find(r => r.id === user.id) &&
      (user.username.toLowerCase().includes(selectedUsername.toLowerCase()) ||
       user.email.toLowerCase().includes(selectedUsername.toLowerCase()))
    )

  const handleKeyDown = (e) => {
    if (!showUserDropdown || filteredUsers.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(prev => (prev + 1) % filteredUsers.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(prev => prev <= 0 ? filteredUsers.length - 1 : prev - 1)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (highlightedIndex >= 0 && highlightedIndex < filteredUsers.length) {
        const user = filteredUsers[highlightedIndex]
        setSelectedReviewers([...selectedReviewers, user])
        setReviewerPermissions({ ...reviewerPermissions, [user.id]: { comment: true, approve: false }})
        setSelectedUsername('')
        setShowUserDropdown(false)
        setHighlightedIndex(-1)
      }
    } else if (e.key === 'Escape') {
      setShowUserDropdown(false)
      setHighlightedIndex(-1)
    }
  }

  const getAvatarColor = (username, index, previousColors) => {
    const colors = [
      'linear-gradient(135deg,#5E5CE6,#FF375F)',
      'linear-gradient(135deg,#30D158,#0A84FF)',
      'linear-gradient(135deg,#FF9F0A,#FF375F)',
      'linear-gradient(135deg,#FF375F,#5E5CE6)',
      'linear-gradient(135deg,#FFD60A,#FF9F0A)',
    ]
    let colorIndex = username.charCodeAt(0) % colors.length
    let selectedColor = colors[colorIndex]
    
    if (index > 0 && previousColors.length > 0 && selectedColor === previousColors[index - 1]) {
      let attempts = 0
      do {
        colorIndex = (colorIndex + 1) % colors.length
        selectedColor = colors[colorIndex]
        attempts++
      } while (previousColors.includes(selectedColor) && attempts < colors.length)
    }
    return selectedColor
  }

  const handleFileUpload = (files) => {
    const maxSize = 500 * 1024 * 1024
    const validTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'video/mp4',
      'video/webm',
      'video/quicktime'
    ]
    
    const validFiles = Array.from(files).filter(file => {
      if (file.size > maxSize) {
        toast.error(`${file.name} exceeds 500MB limit`)
        return false
      }
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name} is not a supported file type`)
        return false
      }
      return true
    })
    
    const newFiles = validFiles.map(file => ({
      id: Date.now() + Math.random(),
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
    }))
    
    setUploadedFiles([...uploadedFiles, ...newFiles])
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    handleFileUpload(e.dataTransfer.files)
  }

  const removeFile = (fileId) => {
    setUploadedFiles(uploadedFiles.filter(f => f.id !== fileId))
  }

  const getFileIcon = (fileType) => {
    if (fileType.includes('pdf')) return '📄'
    if (fileType.includes('image')) return '🖼️'
    if (fileType.includes('video')) return '🎬'
    return '📎'
  }

  return (
    <div style={{ padding: '36px 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 36 }}>
        <div className="fade-up">
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.38)', letterSpacing: '0.1em',
            textTransform: 'uppercase', marginBottom: 6 }}>Creative Hub</p>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#fff' }}>
            Projects
          </h1>
        </div>
      </div>

      {loading ? (
        <CrushLoader text="Loading projects..." />
      ) : projects.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {projects.map((project, i) => (
            <Link key={project.id} to={`/projects/${project.id}`} className="glass-card"
              style={{ padding: '24px', textDecoration: 'none', display: 'block' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 18 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14,
                  background: colors[i % colors.length],
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.2rem', fontWeight: 900, color: '#fff',
                  boxShadow: '0 6px 20px rgba(10,132,255,0.3)',
                }}>
                  {project.name?.[0]?.toUpperCase()}
                </div>
                <span className={`badge ${project.is_active ? 'badge-success' : 'badge-danger'}`}>
                  {project.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff', marginBottom: 8 }}>
                {project.name}
              </h3>
              <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.4)', marginBottom: 18, lineHeight: 1.5 }}>
                {project.description || 'No description provided'}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: '0.78rem', color: 'rgba(255,255,255,0.38)' }}>
                  <Users size={13} /> {project.member_count || 0} members
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: '0.78rem', color: 'rgba(255,255,255,0.38)' }}>
                  <Calendar size={13} />
                  {new Date(project.created_at).toLocaleDateString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="glass-card-static" style={{ textAlign: 'center', padding: '80px 40px' }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20, margin: '0 auto 20px',
            background: 'rgba(10,132,255,0.1)', border: '1px solid rgba(10,132,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <FolderOpen size={32} color="#0A84FF" />
          </div>
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>No projects yet</p>
          <button onClick={() => setShowModal(true)} className="btn-primary" style={{ borderRadius: 14 }}>
            <Plus size={18} /> Create your first project
          </button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal-box">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#fff' }}>New Project</h2>
              <button onClick={() => setShowModal(false)} style={{
                width: 32, height: 32, borderRadius: 10, background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.5)',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: 32, height: '100%', alignItems: 'flex-start' }}>
              {/* Left Column - Attachments */}
              <div style={{ width: '380px', display: 'flex', flexDirection: 'column' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)', marginBottom: 8, letterSpacing: '0.06em',
                  textTransform: 'uppercase', textAlign: 'center' }}>Attachments</label>
                
                {/* Drag & Drop Zone */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById('file-input').click()}
                  style={{
                    flex: 1,
                    border: `2px dashed ${isDragging ? '#0A84FF' : 'rgba(255,255,255,0.2)'}`,
                    borderRadius: 12,
                    background: isDragging ? 'rgba(10,132,255,0.1)' : 'rgba(255,255,255,0.02)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '40px 20px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    minHeight: '480px'
                  }}
                >
                  <div style={{
                    width: 64,
                    height: 64,
                    borderRadius: '50%',
                    background: 'rgba(10,132,255,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 16
                  }}>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0A84FF" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="17 8 12 3 7 8"/>
                      <line x1="12" y1="3" x2="12" y2="15"/>
                    </svg>
                  </div>
                  <p style={{ color: '#fff', fontSize: '0.95rem', marginBottom: 8, textAlign: 'center' }}>
                    {isDragging ? 'Drop files here' : 'Click or drag files to upload'}
                  </p>
                  <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.75rem', textAlign: 'center' }}>
                    PDF, Images, Videos up to 500MB
                  </p>
                </div>
                
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept=".pdf,image/*,video/*"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  style={{ display: 'none' }}
                />

                {/* Uploaded Files List */}
                {uploadedFiles.length > 0 && (
                  <div style={{ marginTop: 16, maxHeight: '200px', overflowY: 'auto' }}>
                    {uploadedFiles.map((uploadedFile) => (
                      <div key={uploadedFile.id} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '12px',
                        background: 'rgba(255,255,255,0.05)',
                        borderRadius: 8,
                        marginBottom: 8
                      }}>
                        <div style={{
                          width: 40,
                          height: 40,
                          borderRadius: 8,
                          background: uploadedFile.preview ? `url(${uploadedFile.preview})` : 'rgba(10,132,255,0.1)',
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '1.2rem'
                        }}>
                          {!uploadedFile.preview && getFileIcon(uploadedFile.type)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ color: '#fff', fontSize: '0.85rem', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {uploadedFile.name}
                          </p>
                          <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', margin: '2px 0 0 0' }}>
                            {(uploadedFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); removeFile(uploadedFile.id); }}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 6,
                            background: 'transparent',
                            border: 'none',
                            color: '#ff3b30',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column - Project Details Panel */}
              <div style={{ flex: 1 }}>
                <div style={{ 
                  border: '1px solid rgba(255,255,255,0.1)', 
                  borderRadius: 12, 
                  background: 'rgba(255,255,255,0.02)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16
                }}>
                  {/* Project Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600,
                      color: 'rgba(255,255,255,0.45)', marginBottom: 8, letterSpacing: '0.06em',
                      textTransform: 'uppercase' }}>Project Name</label>
                    <input type="text" value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="input-field" placeholder="e.g. Brand Refresh 2025" required />
                  </div>

                  {/* Reviewers Section */}
                  <div>
                    <div 
                      onClick={() => setIsReviewersExpanded(!isReviewersExpanded)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        cursor: 'pointer',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.05)',
                        marginBottom: isReviewersExpanded ? 12 : 0
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <Users size={18} color="#0A84FF" />
                        <div>
                          <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#fff', margin: 0 }}>
                            Reviewers
                          </h4>
                          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', margin: '2px 0 0 0' }}>
                            {selectedReviewers.length > 0 
                              ? `${selectedReviewers.length} reviewer${selectedReviewers.length > 1 ? 's' : ''} selected` 
                              : 'No reviewers selected'}
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {/* + Add Reviewer Button */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setIsReviewersExpanded(true)
                            setTimeout(() => {
                              usernameInputRef.current?.focus()
                            }, 100)
                            if (availableUsers.length === 0) fetchUsers()
                            setShowUserDropdown(true)
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '6px 10px',
                            background: 'rgba(10, 132, 255, 0.1)',
                            border: '1px solid rgba(10, 132, 255, 0.3)',
                            borderRadius: 6,
                            color: '#0A84FF',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          <Plus size={12} strokeWidth={3} /> Add Reviewers
                        </button>
                        <div style={{
                          transform: isReviewersExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.3s ease',
                          color: 'rgba(255,255,255,0.5)'
                        }}>
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="m6 9 6 6 6-6"/>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {isReviewersExpanded && (
                      <div>
                        <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', lineHeight: 1.4, marginBottom: 12 }}>
                          Share and customize proof stages by defining reviewers, deadlines, and notifications. 
                          Use workflow templates to streamline approvals and keep everyone on track.
                        </p>

                        {/* User Search */}
                        <div style={{ position: 'relative', marginBottom: 12 }}>
                          <input
                            ref={usernameInputRef}
                            type="text"
                            placeholder="Enter Username or Email id"
                            value={selectedUsername}
                            onChange={(e) => {
                              setSelectedUsername(e.target.value)
                              setHighlightedIndex(-1)
                              if (availableUsers.length === 0) fetchUsers()
                              setShowUserDropdown(true)
                            }}
                            onFocus={() => {
                              if (availableUsers.length === 0) fetchUsers()
                              setShowUserDropdown(true)
                            }}
                            onKeyDown={handleKeyDown}
                            onBlur={() => {
                              setTimeout(() => setShowUserDropdown(false), 200)
                            }}
                            className="input-field"
                            style={{ width: '100%' }}
                          />
                          
                          {showUserDropdown && filteredUsers.length > 0 && (
                            <div ref={dropdownRef} style={{
                              position: 'absolute',
                              top: '100%',
                              left: 0,
                              right: 0,
                              background: 'rgba(30, 30, 40, 0.95)',
                              border: '1px solid rgba(255,255,255,0.2)',
                              borderRadius: 8,
                              marginTop: 4,
                              maxHeight: '150px',
                              overflow: 'auto',
                              zIndex: 1000
                            }}>
                              {filteredUsers
                                .map((user, index) => (
                                  <div
                                    key={user.id}
                                    ref={el => itemRefs.current[index] = el}
                                    onClick={() => {
                                      setSelectedReviewers([...selectedReviewers, user])
                                      setReviewerPermissions({ ...reviewerPermissions, [user.id]: { comment: true, approve: false }})
                                      setSelectedUsername('')
                                      setShowUserDropdown(false)
                                      setHighlightedIndex(-1)
                                    }}
                                    style={{
                                      padding: '10px 14px',
                                      color: '#fff',
                                      cursor: 'pointer',
                                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: 10,
                                      background: highlightedIndex === index ? 'rgba(10, 132, 255, 0.2)' : 'transparent'
                                    }}
                                  >
                                    <div style={{
                                      width: 28,
                                      height: 28,
                                      borderRadius: '50%',
                                      background: getAvatarColor(user.username, 0, []),
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '0.75rem',
                                      fontWeight: 600
                                    }}>
                                      {user.username.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <span style={{ fontSize: '0.85rem', display: 'block' }}>{user.username}</span>
                                      <span style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)' }}>{user.email}</span>
                                    </div>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>

                        {/* Selected Reviewers */}
                        {selectedReviewers.length > 0 && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {selectedReviewers.map((reviewer, index) => (
                              <div key={reviewer.id} style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 10,
                                padding: '10px',
                                background: 'rgba(255,255,255,0.05)',
                                borderRadius: 6
                              }}>
                                <div style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: '50%',
                                  background: getAvatarColor(reviewer.username, index, []),
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '0.8rem',
                                  fontWeight: 600,
                                  color: '#fff'
                                }}>
                                  {reviewer.username.charAt(0).toUpperCase()}
                                </div>
                                <span style={{ flex: 1, fontSize: '0.85rem', color: '#fff' }}>{reviewer.username}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedReviewers(selectedReviewers.filter(r => r.id !== reviewer.id))
                                    const newPermissions = { ...reviewerPermissions }
                                    delete newPermissions[reviewer.id]
                                    setReviewerPermissions(newPermissions)
                                  }}
                                  style={{
                                    width: 24,
                                    height: 24,
                                    borderRadius: 5,
                                    background: 'transparent',
                                    border: 'none',
                                    color: '#ff3b30',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                  }}
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Buttons */}
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button type="submit" className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center', borderRadius: 14, padding: '13px' }}>
                    Create Project
                  </button>
                  <button type="button" onClick={() => setShowModal(false)} className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', borderRadius: 14, padding: '13px' }}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Projects
