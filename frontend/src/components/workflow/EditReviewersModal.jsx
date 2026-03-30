import React, { useState, useEffect } from 'react'
import { X, Plus, Trash2, Search } from 'lucide-react'
import axios from 'axios'
import MemberAvatar from './MemberAvatar'
import RoleBadge from './RoleBadge'

const EditReviewersModal = ({ isOpen, onClose, reviewCycleId, group, onSuccess }) => {
  const [availableReviewers, setAvailableReviewers] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [addingUser, setAddingUser] = useState(null)

  useEffect(() => {
    if (isOpen) {
      fetchAvailableReviewers()
    }
  }, [isOpen])

  const fetchAvailableReviewers = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(
        'http://localhost:8000/api/workflows/review-cycles/available_reviewers/',
        {
          headers: { Authorization: `Token ${token}` }
        }
      )
      setAvailableReviewers(response.data)
    } catch (error) {
      console.error('Failed to fetch available reviewers:', error)
    }
  }

  const handleAddReviewer = async (userId) => {
    setAddingUser(userId)
    try {
      const token = localStorage.getItem('token')
      await axios.post(
        `http://localhost:8000/api/workflows/review-cycles/${reviewCycleId}/add_reviewer/`,
        { group_id: group.id, user_id: userId },
        {
          headers: { Authorization: `Token ${token}` }
        }
      )
      alert('Reviewer added successfully')
      if (onSuccess) onSuccess()
    } catch (error) {
      console.error('Failed to add reviewer:', error)
      alert(error.response?.data?.error || 'Failed to add reviewer')
    } finally {
      setAddingUser(null)
    }
  }

  const handleRemoveReviewer = async (memberId) => {
    if (!confirm('Remove this reviewer from the group?')) return

    setLoading(true)
    try {
      const token = localStorage.getItem('token')
      await axios.post(
        `http://localhost:8000/api/workflows/review-cycles/${reviewCycleId}/remove_reviewer/`,
        { member_id: memberId },
        {
          headers: { Authorization: `Token ${token}` }
        }
      )
      alert('Reviewer removed successfully')
      if (onSuccess) onSuccess()
    } catch (error) {
      console.error('Failed to remove reviewer:', error)
      alert(error.response?.data?.error || 'Failed to remove reviewer')
    } finally {
      setLoading(false)
    }
  }

  const filteredReviewers = availableReviewers.filter(reviewer => {
    const searchLower = searchTerm.toLowerCase()
    return (
      reviewer.username.toLowerCase().includes(searchLower) ||
      reviewer.email.toLowerCase().includes(searchLower) ||
      `${reviewer.first_name} ${reviewer.last_name}`.toLowerCase().includes(searchLower)
    )
  })

  // Get current member IDs
  const currentMemberIds = group?.members?.map(m => m.user.id) || []

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-gray-800 rounded-lg shadow-2xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-100">Edit Reviewers</h3>
            <p className="text-sm text-gray-400">{group?.name}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-700 rounded transition-colors"
          >
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Current Members */}
        <div className="p-4 border-b border-gray-700">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">Current Members ({group?.members?.length || 0})</h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {group?.members?.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 bg-gray-900 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <MemberAvatar user={member.user} size="sm" />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-200">
                        {member.user.username}
                      </span>
                      <RoleBadge role={member.user.profile?.role} size="xs" />
                    </div>
                    <div className="text-xs text-gray-500">
                      {member.user.email}
                    </div>
                  </div>
                </div>
                {member.decision === 'pending' && (
                  <button
                    onClick={() => handleRemoveReviewer(member.id)}
                    disabled={loading}
                    className="p-2 hover:bg-red-600/20 text-red-400 hover:text-red-300 rounded transition-colors disabled:opacity-50"
                    title="Remove reviewer"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Reviewers */}
        <div className="p-4 flex-1 overflow-hidden flex flex-col">
          <h4 className="text-sm font-semibold text-gray-300 mb-3">Add Reviewers</h4>
          
          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search reviewers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Available Reviewers List */}
          <div className="flex-1 overflow-y-auto space-y-2">
            {filteredReviewers.map((reviewer) => {
              const isCurrentMember = currentMemberIds.includes(reviewer.id)
              const isAdding = addingUser === reviewer.id

              return (
                <div
                  key={reviewer.id}
                  className={`flex items-center justify-between p-3 rounded-lg ${
                    isCurrentMember ? 'bg-gray-900/50 opacity-50' : 'bg-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold ${
                      reviewer.role === 'admin' ? 'bg-purple-600' :
                      reviewer.role === 'manager' ? 'bg-blue-600' :
                      'bg-green-600'
                    }`}>
                      {reviewer.username.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-200">
                          {reviewer.username}
                        </span>
                        <RoleBadge role={reviewer.role} size="xs" />
                      </div>
                      <div className="text-xs text-gray-500">
                        {reviewer.first_name} {reviewer.last_name}
                      </div>
                    </div>
                  </div>
                  {isCurrentMember ? (
                    <span className="text-xs text-gray-500">Already added</span>
                  ) : (
                    <button
                      onClick={() => handleAddReviewer(reviewer.id)}
                      disabled={isAdding}
                      className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded flex items-center gap-1 transition-colors disabled:opacity-50"
                    >
                      <Plus size={14} />
                      {isAdding ? 'Adding...' : 'Add'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default EditReviewersModal
