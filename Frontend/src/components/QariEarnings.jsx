import { useMemo, useState, useEffect } from 'react'
import { CreditCard, ArrowRight, Search, X, Loader2 } from 'lucide-react'
import QariTopBar from './QariTopBar'

export default function QariEarnings() {
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

  // State
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalAppointments: 0,
    totalEarnings: '0.00',
    totalWithdrawals: '0.00',
    availableBalance: '0.00'
  })
  const [cardLast4, setCardLast4] = useState('')
  const [withdrawals, setWithdrawals] = useState([])
  const [showUpdateCard, setShowUpdateCard] = useState(false)
  const [showWithdraw, setShowWithdraw] = useState(false)
  const [pending, setPending] = useState(false)
  const [loading, setLoading] = useState(true)
  const [successMsg, setSuccessMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [cardNumber, setCardNumber] = useState('')
  const [cardExpiry, setCardExpiry] = useState('')
  const [cardCvc, setCardCvc] = useState('')

  // Fetch data on mount
  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    setLoading(true)
    await Promise.all([
      fetchStats(),
      fetchPaymentMethod(),
      fetchWithdrawals()
    ])
    setLoading(false)
  }

  const fetchStats = async () => {
    try {
      console.log('📊 Fetching earnings stats from backend...');
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/earnings/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      console.log('   Response status:', res.status);
      const data = await res.json()
      console.log('   Response data:', data);
      if (data.success) {
        console.log('   Setting stats:', data.data);
        setStats(data.data)
      } else {
        console.error('   Failed to fetch stats:', data.message);
      }
    } catch (error) {
      console.error('❌ Error fetching stats:', error)
    }
  }

  const fetchPaymentMethod = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/earnings/payment-method`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success && data.data) {
        setCardLast4(data.data.card_last_4)
      }
    } catch (error) {
      console.error('Error fetching payment method:', error)
    }
  }

  const fetchWithdrawals = async () => {
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/earnings/withdrawals?limit=10`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await res.json()
      if (data.success) {
        setWithdrawals(data.data.withdrawals)
      }
    } catch (error) {
      console.error('Error fetching withdrawals:', error)
    }
  }

  const handleUpdateCard = async () => {
    console.log('🔗 Setting up Stripe Connect account...');

    setPending(true)
    setErrorMsg('')
    try {
      const token = localStorage.getItem('token')
      const res = await fetch(`${API_URL}/api/earnings/payment-method`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          email: cardNumber, // Use cardNumber field for email temporarily
          country: 'US'
        })
      })
      const data = await res.json()

      if (data.success && data.onboarding_url) {
        console.log('✅ Stripe Connect account created');
        console.log('   Redirecting to onboarding...');

        // Redirect to Stripe onboarding
        window.location.href = data.onboarding_url
      } else if (data.success) {
        setCardLast4('Stripe')
        setShowUpdateCard(false)
        setSuccessMsg('Stripe Connect account set up successfully!')
        setCardNumber('')
      } else {
        setErrorMsg(data.message || 'Failed to set up Stripe Connect')
      }
    } catch (error) {
      console.error('❌ Error setting up Stripe Connect:', error);
      setErrorMsg('Network error. Please try again.')
    } finally {
      setPending(false)
    }
  }

  const handleWithdraw = async () => {
    console.log('🔵 Withdraw button clicked');
    console.log('Amount:', withdrawAmount);

    if (!withdrawAmount || parseFloat(withdrawAmount) <= 0) {
      console.log('❌ Invalid amount');
      setErrorMsg('Please enter a valid amount')
      return
    }

    console.log('✅ Amount valid, proceeding with withdrawal...');
    setPending(true)
    setErrorMsg('')
    try {
      const token = localStorage.getItem('token')
      console.log('🔑 Token:', token ? 'Present' : 'Missing');
      console.log('🌐 API URL:', `${API_URL}/api/earnings/withdraw`);
      console.log('📤 Request body:', { amount: parseFloat(withdrawAmount) });

      const res = await fetch(`${API_URL}/api/earnings/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ amount: parseFloat(withdrawAmount) })
      })

      console.log('📥 Response status:', res.status);
      const data = await res.json()
      console.log('📥 Response data:', data);

      if (data.success) {
        console.log('✅ Withdrawal successful');
        setShowWithdraw(false)
        setSuccessMsg('Withdrawal request submitted successfully')
        setWithdrawAmount('')
        // Refresh data
        await fetchAllData()
      } else {
        console.log('❌ Withdrawal failed:', data.message);
        setErrorMsg(data.message || 'Failed to process withdrawal')
      }
    } catch (error) {
      console.error('❌ Network error:', error);
      setErrorMsg('Network error. Please try again.')
    } finally {
      setPending(false)
    }
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-islamic-green" />
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Earnings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your earnings and withdrawals</p>
        </div>
        <QariTopBar />
      </div>

      {/* Success/Error Messages */}
      {successMsg && (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-emerald-800 text-sm">
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-red-800 text-sm">
          {errorMsg}
        </div>
      )}

      {/* Stats */}
      <section className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-[11px] text-gray-500">Total Students</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">{stats.totalStudents}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-[11px] text-gray-500">Total Appointments</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">{stats.totalAppointments}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-[11px] text-gray-500">Total Earnings</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">${stats.totalEarnings}</p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-[11px] text-gray-500">Total Withdrawn</p>
            <p className="mt-1 text-sm font-semibold text-gray-800">${stats.totalWithdrawals}</p>
          </div>
          <div className="rounded-lg border border-islamic-green bg-islamic-green/5 px-4 py-3">
            <p className="text-[11px] text-islamic-green">Available Balance</p>
            <p className="mt-1 text-sm font-semibold text-islamic-green">${stats.availableBalance}</p>
          </div>
        </div>
      </section>

      {/* Payment method + Withdraw */}
      <section className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-3">Payment Method</h3>
            <div className="flex items-center gap-3">
              <div className="inline-flex h-9 w-12 items-center justify-center rounded-md bg-gray-100 text-gray-700">
                <CreditCard size={18} />
              </div>
              <div className="text-sm text-gray-700">
                {cardLast4 ? (
                  <>
                    <span className="tracking-widest">•••• •••• •••• {cardLast4}</span>
                    <span className="ml-2 align-middle inline-block h-1.5 w-1.5 rounded-full bg-gray-400"></span>
                  </>
                ) : (
                  <span className="text-gray-500">No payment method added</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
            <button onClick={() => { setSuccessMsg(''); setErrorMsg(''); setShowUpdateCard(true) }} className="w-full sm:w-auto inline-flex items-center justify-center rounded-md border border-islamic-green text-islamic-green px-4 py-2 text-sm hover:bg-islamic-green/5 transition-colors">
              {cardLast4 ? 'Update your card' : 'Add payment method'}
            </button>
            <button
              onClick={() => {
                console.log('💰 Withdraw button clicked');
                console.log('Card Last 4:', cardLast4);
                console.log('Available Balance:', stats.availableBalance);
                console.log('Is Disabled:', !cardLast4 || parseFloat(stats.availableBalance) <= 0);
                setSuccessMsg('');
                setErrorMsg('');
                setShowWithdraw(true);
              }}
              disabled={!cardLast4 || parseFloat(stats.availableBalance) <= 0}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-md bg-islamic-green text-white px-4 py-2 text-sm hover:bg-islamic-green/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Withdraw Money
              <ArrowRight size={16} className="ml-2" />
            </button>
          </div>
        </div>
      </section>

      {/* Withdrawals */}
      <section className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-gray-800">Withdrawal History</h3>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500">
                <th className="text-left font-medium px-3 sm:px-4 py-2">Date</th>
                <th className="text-left font-medium px-3 sm:px-4 py-2">Amount</th>
                <th className="text-left font-medium px-3 sm:px-4 py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {withdrawals.length === 0 ? (
                <tr>
                  <td colSpan="3" className="px-3 sm:px-4 py-8 text-center text-gray-500">
                    No withdrawals yet
                  </td>
                </tr>
              ) : (
                withdrawals.map((w, idx) => (
                  <tr key={idx} className="text-gray-700">
                    <td className="px-3 sm:px-4 py-3 whitespace-nowrap">{formatDate(w.created_at)}</td>
                    <td className="px-3 sm:px-4 py-3 whitespace-nowrap">${parseFloat(w.amount).toFixed(2)}</td>
                    <td className="px-3 sm:px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] ${w.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                        w.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                        {w.status.charAt(0).toUpperCase() + w.status.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Update Card Modal - Stripe Connect Setup */}
      {showUpdateCard && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Set up Stripe Connect</h3>
              <button onClick={() => setShowUpdateCard(false)} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
            </div>
            {errorMsg && (
              <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800 text-xs">
                {errorMsg}
              </div>
            )}
            <div className="mb-4 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 text-xs">
              <p className="font-semibold mb-1">🔒 Secure Payment Setup via Stripe</p>
              <p>You'll be redirected to Stripe to securely set up your payout account. This allows you to receive withdrawals directly to your bank account or debit card.</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Email (optional)</label>
                <input
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="your@email.com"
                  type="email"
                  className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green/30 focus:border-islamic-green/50"
                />
                <p className="text-xs text-gray-500 mt-1">Leave blank to use your account email</p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button disabled={pending} onClick={() => setShowUpdateCard(false)} className="px-4 py-2 text-sm rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50">Cancel</button>
              <button
                disabled={pending}
                onClick={handleUpdateCard}
                className="inline-flex items-center rounded-md bg-islamic-green text-white px-4 py-2 text-sm hover:bg-islamic-green/90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {pending ? 'Setting up…' : 'Continue to Stripe'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdraw && (
        <div className="fixed inset-0 z-[60] bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-gray-800">Withdraw Money</h3>
              <button onClick={() => setShowWithdraw(false)} className="p-1 rounded hover:bg-gray-100"><X size={16} /></button>
            </div>
            {errorMsg && (
              <div className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-red-800 text-xs">
                {errorMsg}
              </div>
            )}
            <div className="mb-3 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-blue-800 text-xs">
              Available balance: ${stats.availableBalance}
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-600 mb-1">Amount (USD)</label>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Enter amount"
                  max={stats.availableBalance}
                  className="w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-islamic-green/30 focus:border-islamic-green/50"
                />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button disabled={pending} onClick={() => setShowWithdraw(false)} className="px-4 py-2 text-sm rounded-md border border-gray-200 text-gray-700 hover:bg-gray-50">Cancel</button>
              <button
                disabled={pending || !withdrawAmount}
                onClick={handleWithdraw}
                className="inline-flex items-center rounded-md bg-islamic-green text-white px-4 py-2 text-sm hover:bg-islamic-green/90 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {pending ? 'Processing…' : 'Withdraw'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
