import React, { useState, useEffect } from 'react'
import { X, FileText, Users, Calendar, Clock, Tag, Download, Eye, Edit, Share2, ChevronRight, ChevronLeft, Link, Send, Copy, MoreHorizontal } from 'lucide-react'
import api from '../services/api'

// Compact PDF Viewer for Tray
const TrayPDFViewer = ({ asset }) => {
  const [pdfUrl, setPdfUrl] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const getMediaUrl = (fileUrl) => {
    console.log('🔗 Tray getMediaUrl input:', fileUrl)
    if (!fileUrl) return null
    
    // If it's already a full URL, return as-is
    if (fileUrl.startsWith('http://localhost:8000/')) {
      console.log('🔗 Using full URL:', fileUrl)
      return fileUrl
    }
    
    // If it's already the correct API path, add the domain
    if (fileUrl.startsWith('/api/versioning/media/')) {
      const url = `http://localhost:8000${fileUrl}`
      console.log('🔗 Converting API path to full URL:', url)
      return url
    }
    
    // Convert old /media/ paths to new API paths
    if (fileUrl.startsWith('/media/')) {
      const url = `http://localhost:8000/api/versioning/media${fileUrl.replace('/media', '')}`
      console.log('🔗 Converting /media/ to API URL:', url)
      return url
    }
    
    // Default case - assume it's a relative path
    const url = `http://localhost:8000/api/versioning/media${fileUrl.startsWith('/') ? '' : '/'}${fileUrl}`
    console.log('🔗 Using default pattern:', url)
    return url
  }

  useEffect(() => {
    if (asset?.current_version?.file_url) {
      const url = getMediaUrl(asset.current_version.file_url)
      setPdfUrl(url)
      setLoading(false)
    }
  }, [asset])

  if (!asset || asset.file_type !== 'pdf') {
    return null
  }

  const isChrome = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor)

  return (
    <div style={{ 
      marginTop: '16px',
      border: '1px solid rgba(255,255,255,0.1)',
      borderRadius: '8px',
      overflow: 'hidden',
      background: '#000'
    }}>
      <div style={{
        padding: '12px',
        background: 'rgba(255,255,255,0.05)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <span style={{ color: '#fff', fontSize: '14px', fontWeight: 500 }}>
          📄 PDF Preview
        </span>
        <button
          onClick={() => {
            console.log('🔗 Opening PDF in new tab:', pdfUrl)
            window.open(pdfUrl, '_blank')
          }}
          style={{
            padding: '6px 12px',
            background: '#0A84FF',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '12px'
          }}
        >
          Open in New Tab
        </button>
      </div>
      <div style={{ height: '400px', background: '#fff' }}>
        {isChrome ? (
          <embed
            src={pdfUrl}
            type="application/pdf"
            style={{
              width: '100%',
              height: '100%',
              border: 'none'
            }}
            title={asset.name}
            onError={(e) => {
              console.error('❌ Tray PDF embed failed:', e)
              setError('Failed to load PDF')
            }}
            onLoad={() => {
              console.log('✅ Tray PDF embed loaded successfully')
            }}
          />
        ) : (
          <iframe
            src={pdfUrl}
            style={{
              width: '100%',
              height: '100%',
              border: 'none'
            }}
            title={asset.name}
          />
        )}
      </div>
    </div>
  )
}

function ProjectDetailsTray({ isOpen, onClose, project }) {
  const [projectWithAssets, setProjectWithAssets] = useState(null)
  const [loadingAssets, setLoadingAssets] = useState(false)

  // Fetch project assets when tray opens or project changes
  useEffect(() => {
    if (isOpen && project?.id) {
      fetchProjectAssets()
    } else if (!isOpen) {
      setProjectWithAssets(null)
    }
  }, [isOpen, project?.id])

  const fetchProjectAssets = async () => {
    setLoadingAssets(true)
    try {
      console.log('🔍 Fetching assets for project:', project.id)
      console.log('🔍 Project object:', project)
      
      // Try the new assets endpoint first
      try {
        const assetsResponse = await api.get(`/versioning/projects/${project.id}/assets/`)
        console.log('✅ Success with assets endpoint:', assetsResponse.data)
        
        // Combine project data with assets
        const projectWithAssets = {
          ...project,
          assets: assetsResponse.data
        }
        
        console.log('📦 Final project with assets:', projectWithAssets)
        setProjectWithAssets(projectWithAssets)
        
      } catch (assetsError) {
        console.log('❌ Assets endpoint failed:', assetsError.message)
        
        // Fallback: try global assets endpoint and filter
        try {
          const allAssetsResponse = await api.get('/versioning/assets/')
          const projectAssets = allAssetsResponse.data.results?.filter(asset => asset.project === project.id)
          console.log('📦 Filtered assets for project:', projectAssets)
          
          const projectWithAssets = {
            ...project,
            assets: projectAssets || []
          }
          
          setProjectWithAssets(projectWithAssets)
          
        } catch (fallbackError) {
          console.log('❌ Fallback assets call failed:', fallbackError.message)
          
          // Final fallback: empty assets array
          setProjectWithAssets({ ...project, assets: [] })
        }
      }
      
    } catch (error) {
      console.error('❌ Failed to fetch project assets:', error)
      console.error('❌ Error details:', error.response?.data || error.message)
      
      // Use basic project data as fallback
      setProjectWithAssets({ ...project, assets: [] })
      
      // Show user-friendly error
      if (error.response?.status === 404) {
        console.log('💡 Project not found - using fallback data')
      } else if (error.response?.status === 403) {
        console.log('💡 Access denied - using fallback data')
      } else {
        console.log('💡 API error - using fallback data')
      }
    } finally {
      setLoadingAssets(false)
    }
  }

  const displayProject = projectWithAssets || project
  return (
    <>
      {/* Backdrop */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          backdropFilter: 'blur(4px)',
          zIndex: 999,
          opacity: isOpen ? 1 : 0,
          transition: 'opacity 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          pointerEvents: isOpen ? 'auto' : 'none',
          visibility: isOpen ? 'visible' : 'hidden'
        }}
        onClick={onClose}
      />

      {/* Tray */}
      <div
        style={{
          position: 'fixed',
          top: 0,
          right: isOpen ? '0px' : '-600px',
          width: '600px',
          height: '100vh',
          background: 'rgba(20, 20, 30, 0.95)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
          zIndex: 1000,
          transition: 'right 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
          boxShadow: isOpen ? '-10px 0 40px rgba(0, 0, 0, 0.3)' : 'none',
          overflow: 'auto',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        {/* Header */}
        <div style={{
          padding: '24px 24px 20px',
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px'
          }}>
            <button
              onClick={onClose}
              style={{
                width: 32, height: 32, borderRadius: 8,
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', transition: 'all 0.2s',
                color: 'rgba(255, 255, 255, 0.7)'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.15)'
                e.target.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.1)'
                e.target.style.color = 'rgba(255, 255, 255, 0.7)'
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <div>
              <h2 style={{ 
                color: '#fff', 
                fontSize: '1.3rem', 
                fontWeight: 700, 
                margin: 0 
              }}>
                {project?.name || 'Untitled Project'}
              </h2>
            </div>
          </div>
          
          {/* Header Divider Line */}
          <div style={{
            width: '100%',
            height: '1px',
            background: 'rgba(255, 255, 255, 0.2)',
          }} />
          
          {/* Action Buttons */}
          <div style={{
            display: 'flex',
            gap: '8px',
            marginTop: '12px',
            alignItems: 'center'
          }}>
            {/* Copy Link Button */}
            <button
              title="Copy link"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '6px',
                color: 'rgba(255, 255, 255, 0.8)',
                fontSize: '0.75rem',
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.12)'
                e.target.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.color = 'rgba(255, 255, 255, 0.8)'
              }}
            >
              <Link size={14} />
              Copy link
            </button>

            {/* Export Proof Report Button */}
            <button
              title="Export proof report"
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '6px 10px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '6px',
                color: 'rgba(255, 255, 255, 0.8)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.12)'
                e.target.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.color = 'rgba(255, 255, 255, 0.8)'
              }}
            >
              <Send size={14} />
            </button>

            {/* Download Original File Button */}
            <button
              title="Download original file"
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '6px 10px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '6px',
                color: 'rgba(255, 255, 255, 0.8)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.12)'
                e.target.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.color = 'rgba(255, 255, 255, 0.8)'
              }}
            >
              <Download size={14} />
            </button>

            {/* Periods Button (Copy Proof ID) */}
            <button
              title="Copy proof ID"
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '6px 10px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '6px',
                color: 'rgba(255, 255, 255, 0.8)',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.12)'
                e.target.style.color = '#fff'
              }}
              onMouseLeave={(e) => {
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.color = 'rgba(255, 255, 255, 0.8)'
              }}
            >
              <MoreHorizontal size={14} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
          {loadingAssets ? (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '14px' }}>
                Loading assets...
              </div>
            </div>
          ) : displayProject?.assets && displayProject.assets.length > 0 ? (
            <div>
              <h3 style={{ color: '#fff', fontSize: '16px', marginBottom: '16px', fontWeight: 600 }}>
                Assets ({displayProject.assets.length})
              </h3>
              {displayProject.assets.map((asset) => (
                <div key={asset.id} style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '8px',
                  padding: '16px',
                  marginBottom: '12px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                    <div>
                      <h4 style={{ color: '#fff', fontSize: '14px', fontWeight: 500, margin: 0, marginBottom: '4px' }}>
                        {asset.name}
                      </h4>
                      <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '12px', margin: 0 }}>
                        {asset.file_type?.toUpperCase()} • Version {asset.current_version?.version_number || 1}
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const fileUrl = `/files/${asset.id}`
                        window.open(fileUrl, '_blank')
                      }}
                      style={{
                        padding: '6px 10px',
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid rgba(255,255,255,0.15)',
                        borderRadius: '4px',
                        color: 'rgba(255,255,255,0.8)',
                        cursor: 'pointer',
                        fontSize: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Eye size={12} />
                      View
                    </button>
                  </div>
                  
                  {/* PDF Viewer for PDF assets */}
                  <TrayPDFViewer asset={asset} />
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '14px', marginBottom: '16px' }}>
                No assets in this project yet
              </div>
              <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>
                Check console for API errors if assets should be visible
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default ProjectDetailsTray
