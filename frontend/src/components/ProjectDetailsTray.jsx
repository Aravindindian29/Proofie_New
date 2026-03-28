import React, { useState, useEffect } from 'react'
import { X, FileText, Users, Calendar, Clock, Tag, Download, Eye, Edit, Share2, ChevronRight, ChevronLeft, Link, Send, Copy, MoreHorizontal } from 'lucide-react'

function ProjectDetailsTray({ isOpen, onClose, project }) {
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

        {/* Content - Just Title */}
        <div style={{ 
          padding: '40px 24px', 
          flex: 1, 
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ 
              color: '#fff', 
              fontSize: '2rem', 
              fontWeight: 800, 
              margin: '0 0 16px 0',
              lineHeight: 1.2
            }}>
              {project?.name || 'Untitled Project'}
            </h1>
            <p style={{ 
              color: 'rgba(255, 255, 255, 0.5)', 
              fontSize: '1rem', 
              margin: '0 0 24px 0'
            }}>
              Project Title
            </p>
          </div>
          
          {/* Divider Line */}
          <div style={{
            width: '100%',
            height: '1px',
            background: 'rgba(255, 255, 255, 0.2)',
            margin: '0 auto'
          }} />
        </div>
      </div>
    </>
  )
}

export default ProjectDetailsTray
