import { Bell, Calendar as CalendarIcon, CheckCircle2, Gauge, LogOut } from 'lucide-react'

export default function Overview() {
  const data = {
    user: {
      name: 'Umer Khalid',
      role: 'Student',
      avatar: 'https://i.pravatar.cc/120?img=12',
      greetingName: 'Umer',
      points: 8966,
      selectedDate: 25,
      monthLabel: 'December 2025',
    },
    lessons: [
      { id: 1, title: 'Lesson 01', subtitle: 'Understand Quran', color: 'bg-indigo-50', dot: 'bg-indigo-400', chapters: 24, files: 8 },
      { id: 2, title: 'Lesson 02', subtitle: 'Understand Quran', color: 'bg-amber-50', dot: 'bg-amber-400', chapters: 24, files: 8 },
      { id: 3, title: 'Lesson 03', subtitle: 'Understand Quran', color: 'bg-green-50', dot: 'bg-green-400', chapters: 24, files: 8 },
    ],
    hoursSpent: [
      { m: 'Jan', learning: 28, lessons: 40 },
      { m: 'Feb', learning: 18, lessons: 50 },
      { m: 'Mar', learning: 30, lessons: 64 },
      { m: 'Apr', learning: 32, lessons: 55 },
      { m: 'May', learning: 14, lessons: 28 },
      { m: 'Jun', learning: 10, lessons: 20 },
    ],
    leaderboard: [
      { rank: 1, name: 'Kashif', course: 53, hour: 250, point: '13,450' },
      { rank: 2, name: 'Noor', course: 88, hour: 212, point: '10,333' },
      { rank: 3, name: 'Aisha', course: 41, hour: 184, point: '9,240' },
    ],
    todos: [
      { text: 'Call Scheduled with qari Saqib', time: '02:40 PM', done: false },
      { text: 'Quran Learning', time: '02:40 PM', done: false },
      { text: 'Call Scheduled with qari Saqib', time: '04:50 PM', done: true },
      { text: 'Quran Learning', time: '04:50 PM', done: true },
    ],
  }

  return (
    <div className="ml-[180px] min-h-screen bg-gray-50">
      {/* Header */}
      <div className="px-6 pt-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-900">Hello {data.user.greetingName} 👋</h1>
            <p className="text-[12px] text-gray-500">Let's learn something new today!</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="h-9 px-3 rounded-md bg-white border border-gray-200 flex items-center gap-2 text-sm text-gray-700">
              <Bell size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Main grid */}
      <div className="px-6 pt-4 grid gap-6 lg:grid-cols-12">
        {/* Left content */}
        <div className="lg:col-span-9 space-y-4">
          {/* Lesson cards */}
          <div className="grid gap-4" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            {data.lessons.map((c) => (
              <div key={c.id} className={`${c.color} rounded-xl border border-gray-200/70 p-4`}>
                <div className="flex items-center gap-2 text-gray-600 text-xs">
                  <span className={`h-6 w-6 rounded-full ${c.dot} inline-flex items-center justify-center text-white`}>✿</span>
                  {c.title}
                </div>
                <div className="mt-1 font-semibold text-gray-800">{c.subtitle}</div>
                <div className="mt-3 flex items-center gap-4 text-[11px] text-gray-600">
                  <span className="flex items-center gap-1">📘 {c.chapters}</span>
                  <span className="flex items-center gap-1">📑 {c.files}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Hours + Performance */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Hours Spent (stacked bars) */}
            <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center gap-3">
                <div className="text-sm font-semibold text-gray-800">Hours Spent</div>
                <div className="text-[11px] text-gray-500">Learning • Lessons</div>
              </div>
              <div className="mt-5 grid grid-cols-6 gap-4 h-56 items-end">
                {data.hoursSpent.map((h, i) => (
                  <div key={i} className="flex flex-col gap-2 items-center">
                    <div className="w-8 flex flex-col rounded-t overflow-hidden">
                      <div className="bg-amber-300/70" style={{ height: `${Math.max(6, h.learning)}%` }}></div>
                      <div className="bg-amber-500/70" style={{ height: `${Math.max(8, h.lessons)}%` }}></div>
                    </div>
                    <div className="text-[10px] text-gray-500">{h.m}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Performance Gauge */}
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-gray-800">Performance</div>
                <div className="text-[11px] text-gray-500">Monthly</div>
              </div>
              <div className="mt-6 flex flex-col items-center">
                <div className="h-36 w-36 rounded-full bg-amber-100 flex items-center justify-center relative">
                  <Gauge className="text-amber-500" size={64} />
                  <div className="absolute -bottom-5 text-xs text-gray-600">Point Progress</div>
                </div>
                <div className="mt-8 text-sm text-gray-700">Your Point: <span className="font-semibold">{(data.user.points / 1000).toFixed(3)}</span></div>
              </div>
            </div>
          </div>

          {/* Leaderboard */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-sm font-semibold text-gray-800 mb-4">Leader Board</div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-left text-gray-500">
                    <th className="py-2 pr-4">Rank</th>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Course</th>
                    <th className="py-2 pr-4">Hour</th>
                    <th className="py-2 pr-4">Point</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leaderboard.map((row) => (
                    <tr key={row.rank} className="border-t border-gray-100">
                      <td className="py-2 pr-4">{row.rank}</td>
                      <td className="py-2 pr-4">{row.name}</td>
                      <td className="py-2 pr-4">{row.course}</td>
                      <td className="py-2 pr-4">{row.hour}</td>
                      <td className="py-2 pr-4 text-emerald-600">{row.point}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right rail */}
        <div className="lg:col-span-3 space-y-6">
          {/* Profile card + logout */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <button className="h-8 px-3 rounded-md bg-gray-100 border border-gray-200 text-xs text-gray-700 flex items-center gap-2">
                <LogOut size={14} /> Logout
              </button>
              <div className="h-10 w-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-semibold">D</div>
            </div>
            <div className="mt-4 flex items-center justify-center">
              <div className="relative">
                <div className="h-24 w-24 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300 p-1">
                  <div className="h-full w-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                    <img src={data.user.avatar} alt={data.user.name} className="h-22 w-22 object-cover" />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-3 text-center">
              <div className="text-sm font-medium text-gray-800">{data.user.name} <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle ml-1"></span></div>
              <div className="text-[11px] text-gray-500">{data.user.role}</div>
            </div>
          </div>

          {/* Calendar */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-gray-800">{data.user.monthLabel}</div>
              <CalendarIcon size={16} className="text-gray-500" />
            </div>
            <div className="grid grid-cols-7 gap-1 mt-3 text-center text-[11px] text-gray-600">
              {['M','T','W','T','F','S','S'].map((d, i) => (
                <div key={i} className="py-1">{d}</div>
              ))}
              {Array.from({ length: 35 }).map((_, i) => {
                const day = i + 1
                const isSelected = day === data.user.selectedDate
                return (
                  <div key={i} className={`py-2 rounded ${isSelected ? 'bg-islamic-green text-white' : 'bg-gray-50 text-gray-700'}`}>{day}</div>
                )
              })}
            </div>
          </div>

          {/* To-do list */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="text-sm font-semibold text-gray-800 mb-3">To Do List</div>
            <div className="space-y-3 text-sm">
              {data.todos.map((item, i) => (
                <label key={i} className="flex items-start gap-3">
                  <input type="checkbox" defaultChecked={item.done} className="mt-1 h-4 w-4 rounded border-gray-300" />
                  <div>
                    <div className="flex items-center gap-2 text-gray-800">
                      {item.done && <CheckCircle2 size={14} className="text-emerald-500" />}
                      {item.text}
                    </div>
                    <div className="text-[11px] text-rose-500">{item.time}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 