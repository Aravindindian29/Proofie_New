import React, { useState, useEffect } from 'react'
import CrushLoader from '../components/CrushLoader'
import { Link } from 'react-router-dom'
import { FolderOpen, FileText, CheckCircle, Clock, ArrowRight, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import { useAuthStore } from '../stores/authStore'

const statCards = [
  { key: 'projects',        label: 'Projects',          icon: FolderOpen,   gradient: 'linear-gradient(135deg,#0A84FF,#5E5CE6)', glow: 'rgba(10,132,255,0.35)' },
  { key: 'assets',          label: 'Assets',            icon: FileText,     gradient: 'linear-gradient(135deg,#5E5CE6,#FF375F)', glow: 'rgba(94,92,230,0.35)' },
  { key: 'reviewCycles',    label: 'Review Cycles',     icon: CheckCircle,  gradient: 'linear-gradient(135deg,#30D158,#0A84FF)', glow: 'rgba(48,209,88,0.35)' },
  { key: 'pendingApprovals',label: 'Pending Approvals', icon: Clock,        gradient: 'linear-gradient(135deg,#FF9F0A,#FF375F)', glow: 'rgba(255,159,10,0.35)' },
]

function Dashboard() {
  const { user } = useAuthStore()
  const [stats, setStats] = useState({ projects: 0, assets: 0, reviewCycles: 0, pendingApprovals: 0 })
  const [recentProjects, setRecentProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetchDashboardData() }, [])

  const fetchDashboardData = async () => {
    try {
      const [projectsRes] = await Promise.all([api.get('/versioning/projects/')])
      const projects = projectsRes.data.results || projectsRes.data
      setRecentProjects(projects.slice(0, 5))
      setStats(prev => ({ ...prev, projects: projects.length }))
    } catch { toast.error('Failed to fetch dashboard data') }
    finally { setLoading(false) }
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
          <div key={key} className="glass-card" style={{
            padding: '24px', animationDelay: `${i * 0.08}s`,
          }}>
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
          </div>
        ))}
      </div>

      {/* Recent Projects */}
      <div className="glass-card-static" style={{ padding: '28px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#fff' }}>Recent Projects</h2>
          <Link to="/projects" style={{
            display: 'flex', alignItems: 'center', gap: 6,
            color: '#0A84FF', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600,
          }}>
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <CrushLoader />
        ) : recentProjects.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {recentProjects.map((project, i) => (
              <div key={project.id} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '16px 18px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 14,
                transition: 'all 0.2s',
                animationDelay: `${i * 0.06}s`,
              }}
              onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
              onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 11,
                    background: `linear-gradient(135deg, #0A84FF${Math.floor(40+i*20).toString(16)}, #5E5CE6${Math.floor(30+i*15).toString(16)})`,
                    background: 'linear-gradient(135deg, rgba(10,132,255,0.3), rgba(94,92,230,0.3))',
                    border: '1px solid rgba(10,132,255,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: '0.9rem', color: '#0A84FF',
                  }}>
                    {project.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <p style={{ fontWeight: 600, color: '#fff', fontSize: '0.95rem' }}>{project.name}</p>
                    <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.38)', marginTop: 2 }}>
                      {project.member_count || 0} members
                    </p>
                  </div>
                </div>
                <Link to={`/projects/${project.id}`} className="btn-secondary"
                  style={{ padding: '7px 16px', fontSize: '0.82rem', borderRadius: 10 }}>
                  View
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <FolderOpen size={40} color="rgba(255,255,255,0.15)" style={{ margin: '0 auto 14px', display: 'block' }} />
            <p style={{ color: 'rgba(255,255,255,0.35)', marginBottom: 18 }}>No projects yet</p>
            <Link to="/projects" className="btn-primary" style={{ borderRadius: 12 }}>
              <Plus size={16} /> Create your first project
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
