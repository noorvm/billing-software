import { useState } from 'react'
import {
  initialApprovals,
  initialAttendance,
  initialBranches,
  initialLeaveRequests,
  initialLoginLogs,
  initialMessages,
  initialProductReturns,
  initialProductSales,
  initialSalaryHistory,
  initialSalaryPaid,
  initialSalaryRequests,
  initialSalesBills,
  initialSettings,
  initialStockReport,
  initialUsers,
} from '../data/mockData'
import { BillingContext } from './useBilling'

export function BillingProvider({ children }) {
  const [branches, setBranches] = useState(initialBranches)
  const [users, setUsers] = useState(initialUsers)
  const [approvals, setApprovals] = useState(initialApprovals)
  const [salaryPaid, setSalaryPaid] = useState(initialSalaryPaid)
  const [salaryRequests, setSalaryRequests] = useState(initialSalaryRequests)
  const [salaryHistory, setSalaryHistory] = useState(initialSalaryHistory)
  const [salesBills] = useState(initialSalesBills)
  const [productSales] = useState(initialProductSales)
  const [stockReport] = useState(initialStockReport)
  const [productReturns, setProductReturns] = useState(initialProductReturns)
  const [attendance, setAttendance] = useState(initialAttendance)
  const [leaveRequests, setLeaveRequests] = useState(initialLeaveRequests)
  const [loginLogs, setLoginLogs] = useState(initialLoginLogs)
  const [messages, setMessages] = useState(initialMessages)
  const [settings, setSettings] = useState(initialSettings)

  const addBranch = ({ name, location, contact, gstin }) => {
    const cleanName = name.trim()
    if (!cleanName) return
    const shortName = cleanName.replace(/\s*Branch$/i, '')
    const displayName = /branch$/i.test(cleanName) ? cleanName : `${cleanName} Branch`

    setBranches((prev) => [
      ...prev,
      {
        id: `${shortName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
        name: displayName,
        shortName,
        location: location.trim() || 'Kerala, India',
        contact: contact.trim() || '+91 98470 00000',
        gstin: gstin.trim() || '32AABCU9603R9ZZ',
        sales: 95000,
        stockValue: 220000,
        collectedAmount: 90000,
        salaryPayroll: 25000,
        billsCount: 40,
        lowStockItems: 1,
        staffCount: 4,
        accountantCount: 1,
        splitPercent: 12,
        status: 'Active',
      },
    ])
  }

  const updateBranchMemberCount = (branchId, roleType, delta) => {
    setBranches((prev) =>
      prev.map((branch) => {
        if (branch.id !== branchId) return branch
        if (roleType === 'accountant') {
          return {
            ...branch,
            accountantCount: Math.max(0, branch.accountantCount + delta),
          }
        }
        return { ...branch, staffCount: Math.max(0, branch.staffCount + delta) }
      }),
    )
  }

  const assignMemberToBranch = (branchId, roleType) => {
    updateBranchMemberCount(branchId, roleType, 1)
  }

  const removeMemberFromBranch = (branchId, roleType) => {
    updateBranchMemberCount(branchId, roleType, -1)
  }

  const addUser = ({ uniqueId, name, email, phone, role, branch, photoUrl }) => {
    const cleanName = name.trim()
    const cleanUniqueId = (uniqueId || '').trim()
    if (!cleanName) {
      return { ok: false, error: 'Full name is required.' }
    }
    if (!cleanUniqueId) {
      return { ok: false, error: 'Unique User ID is required.' }
    }

    const duplicate = users.some(
      (u) => (u.uniqueId || u.id).toLowerCase() === cleanUniqueId.toLowerCase(),
    )
    if (duplicate) {
      return {
        ok: false,
        error: `Unique User ID "${cleanUniqueId}" is already assigned to another user.`,
      }
    }

    const palette = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#db2777', '#1d4ed8']
    const avatarColor = palette[users.length % palette.length]

    setUsers((prev) => [
      {
        id: `u-${Date.now()}`,
        uniqueId: cleanUniqueId,
        name: cleanName,
        email: email.trim() || `${cleanName.toLowerCase().replace(/\s+/g, '.')}@skyebyte.in`,
        phone: phone.trim() || '+91 98951 00000',
        role,
        branch,
        avatarColor,
        photoUrl: photoUrl || '',
      },
      ...prev,
    ])
    return { ok: true }
  }

  const updateApprovalStatus = (id, nextStatus) => {
    setApprovals((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)),
    )
  }

  const updateSettings = (patch) => {
    setSettings((prev) => ({ ...prev, ...patch }))
  }

  const updateReturnStatus = (id, status) => {
    setProductReturns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item)),
    )
  }

  const markAttendance = ({
    userId,
    staffName,
    role,
    branch,
    date,
    checkIn,
    checkOut,
    status,
    note,
    avatarColor,
  }) => {
    const cleanName = staffName.trim()
    if (!cleanName || !date) return

    const isAway = status === 'Absent' || status === 'On Leave'
    const normalizedCheckIn = isAway ? '-' : checkIn?.trim() || '09:00 AM'
    const normalizedCheckOut = isAway ? '-' : checkOut?.trim() || '06:00 PM'

    setAttendance((prev) => {
      const existingIndex = prev.findIndex(
        (entry) =>
          entry.date === date &&
          ((userId && entry.userId === userId) ||
            entry.staffName.toLowerCase() === cleanName.toLowerCase()),
      )

      if (existingIndex !== -1) {
        return prev.map((entry, idx) =>
          idx === existingIndex
            ? {
                ...entry,
                role: role || entry.role,
                branch: branch || entry.branch,
                checkIn: normalizedCheckIn,
                checkOut: normalizedCheckOut,
                status,
                note: note?.trim() || entry.note,
              }
            : entry,
        )
      }

      return [
        {
          id: `att-${Date.now()}`,
          userId: userId || `u-${Date.now()}`,
          staffName: cleanName,
          role: role || 'Staff',
          branch,
          date,
          checkIn: normalizedCheckIn,
          checkOut: normalizedCheckOut,
          status,
          note: note?.trim() || status,
          avatarColor: avatarColor || '#1d64b8',
        },
        ...prev,
      ]
    })
  }

  const updateAttendanceStatus = (id, nextStatus) => {
    const isAway = nextStatus === 'Absent' || nextStatus === 'On Leave'
    setAttendance((prev) =>
      prev.map((entry) => {
        if (entry.id !== id) return entry
        return {
          ...entry,
          status: nextStatus,
          checkIn: isAway ? '-' : entry.checkIn === '-' ? '09:00 AM' : entry.checkIn,
          checkOut: isAway ? '-' : entry.checkOut === '-' ? '06:00 PM' : entry.checkOut,
        }
      }),
    )
  }

  const submitLeaveRequest = ({
    userId,
    staffName,
    role,
    branch,
    leaveType,
    fromDate,
    toDate,
    reason,
    avatarColor,
  }) => {
    const cleanName = staffName.trim()
    if (!cleanName || !fromDate) return
    const end = toDate || fromDate
    const diffMs = Math.max(0, new Date(end).getTime() - new Date(fromDate).getTime())
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1

    setLeaveRequests((prev) => [
      {
        id: `lv-${Date.now()}`,
        userId: userId || `u-${Date.now()}`,
        staffName: cleanName,
        role: role || 'Staff',
        branch,
        leaveType: leaveType || 'Casual Leave',
        fromDate,
        toDate: end,
        days,
        reason: reason.trim() || 'Leave requested',
        status: 'Pending',
        avatarColor: avatarColor || '#1d64b8',
      },
      ...prev,
    ])
  }

  const updateLeaveStatus = (id, nextStatus) => {
    const target = leaveRequests.find((item) => item.id === id)
    setLeaveRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)),
    )

    if (target && nextStatus === 'Approved') {
      markAttendance({
        userId: target.userId,
        staffName: target.staffName,
        role: target.role,
        branch: target.branch,
        date: target.fromDate,
        checkIn: '-',
        checkOut: '-',
        status: target.leaveType === 'Half Day Leave' ? 'Half Day' : 'On Leave',
        note: `${target.leaveType} approved (${target.reason})`,
        avatarColor: target.avatarColor,
      })
    }
  }

  const requestSalaryPayout = ({
    branch,
    requestedBy,
    staffName,
    role,
    month,
    amount,
    note,
    avatarColor,
  }) => {
    const cleanName = staffName.trim()
    const numericAmount = Number(amount)
    if (!cleanName || !branch || !month || !numericAmount || numericAmount <= 0) return

    setSalaryRequests((prev) => [
      {
        id: `sreq-${Date.now()}`,
        branch,
        requestedBy: requestedBy?.trim() || `${branch} Accountant`,
        staffName: cleanName,
        role: role || 'Staff',
        month,
        amount: numericAmount,
        note: note?.trim() || 'Monthly salary request',
        status: 'Pending',
        avatarColor: avatarColor || '#2563eb',
      },
      ...prev,
    ])
  }

  const decideSalaryRequest = (id, decision) => {
    const target = salaryRequests.find((item) => item.id === id)
    if (!target || target.status !== 'Pending') return

    setSalaryRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: decision } : item)),
    )

    if (decision === 'Approved') {
      const paidDate = new Date().toISOString().slice(0, 10)
      setSalaryPaid((prev) => [
        {
          id: `sal-${Date.now()}`,
          staffName: target.staffName,
          role: target.role,
          branch: target.branch,
          requestedBy: target.requestedBy,
          amount: target.amount,
          status: 'Paid',
          month: target.month,
          paidDate,
          avatarColor: target.avatarColor,
        },
        ...prev,
      ])

      setSalaryHistory((prev) => {
        const idx = prev.findIndex(
          (row) => row.month === target.month && row.branch === target.branch,
        )
        if (idx !== -1) {
          return prev.map((row, i) =>
            i === idx
              ? {
                  ...row,
                  payroll: row.payroll + target.amount,
                  staffCount: (row.staffCount || 0) + 1,
                  status: 'Completed',
                }
              : row,
          )
        }
        return [
          {
            id: `h-${Date.now()}`,
            month: target.month,
            branch: target.branch,
            payroll: target.amount,
            staffCount: 1,
            status: 'Completed',
          },
          ...prev,
        ]
      })
    }
  }

  const signOutSession = (id) => {
    const nowTime = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
    setLoginLogs((prev) =>
      prev.map((log) =>
        log.id === id && log.status === 'Active'
          ? { ...log, status: 'Signed Out', logoutTime: nowTime }
          : log,
      ),
    )
  }

  const sendMessage = ({ branch, senderName, senderRole, avatarColor, text }) => {
    const cleanText = text.trim()
    if (!cleanText || !branch) return
    const now = new Date()
    const date = now.toISOString().slice(0, 10)
    const time = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        branch,
        senderName: senderName || 'Admin',
        senderRole: senderRole || 'Admin',
        avatarColor: avatarColor || '#0e2a4d',
        date,
        time,
        text: cleanText,
      },
    ])
  }

  return (
    <BillingContext.Provider
      value={{
        branches,
        users,
        approvals,
        salaryPaid,
        salaryRequests,
        salaryHistory,
        salesBills,
        productSales,
        stockReport,
        productReturns,
        attendance,
        leaveRequests,
        loginLogs,
        messages,
        settings,
        addBranch,
        assignMemberToBranch,
        removeMemberFromBranch,
        addUser,
        updateApprovalStatus,
        requestSalaryPayout,
        decideSalaryRequest,
        updateReturnStatus,
        markAttendance,
        updateAttendanceStatus,
        submitLeaveRequest,
        updateLeaveStatus,
        signOutSession,
        sendMessage,
        updateSettings,
      }}
    >
      {children}
    </BillingContext.Provider>
  )
}
