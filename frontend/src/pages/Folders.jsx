import React, { useState, useEffect } from 'react'

import { Folder, Plus, Trash2, Edit2, X, ChevronDown, ChevronRight, FileText, Hourglass } from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useNavigate } from 'react-router-dom'

import DeleteConfirmationModal from '../components/DeleteConfirmationModal'

import ProjectDetailsTray from '../components/ProjectDetailsTray'



function Folders() {

  const navigate = useNavigate()

  const [folders, setFolders] = useState([])

  const [loading, setLoading] = useState(true)

  const [showCreateModal, setShowCreateModal] = useState(false)

  const [newFolderName, setNewFolderName] = useState('')

  const [newFolderDescription, setNewFolderDescription] = useState('')

  const [editingFolder, setEditingFolder] = useState(null)

  const [editName, setEditName] = useState('')

  const [editDescription, setEditDescription] = useState('')

  const [expandedFolder, setExpandedFolder] = useState(null)

  const [folderProjects, setFolderProjects] = useState({})

  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const [projectToDelete, setProjectToDelete] = useState(null)

  const [deleting, setDeleting] = useState(false)

  const [selectedProject, setSelectedProject] = useState(null)

  const [isTrayOpen, setIsTrayOpen] = useState(false)



  const fetchFolders = async () => {

    try {

      setLoading(true)

      const response = await api.get('/versioning/folders/')

      setFolders(response.data.results || response.data)

    } catch (error) {

      toast.error('Failed to fetch folders')

      console.error('Error fetching folders:', error)

    } finally {

      setLoading(false)

    }

  }



  useEffect(() => {

    fetchFolders()

  }, [])



  const handleCreateFolder = async (e) => {

    e.preventDefault()

    if (!newFolderName.trim()) {

      toast.error('Folder name is required')

      return

    }



    try {

      await api.post('/versioning/folders/', {

        name: newFolderName.trim(),

        description: newFolderDescription.trim()

      })

      toast.success('Folder created successfully')

      setShowCreateModal(false)

      setNewFolderName('')

      setNewFolderDescription('')

      fetchFolders()

    } catch (error) {

      const errorMsg = error.response?.data?.name?.[0] || error.response?.data?.detail || 'Failed to create folder'

      toast.error(errorMsg)

    }

  }



  const handleDeleteFolder = async (folderId) => {

    if (!confirm('Are you sure you want to delete this folder? Projects in this folder will not be deleted.')) {

      return

    }



    try {

      await api.delete(`/versioning/folders/${folderId}/`)

      toast.success('Folder deleted successfully')

      fetchFolders()

    } catch (error) {

      toast.error('Failed to delete folder')

    }

  }



  const handleEditFolder = async (e) => {

    e.preventDefault()

    if (!editName.trim()) {

      toast.error('Folder name is required')

      return

    }



    try {

      await api.patch(`/versioning/folders/${editingFolder.id}/`, {

        name: editName.trim(),

        description: editDescription.trim()

      })

      toast.success('Folder updated successfully')

      setEditingFolder(null)

      setEditName('')

      setEditDescription('')

      fetchFolders()

    } catch (error) {

      const errorMsg = error.response?.data?.name?.[0] || error.response?.data?.detail || 'Failed to update folder'

      toast.error(errorMsg)

    }

  }



  const openEditModal = (folder) => {

    setEditingFolder(folder)

    setEditName(folder.name)

    setEditDescription(folder.description || '')

  }



  const toggleFolder = async (folderId) => {

    if (expandedFolder === folderId) {

      setExpandedFolder(null)

    } else {

      setExpandedFolder(folderId)

      // Fetch projects for this folder if not already loaded

      if (!folderProjects[folderId]) {

        try {

          const response = await api.get(`/versioning/folders/${folderId}/projects/`)

          setFolderProjects(prev => ({ ...prev, [folderId]: response.data }))

        } catch (error) {

          toast.error('Failed to load folder projects')

        }

      }

    }

  }



  const navigateToProof = (project) => {

    setSelectedProject(project)

    setIsTrayOpen(true)

    navigate(`/folders/proof/${project.share_token}`)

  }



  const closeTray = () => {

    setIsTrayOpen(false)

    setTimeout(() => setSelectedProject(null), 300)

  }



  const handleDeleteClick = (e, project) => {

    e.stopPropagation()

    setProjectToDelete(project)

    setShowDeleteModal(true)

  }



  const handleConfirmDelete = async () => {
    if (!projectToDelete) return
    const projectId = projectToDelete.id
    setDeleting(true)
    try {
      console.log('[Remove] Starting removal of project', projectId, 'from folder', expandedFolder)
      
      // First, let's check the current project state
      const beforeCheck = await api.get(`/versioning/projects/${projectId}/`)
      console.log('[Remove] Project before update:', beforeCheck.data)
      
      // Remove project from folder by setting folder_id to null
      const updateResponse = await api.patch(`/versioning/projects/${projectId}/`, {
        folder_id: null
      })
      console.log('[Remove] Update response:', updateResponse.data)
      
      // Verify the project was updated
      const afterCheck = await api.get(`/versioning/projects/${projectId}/`)
      console.log('[Remove] Project after update:', afterCheck.data)
      
      toast.success('Proof removed from folder')
      setShowDeleteModal(false)
      setProjectToDelete(null)
      
      // Update local state - force a clean update
      if (expandedFolder) {
        console.log('[Remove] Refreshing folder projects for folder', expandedFolder)
        
        // Clear the folder projects first to force re-render
        setFolderProjects(prev => ({
          ...prev,
          [expandedFolder]: []
        }))
        
        // Small delay to ensure state updates
        await new Promise(resolve => setTimeout(resolve, 100))
        
        // Fetch fresh data
        const refreshResponse = await api.get(`/versioning/folders/${expandedFolder}/projects/`)
        console.log('[Remove] Refreshed projects:', refreshResponse.data)
        
        setFolderProjects(prev => ({
          ...prev,
          [expandedFolder]: refreshResponse.data
        }))
        
        // Refresh folders to update project count
        fetchFolders()
      }
    } catch (error) {
      console.error('[Remove] Error:', error)
      console.error('[Remove] Response:', error.response?.data)
      toast.error('Failed to remove proof: ' + (error.response?.data?.error || error.message))
    } finally {
      setDeleting(false)
    }
  }



  const handleCancelDelete = () => {

    setShowDeleteModal(false)

    setProjectToDelete(null)

  }



  return (

    <div style={{ padding: '36px 40px' }}>

      {/* Header */}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 36 }}>

        <div>

          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#fff', marginBottom: 8 }}>

            Folders

          </h1>

          <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)' }}>

            Organize your proofs into folders for easy management

          </p>

        </div>

        <button

          onClick={() => setShowCreateModal(true)}

          className="btn-primary"

          style={{ borderRadius: 14, display: 'flex', alignItems: 'center', gap: 8 }}

        >

          <Plus size={18} /> Create Folder

        </button>

      </div>



      {/* Folders Grid */}

      {loading ? (

        <div style={{ textAlign: 'center', padding: '60px 0' }}>

          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1rem' }}>Loading folders...</div>

        </div>

      ) : folders.length === 0 ? (

        <div style={{ textAlign: 'center', padding: '60px 0' }}>

          <Folder size={48} color="rgba(255,255,255,0.15)" style={{ margin: '0 auto 16px', display: 'block' }} />

          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 8 }}>No Folders Yet</p>

          <p style={{ color: 'rgba(255,255,255,0.25)', fontSize: '0.85rem' }}>

            Create your first folder to organize your proofs

          </p>

        </div>

      ) : (

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {folders.map((folder) => (

            <div key={folder.id} className="glass-card" style={{ overflow: 'hidden' }}>

              {/* Folder Header */}

              <div

                onClick={() => toggleFolder(folder.id)}

                style={{

                  padding: '16px 20px',

                  cursor: 'pointer',

                  display: 'flex',

                  alignItems: 'center',

                  gap: 16,

                  transition: 'transform 0.2s, box-shadow 0.2s'

                }}

                onMouseEnter={(e) => {

                  e.currentTarget.style.transform = 'translateX(4px)'

                  e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.3), 0 0 20px rgba(142,68,173,0.15)'

                }}

                onMouseLeave={(e) => {

                  e.currentTarget.style.transform = 'translateX(0)'

                  e.currentTarget.style.boxShadow = ''

                }}

              >

                {/* Expand/Collapse Icon */}

                <div style={{

                  width: 24,

                  height: 24,

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center',

                  flexShrink: 0,

                  color: 'rgba(255,255,255,0.5)'

                }}>

                  {expandedFolder === folder.id ? <ChevronDown size={20} /> : <ChevronRight size={20} />}

                </div>



                {/* Folder Icon */}

                <div style={{

                  width: 48,

                  height: 48,

                  borderRadius: 12,

                  background: 'linear-gradient(135deg, #8E44AD, #9B59B6)',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center',

                  flexShrink: 0

                }}>

                  <Folder size={24} color="#fff" />

                </div>



                {/* Folder Info */}

                <div style={{ flex: 1, minWidth: 0 }}>

                  <h3 style={{

                    fontSize: '1rem',

                    fontWeight: 700,

                    color: '#fff',

                    marginBottom: 4,

                    whiteSpace: 'nowrap',

                    overflow: 'hidden',

                    textOverflow: 'ellipsis'

                  }}>

                    {folder.name}

                  </h3>

                </div>



                {/* Proof Count */}

                <span style={{

                  fontSize: '0.75rem',

                  color: 'rgba(255,255,255,0.4)',

                  display: 'flex',

                  alignItems: 'center',

                  gap: 4,

                  flexShrink: 0,

                  padding: '4px 10px',

                  background: 'rgba(255,255,255,0.05)',

                  borderRadius: 6

                }}>

                  {folder.project_count || 0} {folder.project_count === 1 ? 'proof' : 'proofs'}

                </span>



                {/* Action Buttons */}

                <div style={{

                  display: 'flex',

                  gap: 8,

                  flexShrink: 0

                }}>

                  <button

                    onClick={(e) => {

                      e.stopPropagation()

                      openEditModal(folder)

                    }}

                    style={{

                      width: 32,

                      height: 32,

                      borderRadius: 8,

                      background: 'rgba(255,255,255,0.08)',

                      border: '1px solid rgba(255,255,255,0.1)',

                      color: 'rgba(255,255,255,0.6)',

                      cursor: 'pointer',

                      display: 'flex',

                      alignItems: 'center',

                      justifyContent: 'center',

                      transition: 'all 0.2s'

                    }}

                    onMouseEnter={(e) => {

                      e.currentTarget.style.background = 'rgba(10,132,255,0.2)'

                      e.currentTarget.style.color = '#0A84FF'

                    }}

                    onMouseLeave={(e) => {

                      e.currentTarget.style.background = 'rgba(255,255,255,0.08)'

                      e.currentTarget.style.color = 'rgba(255,255,255,0.6)'

                    }}

                  >

                    <Edit2 size={14} />

                  </button>

                  <button

                    onClick={(e) => {

                      e.stopPropagation()

                      handleDeleteFolder(folder.id)

                    }}

                    style={{

                      width: 32,

                      height: 32,

                      borderRadius: 8,

                      background: 'rgba(255,255,255,0.08)',

                      border: '1px solid rgba(255,255,255,0.1)',

                      color: 'rgba(255,255,255,0.6)',

                      cursor: 'pointer',

                      display: 'flex',

                      alignItems: 'center',

                      justifyContent: 'center',

                      transition: 'all 0.2s'

                    }}

                    onMouseEnter={(e) => {

                      e.currentTarget.style.background = 'rgba(255,55,95,0.2)'

                      e.currentTarget.style.color = '#FF375F'

                    }}

                    onMouseLeave={(e) => {

                      e.currentTarget.style.background = 'rgba(255,255,255,0.08)'

                      e.currentTarget.style.color = 'rgba(255,255,255,0.6)'

                    }}

                  >

                    <Trash2 size={14} />

                  </button>

                </div>

              </div>



              {/* Expanded Projects List */}

              {expandedFolder === folder.id && (

                <div style={{

                  borderTop: '1px solid rgba(255,255,255,0.1)',

                  background: 'rgba(0,0,0,0.2)'

                }}>

                  {!folderProjects[folder.id] ? (

                    <div style={{ padding: '20px', textAlign: 'center', color: 'rgba(255,255,255,0.5)' }}>

                      Loading projects...

                    </div>

                  ) : folderProjects[folder.id].length === 0 ? (

                    <div style={{ padding: '20px', textAlign: 'center' }}>

                      <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.9rem' }}>

                        No proofs in this folder

                      </p>

                    </div>

                  ) : (

                    <div style={{ padding: '12px' }}>

                      {/* Header Row */}

                      <div style={{

                        display: 'flex',

                        alignItems: 'center',

                        padding: '8px 16px',

                        marginBottom: 8,

                        borderBottom: '1px solid rgba(255,255,255,0.1)',

                        fontSize: '0.75rem',

                        fontWeight: 600,

                        color: '#fff',

                        letterSpacing: '0.05em'

                      }}>

                        <div style={{ flex: 2, minWidth: 0, paddingLeft: 8 }}>Name</div>

                        <div style={{ width: 110, textAlign: 'left', paddingLeft: 0 }}>Status</div>

                        <div style={{ width: 160, textAlign: 'left', paddingLeft: 41 }}>Created</div>

                        <div style={{ width: 100, textAlign: 'left', paddingLeft: 8 }}>Owner</div>

                      </div>

                      {folderProjects[folder.id].map((project) => (

                        <div

                          key={project.id}

                          onClick={() => navigateToProof(project)}

                          style={{

                            padding: '12px 16px',

                            marginBottom: 8,

                            background: 'rgba(255,255,255,0.05)',

                            borderRadius: 8,

                            cursor: 'pointer',

                            display: 'flex',

                            alignItems: 'center',

                            gap: 12,

                            transition: 'background 0.2s',

                            borderLeft: `4px solid ${project.is_active ? '#FFD60A' : '#FF375F'}`,

                            ':hover': {

                              background: 'rgba(255,255,255,0.1)'

                            }

                          }}

                          onMouseEnter={(e) => {

                            e.currentTarget.style.background = 'rgba(255,255,255,0.1)'

                            const deleteBtn = e.currentTarget.querySelector('.project-delete-btn')

                            if (deleteBtn) deleteBtn.style.opacity = '1'

                          }}

                          onMouseLeave={(e) => {

                            e.currentTarget.style.background = 'rgba(255,255,255,0.05)'

                            const deleteBtn = e.currentTarget.querySelector('.project-delete-btn')

                            if (deleteBtn) deleteBtn.style.opacity = '0'

                          }}

                        >

                          {/* Name */}

                          <div style={{ flex: 2, minWidth: 0 }}>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>

                              <div style={{

                                width: 36,

                                height: 36,

                                borderRadius: 8,

                                background: 'linear-gradient(135deg, #0A84FF, #5E5CE6)',

                                display: 'flex',

                                alignItems: 'center',

                                justifyContent: 'center',

                                flexShrink: 0

                              }}>

                                <FileText size={18} color="#fff" />

                              </div>

                              <div style={{ minWidth: 0 }}>

                                <h4 style={{

                                  fontSize: '0.9rem',

                                  fontWeight: 600,

                                  color: '#fff',

                                  whiteSpace: 'nowrap',

                                  overflow: 'hidden',

                                  textOverflow: 'ellipsis',

                                  marginBottom: 2

                                }}>

                                  {project.name}

                                </h4>

                                <p style={{

                                  fontSize: '0.75rem',

                                  color: 'rgba(255,255,255,0.4)',

                                  textTransform: 'uppercase'

                                }}>

                                  {project.asset_file_type || 'Project'}

                                </p>

                              </div>

                            </div>

                          </div>

                          {/* Status */}

                          <div style={{ width: 110, textAlign: 'left' }}>

                            <span

                              onClick={(e) => {

                                e.stopPropagation()

                                navigateToProof(project)

                              }}

                              style={{

                                padding: '4px 10px',

                                borderRadius: '4px',

                                fontSize: '0.7rem',

                                fontWeight: 600,

                                background: project.is_active ? 'rgba(255,214,10,0.15)' : 'rgba(255,55,95,0.15)',

                                color: project.is_active ? '#FFD60A' : '#FF375F',

                                border: project.is_active ? '2px solid rgba(255,214,10,0.5)' : '2px solid rgba(255,55,95,0.5)',

                                display: 'inline-flex',

                                alignItems: 'center',

                                justifyContent: 'center',

                                gap: 5,

                                cursor: 'pointer',

                                textDecoration: 'none',

                                whiteSpace: 'nowrap',

                                lineHeight: 1

                              }}

                            >

                              {project.is_active && <Hourglass size={12} strokeWidth={2.5} />}

                              {project.is_active ? 'In Progress' : 'Inactive'}

                            </span>

                          </div>

                          {/* Created Date & Time */}

                          <div style={{ width: 160, textAlign: 'center', fontSize: '0.8rem', fontWeight: 600, color: 'rgba(255,255,255,0.5)' }}>

                            {new Date(project.created_at).toLocaleDateString()}<br />

                            {new Date(project.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: true}).toUpperCase()}

                          </div>

                          {/* Owner */}

                          <div style={{ width: 100, textAlign: 'left', paddingLeft: 8, fontSize: '0.8rem', fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>

                            {project.owner?.username || 'Unknown'}

                          </div>

                          {/* Delete Button - Hover Visible */}

                          <button

                            onClick={(e) => handleDeleteClick(e, project)}

                            className="project-delete-btn"

                            style={{

                              padding: '6px',

                              background: 'rgba(239, 68, 68, 0.9)',

                              border: 'none',

                              borderRadius: 6,

                              color: '#fff',

                              cursor: 'pointer',

                              display: 'flex',

                              alignItems: 'center',

                              justifyContent: 'center',

                              opacity: 0,

                              transition: 'opacity 0.2s ease',

                              zIndex: 10,

                              backdropFilter: 'blur(4px)'

                            }}

                            title="Remove from folder"

                          >

                            <Trash2 size={16} />

                          </button>

                        </div>

                      ))}

                    </div>

                  )}

                </div>

              )}

            </div>

          ))}

        </div>

      )}



      {/* Create Folder Modal */}

      {showCreateModal && (

        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowCreateModal(false)}>

          <div className="modal-box" style={{ maxWidth: '500px', minHeight: 'auto', padding: '32px' }}>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>

              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>Create New Folder</h2>

              <button

                onClick={() => setShowCreateModal(false)}

                style={{

                  width: 32,

                  height: 32,

                  borderRadius: 8,

                  background: 'rgba(255,255,255,0.08)',

                  border: '1px solid rgba(255,255,255,0.1)',

                  color: 'rgba(255,255,255,0.5)',

                  cursor: 'pointer',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center'

                }}

              >

                <X size={16} />

              </button>

            </div>

            <form onSubmit={handleCreateFolder}>

              <div style={{ marginBottom: 16 }}>

                <label style={{

                  display: 'block',

                  fontSize: '0.78rem',

                  fontWeight: 600,

                  color: 'rgba(255,255,255,0.45)',

                  marginBottom: 8,

                  textTransform: 'uppercase',

                  letterSpacing: '0.06em'

                }}>

                  Folder Name *

                </label>

                <input

                  type="text"

                  value={newFolderName}

                  onChange={(e) => setNewFolderName(e.target.value)}

                  className="input-field"

                  placeholder="Enter folder name"

                  autoFocus

                />

              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>

                <button

                  type="button"

                  onClick={() => setShowCreateModal(false)}

                  className="btn-secondary"

                  style={{ borderRadius: 12 }}

                >

                  Cancel

                </button>

                <button

                  type="submit"

                  className="btn-primary"

                  style={{ borderRadius: 12 }}

                >

                  Create Folder

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* Edit Folder Modal */}

      {editingFolder && (

        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditingFolder(null)}>

          <div className="modal-box" style={{ maxWidth: '500px', minHeight: 'auto', padding: '32px' }}>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>

              <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#fff' }}>Edit Folder</h2>

              <button

                onClick={() => setEditingFolder(null)}

                style={{

                  width: 32,

                  height: 32,

                  borderRadius: 8,

                  background: 'rgba(255,255,255,0.08)',

                  border: '1px solid rgba(255,255,255,0.1)',

                  color: 'rgba(255,255,255,0.5)',

                  cursor: 'pointer',

                  display: 'flex',

                  alignItems: 'center',

                  justifyContent: 'center'

                }}

              >

                <X size={16} />

              </button>

            </div>

            <form onSubmit={handleEditFolder}>

              <div style={{ marginBottom: 16 }}>

                <label style={{

                  display: 'block',

                  fontSize: '0.78rem',

                  fontWeight: 600,

                  color: 'rgba(255,255,255,0.45)',

                  marginBottom: 8,

                  textTransform: 'uppercase',

                  letterSpacing: '0.06em'

                }}>

                  Folder Name *

                </label>

                <input

                  type="text"

                  value={editName}

                  onChange={(e) => setEditName(e.target.value)}

                  className="input-field"

                  placeholder="Enter folder name"

                  autoFocus

                />

              </div>

              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>

                <button

                  type="button"

                  onClick={() => setEditingFolder(null)}

                  className="btn-secondary"

                  style={{ borderRadius: 12 }}

                >

                  Cancel

                </button>

                <button

                  type="submit"

                  className="btn-primary"

                  style={{ borderRadius: 12 }}

                >

                  Save Changes

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title={projectToDelete?.name || 'Untitled Proof'}
        deleting={deleting}
        confirmText="Remove from Folder"
        message="Are you sure you want to remove this proof?"
      />

      {/* Project Details Tray */}
      <ProjectDetailsTray
        isOpen={isTrayOpen}
        onClose={closeTray}
        project={selectedProject}
      />

    </div>

  )

}



export default Folders

