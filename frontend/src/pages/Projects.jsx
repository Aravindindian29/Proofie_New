import React, { useState, useEffect } from 'react'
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
      const response = await api.post('/versioning/projects/', formData)
      setProjects([response.data, ...projects])
      setFormData({ name: '', description: '' })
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
        <button onClick={() => setShowModal(true)} className="btn-primary" style={{ borderRadius: 14 }}>
          <Plus size={18} /> New Project
        </button>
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
            <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)', marginBottom: 8, letterSpacing: '0.06em',
                  textTransform: 'uppercase' }}>Project Name</label>
                <input type="text" value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input-field" placeholder="e.g. Brand Refresh 2025" required />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600,
                  color: 'rgba(255,255,255,0.45)', marginBottom: 8, letterSpacing: '0.06em',
                  textTransform: 'uppercase' }}>Description</label>
                <textarea value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input-field" rows="3" placeholder="Describe your project..." />
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                <button type="submit" className="btn-primary"
                  style={{ flex: 1, justifyContent: 'center', borderRadius: 14, padding: '13px' }}>
                  Create Project
                </button>
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center', borderRadius: 14, padding: '13px' }}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Projects
