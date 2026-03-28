import React, { useState, useEffect } from 'react'
import CrushLoader from '../components/CrushLoader'
import { Link, useNavigate } from 'react-router-dom'
import { FolderOpen, FileText, CheckCircle, Clock, ArrowRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'
import ProjectDetailsTray from '../components/ProjectDetailsTray'
import CreateProofModal from '../components/CreateProofModal'

const statCards = [
  { key: 'projects',        label: 'Proofs',          icon: FolderOpen,   gradient: 'linear-gradient(135deg,#0A84FF,#5E5CE6)', glow: 'rgba(10,132,255,0.35)' },
  { key: 'assets',          label: 'Assets',            icon: FileText,     gradient: 'linear-gradient(135deg,#5E5CE6,#FF375F)', glow: 'rgba(94,92,230,0.35)' },
  { key: 'reviewCycles',    label: 'Review Cycles',     icon: CheckCircle,  gradient: 'linear-gradient(135deg,#30D158,#0A84FF)', glow: 'rgba(48,209,88,0.35)' },
  { key: 'pendingApprovals',label: 'Pending Approvals', icon: Clock,        gradient: 'linear-gradient(135deg,#FF9F0A,#FF375F)', glow: 'rgba(255,159,10,0.35)' },
]

function Dashboard() {
  const { user } = useAuthStore()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ projects: 0, assets: 0, reviewCycles: 0, pendingApprovals: 0 })
  const [recentProjects, setRecentProjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedProject, setSelectedProject] = useState(null)
  const [isTrayOpen, setIsTrayOpen] = useState(false)
  const [showModal, setShowModal] = useState(false)

  const handleCreateSuccess = (newProject) => {
    setRecentProjects([newProject, ...recentProjects])
    setStats(prev => ({ ...prev, projects: prev.projects + 1 }))
  }

  const handleProjectClick = (project) => {
    setSelectedProject(project)
    setIsTrayOpen(true)
  }

  const closeTray = () => {
    setIsTrayOpen(false)
    setTimeout(() => setSelectedProject(null), 300)
  }

  const fetchDashboardData = async () => {
    try {
      const [projectsRes] = await Promise.all([api.get('/versioning/projects/')])
      const projects = projectsRes.data.results || projectsRes.data || []
      setRecentProjects(projects.slice(0, 5))
      setStats(prev => ({ ...prev, projects: projects.length }))
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
      toast.error('Failed to fetch dashboard data')
      setRecentProjects([])
      setStats(prev => ({ ...prev, projects: 0 }))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDashboardData() }, [])

  const openModal = () => {
    setShowModal(true)
  }

  return (
    <div style={{ padding: '36px 40px' }}>
      {/* Header */}
      <div className="fade-up" style={{ marginBottom: 36 }}>
        <p style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: 8, letterSpacing: '0.01em' }}>
          <span style={{
            background: 'linear-gradient(90deg, #ffffff, #a0c4ff, #ffffff)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
            animation: 'shimmer 3s linear infinite',
          }}>Welcome {user?.username}</span>
          {' '}{'\u{1F60E}'}
        </p>
        <h1 style={{ fontSize: '2.2rem', fontWeight: 800, letterSpacing: '-0.03em', color: '#fff' }}>
          Dashboard
        </h1>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20, marginBottom: 36 }}>
        {statCards.map(({ key, label, icon: Icon, gradient, glow }, i) => (
          <Link 
            key={key} 
            to={key === 'projects' ? '/projects' : '#'} 
            className="glass-card" 
            style={{
              padding: '24px', 
              animationDelay: `${i * 0.08}s`,
              textDecoration: 'none',
              display: 'block',
              cursor: key === 'projects' ? 'pointer' : 'default'
            }}
            onClick={key === 'projects' ? (e) => {
              // Allow navigation for projects card
              return
            } : (e) => {
              e.preventDefault()
              // Prevent navigation for other cards
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.45)',
                  textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>
                  {label}
                </p>
                <p style={{ fontSize: '2.4rem', fontWeight: 800, color: '#fff', lineHeight: 1 }}>
                  {loading ? '—' : stats[key]}
                </p>
              </div>
              <div style={{
                width: 44, height: 44, borderRadius: 14,
                background: gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 6px 20px ${glow}`,
                flexShrink: 0,
              }}>
                <Icon size={20} color="#fff" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Projects */}
      <div className="glass-card-static" style={{ padding: '28px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff' }}>Recent Proofs</h2>
          {recentProjects.length > 0 && (
            <Link to="/projects" style={{
              display: 'flex', alignItems: 'center', gap: 6,
              color: '#0A84FF', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600,
            }}>
              View all <ArrowRight size={14} />
            </Link>
          )}
        </div>

        {loading ? (
          <CrushLoader />
        ) : recentProjects.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(302.8px, 1fr))', gap: 12 }}>
            {recentProjects.map((project, i) => (
              <div key={project.id} onClick={() => handleProjectClick(project)} style={{
                textDecoration: 'none',
                color: 'inherit'
              }}>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  padding: '0',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  borderRadius: 12,
                  transition: 'all 0.2s',
                  animationDelay: `${i * 0.06}s`,
                  cursor: 'pointer',
                  width: '302.8px',
                  height: '132px'
                }}
                  onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
                  onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
                >
                  {/* PDF Display Box */}
                  <div style={{
                    width: '100%',
                    height: '67px', // Half of 132px
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundImage: project.pdf_url ? `url(${project.pdf_url})` : 'none',
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    position: 'relative',
                    borderTopLeftRadius: 12,
                    borderTopRightRadius: 12,
                    overflow: 'hidden'
                  }}>
                    {!project.pdf_url && (
                      <div style={{ textAlign: 'center' }}>
                        <FileText size={24} color="rgba(255,255,255,0.3)" style={{ margin: '0 auto 4px', display: 'block' }} />
                        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.65rem', fontWeight: 500 }}>
                          PDF Preview
                        </p>
                      </div>
                    )}
                  </div>
                  
                  {/* Info Box */}
                  <div style={{
                    width: '100%',
                    height: '65px', // Remaining space
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    padding: '8px 12px',
                    borderBottomLeftRadius: 12,
                    borderBottomRightRadius: 12,
                    background: 'rgba(255,255,255,0.02)',
                    borderTop: '1px solid rgba(255,255,255,0.05)'
                  }}>
                    <p style={{ 
                      color: '#fff', 
                      fontSize: '0.75rem', 
                      fontWeight: 600, 
                      margin: '0 0 4px 0',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}>
                      {project.pdf_name || project.name || 'Untitled PDF'}
                    </p>
                    <p style={{ 
                      color: 'rgba(255,255,255,0.4)', 
                      fontSize: '0.62rem', 
                      fontWeight: 400, 
                      margin: 0,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4
                    }}>
                      <Clock size={10} color="rgba(255,255,255,0.3)" />
                      {project.last_updated ? new Date(project.last_updated).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      }) : 'No update time'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <FolderOpen size={40} color="rgba(255,255,255,0.15)" style={{ margin: '0 auto 14px', display: 'block' }} />
            <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 18 }}>No Proofs Yet</p>
            <button onClick={openModal} className="btn-primary" style={{ borderRadius: 14 }}>
              Create New Proof
            </button>
          </div>
        )}
      </div>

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

export default Dashboard
