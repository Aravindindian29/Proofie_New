import React, { useState, useEffect } from 'react'
import CrushLoader from '../components/CrushLoader'
import { Link } from 'react-router-dom'
import { Plus, FolderOpen, Users, Calendar } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import ProjectDetailsTray from '../components/ProjectDetailsTray'
import CreateProofModal from '../components/CreateProofModal'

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
  const [selectedProject, setSelectedProject] = useState(null)
  const [isTrayOpen, setIsTrayOpen] = useState(false)

  const handleCreateSuccess = (newProject) => {
    setProjects([newProject, ...projects])
  }

  const handleProjectClick = (project) => {
    setSelectedProject(project)
    setIsTrayOpen(true)
  }

  const closeTray = () => {
    setIsTrayOpen(false)
    setTimeout(() => setSelectedProject(null), 300)
  }

  const fetchProjects = async () => {
    try {
      const response = await api.get('/versioning/projects/')
      setProjects(response.data.results || response.data)
    } catch { toast.error('Failed to fetch projects') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchProjects() }, [])

  const openModal = () => {
    setShowModal(true)
  }

  return (
    <div style={{ padding: '36px 40px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 36 }}>
        <div className="fade-up">
          <p style={{ fontSize: '0.82rem', color: 'rgba(255,255,255,0.38)', letterSpacing: '0.1em',
            textTransform: 'uppercase', marginBottom: 6 }}>Creative Hub</p>
          <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#fff' }}>
            Proofs
          </h1>
        </div>
      </div>

      {loading ? (
        <CrushLoader text="Loading proofs..." />
      ) : projects.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
          {/* Create New Proof Card - First in grid */}
          <div
            onClick={openModal}
            className="glass-card"
            style={{ 
              padding: '24px', 
              display: 'flex', 
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              border: '1px solid rgba(10, 132, 255, 0.2)',
              background: 'rgba(10, 132, 255, 0.05)',
              minHeight: '200px',
              gap: 12
            }}>
            <Plus size={28} color="#0A84FF" strokeWidth={2.5} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255,255,255,0.6)', textAlign: 'center' }}>
              Click here to start a new proof
            </span>
          </div>
          {projects.map((project, i) => (
            <div
              key={project.id}
              onClick={() => handleProjectClick(project)}
              className="glass-card"
              style={{ padding: '24px', textDecoration: 'none', display: 'block', cursor: 'pointer' }}>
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
                {project.description}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>
                  <Users size={13} strokeWidth={2.5} /> {project.reviewers?.length || project.reviewer_count || project.member_count || 0} members
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 5,
                  fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>
                  <Calendar size={13} strokeWidth={2.5} />
                  {new Date(project.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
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
          <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 20 }}>No Proofs Yet</p>
          <button onClick={openModal} className="btn-primary" style={{ borderRadius: 14 }}>
            Create New Proof
          </button>
        </div>
      )}

      {/* Project Details Tray */}
      <ProjectDetailsTray
        isOpen={isTrayOpen}
        onClose={closeTray}
        project={selectedProject}
      />

      <CreateProofModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSuccess={handleCreateSuccess}
      />
    </div>
  )
}

export default Projects
