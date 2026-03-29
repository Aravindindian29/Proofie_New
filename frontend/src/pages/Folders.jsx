import React, { useState, useEffect } from 'react'
import { Folder, Plus, Trash2, Edit2, X, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useNavigate } from 'react-router-dom'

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

  const navigateToFolder = (folderId) => {
    navigate(`/projects?folder=${folderId}`)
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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 20 }}>
          {folders.map((folder) => (
            <div
              key={folder.id}
              className="glass-card"
              style={{
                padding: '24px',
                cursor: 'pointer',
                position: 'relative',
                transition: 'transform 0.2s, box-shadow 0.2s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)'
                e.currentTarget.style.boxShadow = '0 8px 40px rgba(0,0,0,0.4), 0 0 40px rgba(142,68,173,0.2)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = ''
              }}
            >
              {/* Folder Icon and Info */}
              <div onClick={() => navigateToFolder(folder.id)}>
                <div style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  background: 'linear-gradient(135deg, #8E44AD, #9B59B6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <Folder size={28} color="#fff" />
                </div>
                
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: '#fff',
                  marginBottom: 8,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}>
                  {folder.name}
                </h3>
                
                {folder.description && (
                  <p style={{
                    fontSize: '0.8rem',
                    color: 'rgba(255,255,255,0.5)',
                    marginBottom: 12,
                    lineHeight: 1.4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {folder.description}
                  </p>
                )}
                
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                  <span style={{
                    fontSize: '0.75rem',
                    color: 'rgba(255,255,255,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4
                  }}>
                    {folder.project_count || 0} {folder.project_count === 1 ? 'proof' : 'proofs'}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{
                position: 'absolute',
                top: 16,
                right: 16,
                display: 'flex',
                gap: 8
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
              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em'
                }}>
                  Description (optional)
                </label>
                <textarea
                  value={newFolderDescription}
                  onChange={(e) => setNewFolderDescription(e.target.value)}
                  className="input-field"
                  placeholder="Enter folder description"
                  rows={3}
                  style={{ resize: 'none' }}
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
              <div style={{ marginBottom: 24 }}>
                <label style={{
                  display: 'block',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)',
                  marginBottom: 8,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em'
                }}>
                  Description (optional)
                </label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="input-field"
                  placeholder="Enter folder description"
                  rows={3}
                  style={{ resize: 'none' }}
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
    </div>
  )
}

export default Folders
