import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, X } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../services/api'
import PDFViewer from '../components/PDFViewer'

const getMediaUrl = (fileUrl) => {
  console.log('🔗 getMediaUrl input:', fileUrl)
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
  console.log(' Using default pattern:', url)
  return url
}

function FileViewer() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [asset, setAsset] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    console.log('FileViewer loaded with ID:', id)
    console.log('ID type:', typeof id)
    console.log('ID length:', id.length)
    console.log('ID contains special chars:', /[^a-zA-Z0-9_-]/.test(id))
    fetchAssetData()
  }, [id])

  const fetchAssetData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      console.log('Fetching asset for ID:', id)
      
      // Check if we have authentication
      const token = localStorage.getItem('token')
      console.log('Token exists:', !!token)
      console.log('Token value (first 20 chars):', token ? token.substring(0, 20) + '...' : 'none')
      
      if (!token) {
        console.log('No token found, checking auth store...')
        // Try to get token from auth store
        const { useAuthStore } = await import('../stores/authStore')
        const authState = useAuthStore.getState()
        console.log('Auth store token:', !!authState.token)
        
        if (!authState.token) {
          throw new Error('No authentication token found. Please log in again.')
        }
      }
      
      // Use the existing API service
      const response = await api.get(`/versioning/assets/${id}/`)
      console.log('Asset response:', response.data)
      console.log('Asset file_type:', response.data?.file_type)
      console.log('Asset current_version:', response.data?.current_version)
      console.log('Current version file_url:', response.data?.current_version?.file_url)
      
      if (!response.data) {
        throw new Error('No asset data received')
      }
      
      setAsset(response.data)
      
    } catch (error) {
      console.error('Error fetching asset:', error)
      console.error('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      })
      
      let errorMessage = 'Failed to load file'
      
      if (error.response?.status === 401) {
        errorMessage = 'Authentication required - please log in again'
      } else if (error.response?.status === 404) {
        errorMessage = 'Asset not found'
      } else if (error.response?.status === 500) {
        errorMessage = 'Server error - please try again'
      } else if (error.message) {
        errorMessage = error.message
      }
      
      setError(errorMessage)
      toast.error(errorMessage)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        background: '#000'
      }}>
        <div style={{ color: '#fff', fontSize: '1.2rem' }}>Loading file...</div>
      </div>
    )
  }

  if (error || !asset) {
    return (
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        height: '100vh',
        background: '#000',
        flexDirection: 'column',
        gap: 20,
        padding: '40px'
      }}>
        <div style={{ textAlign: 'center', color: '#fff' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>File Loading Issue</h2>
          <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.7)', marginBottom: 16 }}>
            {error || 'Unable to load file information'}
          </p>
          <p style={{ fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', marginBottom: 24 }}>
            Asset ID: {id}
          </p>
          
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => window.location.href = '/login'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                background: '#FF6B35',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              🔐 Login Again
            </button>
            <button
              onClick={() => window.location.reload()}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                background: '#0A84FF',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              🔄 Reload Page
            </button>
            <button
              onClick={() => navigate(-1)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '12px 20px',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 8,
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              <ArrowLeft size={16} />
              Go Back
            </button>
          </div>
          
          <div style={{ 
            marginTop: 32, 
            padding: '16px', 
            background: 'rgba(255,255,255,0.05)', 
            borderRadius: 8,
            border: '1px solid rgba(255,255,255,0.1)'
          }}>
            <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.6)', marginBottom: 8 }}>
              <strong>Troubleshooting:</strong>
            </p>
            <ul style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', textAlign: 'left', margin: 0 }}>
              <li>Check if you're logged in properly</li>
              <li>Verify the file exists and is accessible</li>
              <li>Check browser console for detailed errors</li>
              <li>Try refreshing the page</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100vh', background: '#000', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        padding: '8px 16px',
        background: 'rgba(255,255,255,0.05)',
        borderBottom: '1px solid rgba(255,255,255,0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => {
              // Try to go back in history, but if that fails, close the window
              if (window.history.length > 1) {
                navigate(-1)
              } else {
                // Try to close the window
                window.close()
                // If closing doesn't work (browser restriction), navigate to projects
                setTimeout(() => {
                  window.location.href = '/proofs'
                }, 100)
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 6,
              color: '#fff',
              cursor: 'pointer',
              textDecoration: 'none',
              fontSize: '0.85rem'
            }}
          >
            <ArrowLeft size={14} />
          </button>
          <div>
            <h1 style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', margin: 0 }}>
              {asset.name}
            </h1>
            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', margin: 0 }}>
              {asset.file_type.toUpperCase()}
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: '#111',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {(() => {
          // Check multiple possible locations for file_url
          const fileUrl = asset.current_version?.file_url || asset.file_url || asset.current_version?.file
          console.log('🔍 Checking file URL - current_version.file_url:', asset.current_version?.file_url)
          console.log('🔍 Checking file URL - asset.file_url:', asset.file_url)
          console.log('🔍 Final file URL to use:', fileUrl)
          
          if (!fileUrl) {
            console.error('❌ No file URL found in asset data')
            return (
              <div style={{ textAlign: 'center', color: '#fff' }}>
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>📄</div>
                <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>No File Available</h2>
                <p style={{ fontSize: '1rem', color: 'rgba(255,255,255,0.7)' }}>
                  This asset doesn't have a file uploaded yet.
                </p>
                <pre style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.5)', marginTop: 16, textAlign: 'left', maxWidth: 600, margin: '16px auto' }}>
                  Debug: {JSON.stringify({ 
                    has_current_version: !!asset.current_version,
                    file_type: asset.file_type,
                    current_version_keys: asset.current_version ? Object.keys(asset.current_version) : []
                  }, null, 2)}
                </pre>
              </div>
            )
          }
          
          return (
          <>
            {asset.file_type === 'image' ? (
              <img 
                src={getMediaUrl(fileUrl)} 
                alt={asset.name}
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain'
                }}
              />
            ) : asset.file_type === 'pdf' ? (
              <PDFViewer 
                fileUrl={getMediaUrl(fileUrl)} 
                fileName={asset.name}
              />
            ) : asset.file_type === 'video' ? (
              <video
                controls
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%'
                }}
              >
                <source src={getMediaUrl(fileUrl)} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            ) : (
              <div style={{ textAlign: 'center', color: '#fff' }}>
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>📄</div>
                <p>Preview not available for this file type</p>
                <button
                  onClick={() => window.open(getMediaUrl(fileUrl), '_blank')}
                  style={{
                    display: 'inline-block',
                    marginTop: 16,
                    padding: '8px 16px',
                    background: '#0A84FF',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 6,
                    cursor: 'pointer'
                  }}
                >
                  Open in New Tab
                </button>
              </div>
            )}
          </>
          )
        })()}
      </div>
    </div>
  )
}

export default FileViewer
