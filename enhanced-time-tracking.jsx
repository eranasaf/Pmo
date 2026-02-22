import React, { useState, useEffect } from 'react';
import { Calendar, Clock, AlertCircle, CheckCircle2, Users, TrendingDown, Activity, AlertTriangle, Settings, BarChart3, PieChart } from 'lucide-react';

// Mock data structure - in production this comes from microservices
const MOCK_USERS = [
  { id: 1, name: 'רועי כהן', role: 'Developer' },
  { id: 2, name: 'שרה לוי', role: 'QA' },
  { id: 3, name: 'דוד מזרחי', role: 'PM' },
];

const TimeTrackingSystem = () => {
  const [currentUser] = useState({ id: 1, name: 'רועי כהן', role: 'super_user' });
  const [selectedView, setSelectedView] = useState('personal'); // 'personal' or 'admin'
  const [selectedUserId, setSelectedUserId] = useState(1);

  // Project definitions
  const projects = [
    { id: 1, name: 'פרויקט DATABASE', totalHours: 197, isGlobal: false },
    { id: 2, name: 'פרויקט CRM', totalHours: 142, isGlobal: false },
    { id: 3, name: 'פרויקט Backend', totalHours: 125, isGlobal: false },
    { id: 4, name: 'טיפול בבאגים', totalHours: null, isGlobal: true },
    { id: 5, name: 'זמן לימוד', totalHours: null, isGlobal: true },
    { id: 6, name: 'העלאת גרסה', totalHours: null, isGlobal: true },
  ];

  // Personal allocations - each user has their own slice
  const [allocations] = useState({
    1: { // User 1 (רועי)
      1: 80,  // DATABASE: 80 hours
      2: 50,  // CRM: 50 hours
      3: 60,  // Backend: 60 hours
    },
    2: { // User 2 (שרה)
      1: 60,  // DATABASE: 60 hours
      2: 50,  // CRM: 50 hours
      3: 40,  // Backend: 40 hours
    },
    3: { // User 3 (דוד)
      1: 57,  // DATABASE: 57 hours
      2: 42,  // CRM: 42 hours
      3: 25,  // Backend: 25 hours
    },
  });

  const days = [
    { key: 'sunday', label: 'ראשון', date: '1.2.26' },
    { key: 'monday', label: 'שני', date: '2.2.26' },
    { key: 'tuesday', label: 'שלישי', date: '3.2.26' },
    { key: 'wednesday', label: 'רביעי', date: '4.2.26' },
    { key: 'thursday', label: 'חמישי', date: '5.2.26' },
  ];

  // Attendance data per user
  const [attendanceHours] = useState({
    1: { sunday: 9.32, monday: 8.45, tuesday: 7.45, wednesday: 10.2, thursday: 8.45 },
    2: { sunday: 9.0, monday: 8.0, tuesday: 8.5, wednesday: 9.0, thursday: 8.0 },
    3: { sunday: 8.5, monday: 9.0, tuesday: 8.0, wednesday: 8.5, thursday: 9.0 },
  });

  // Time entries - userId -> projectId -> day -> hours
  const [timeEntries, setTimeEntries] = useState({
    1: { // User 1
      1: { sunday: 2.0, monday: 4.0, tuesday: 0, wednesday: 0, thursday: 0 },
      2: { sunday: 4.2, monday: 4.45, tuesday: 0, wednesday: 0, thursday: 0 },
      3: { sunday: 3.12, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      4: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      5: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      6: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
    },
    2: { // User 2
      1: { sunday: 4.0, monday: 3.0, tuesday: 4.0, wednesday: 0, thursday: 0 },
      2: { sunday: 3.0, monday: 3.0, tuesday: 2.5, wednesday: 0, thursday: 0 },
      3: { sunday: 2.0, monday: 2.0, tuesday: 2.0, wednesday: 0, thursday: 0 },
      4: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      5: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      6: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
    },
    3: { // User 3
      1: { sunday: 3.0, monday: 3.0, tuesday: 2.5, wednesday: 0, thursday: 0 },
      2: { sunday: 3.0, monday: 3.0, tuesday: 3.0, wednesday: 0, thursday: 0 },
      3: { sunday: 2.5, monday: 3.0, tuesday: 3.0, wednesday: 0, thursday: 0 },
      4: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      5: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
      6: { sunday: 0, monday: 0, tuesday: 0, wednesday: 0, thursday: 0 },
    },
  });

  const [saveBlocked, setSaveBlocked] = useState({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Calculate total reported hours for a user on a project
  const getTotalReportedHours = (userId, projectId) => {
    const entries = timeEntries[userId]?.[projectId] || {};
    return Object.values(entries).reduce((sum, hours) => sum + (parseFloat(hours) || 0), 0);
  };

  // Calculate remaining hours for a user's allocation
  const getRemainingHours = (userId, project) => {
    if (project.isGlobal) return null;
    const allocated = allocations[userId]?.[project.id] || 0;
    const reported = getTotalReportedHours(userId, project.id);
    return allocated - reported;
  };

  // Calculate daily totals for a user
  const getDailyTotal = (userId, day) => {
    return projects.reduce((sum, project) => {
      return sum + (parseFloat(timeEntries[userId]?.[project.id]?.[day]) || 0);
    }, 0);
  };

  // Check if daily total matches attendance
  const isDailyValid = (userId, day) => {
    const total = getDailyTotal(userId, day);
    const attendance = attendanceHours[userId]?.[day] || 0;
    return Math.abs(total - attendance) < 0.01;
  };

  // Check if ANY day is invalid for a user
  const hasAnyInvalidDay = (userId) => {
    return days.some(day => !isDailyValid(userId, day.key));
  };

  // Handle hour input change
  const handleHourChange = (userId, projectId, day, value) => {
    const numValue = value === '' ? 0 : parseFloat(value) || 0;
    
    // Check if this would exceed allocation
    const project = projects.find(p => p.id === projectId);
    if (!project.isGlobal) {
      const allocated = allocations[userId]?.[projectId] || 0;
      const currentTotal = getTotalReportedHours(userId, projectId);
      const currentDayValue = timeEntries[userId]?.[projectId]?.[day] || 0;
      const newTotal = currentTotal - currentDayValue + numValue;
      
      if (newTotal > allocated) {
        alert(`לא ניתן לחרוג מהמכסה האישית שלך: ${allocated} שעות`);
        return;
      }
    }

    setTimeEntries(prev => ({
      ...prev,
      [userId]: {
        ...prev[userId],
        [projectId]: {
          ...prev[userId][projectId],
          [day]: numValue,
        },
      },
    }));
    setHasUnsavedChanges(true);
  };

  // Update save blocked status
  useEffect(() => {
    const blocked = {};
    MOCK_USERS.forEach(user => {
      blocked[user.id] = hasAnyInvalidDay(user.id);
    });
    setSaveBlocked(blocked);
  }, [timeEntries]);

  // Get all users working on a project today
  const getUsersOnProject = (projectId) => {
    const today = 'monday'; // Mock current day
    return MOCK_USERS.filter(user => {
      const hours = timeEntries[user.id]?.[projectId]?.[today] || 0;
      return hours > 0;
    }).map(user => ({
      ...user,
      hours: timeEntries[user.id]?.[projectId]?.[today]
    }));
  };

  // Calculate project utilization
  const getProjectUtilization = (projectId) => {
    const project = projects.find(p => p.id === projectId);
    if (project.isGlobal) return null;
    
    const totalReported = MOCK_USERS.reduce((sum, user) => {
      return sum + getTotalReportedHours(user.id, projectId);
    }, 0);
    
    return {
      reported: totalReported,
      total: project.totalHours,
      percentage: (totalReported / project.totalHours * 100).toFixed(1)
    };
  };

  // Get red flags
  const getRedFlags = () => {
    const flags = [];
    
    // Check for over-budget projects
    projects.filter(p => !p.isGlobal).forEach(project => {
      const util = getProjectUtilization(project.id);
      if (util.percentage > 100) {
        flags.push({
          type: 'over_budget',
          severity: 'high',
          message: `${project.name} חרג ממכסת השעות (${util.percentage}%)`,
          project: project.name
        });
      } else if (util.percentage > 90) {
        flags.push({
          type: 'warning',
          severity: 'medium',
          message: `${project.name} קרוב למכסה (${util.percentage}%)`,
          project: project.name
        });
      }
    });

    // Check for attendance mismatches
    MOCK_USERS.forEach(user => {
      days.forEach(day => {
        if (!isDailyValid(user.id, day.key)) {
          const total = getDailyTotal(user.id, day.key);
          const attendance = attendanceHours[user.id]?.[day.key];
          const diff = Math.abs(total - attendance);
          flags.push({
            type: 'attendance_mismatch',
            severity: 'high',
            message: `${user.name} - אי התאמה ב${day.label} (${diff.toFixed(2)} שעות)`,
            user: user.name,
            day: day.label
          });
        }
      });
    });

    return flags;
  };

  // Personal Dashboard Component
  const PersonalDashboard = ({ userId }) => {
    const user = MOCK_USERS.find(u => u.id === userId);
    const canSave = !saveBlocked[userId];

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-1">שלום {user.name}</h2>
              <p className="text-blue-100">תפקיד: {user.role}</p>
            </div>
            <div className="text-left">
              <div className="text-sm text-blue-100">סטטוס שמירה</div>
              <div className={`text-2xl font-bold flex items-center gap-2 ${canSave ? 'text-green-300' : 'text-red-300'}`}>
                {canSave ? <CheckCircle2 className="w-6 h-6" /> : <AlertCircle className="w-6 h-6" />}
                {canSave ? 'ניתן לשמור' : 'נדרש תיקון'}
              </div>
            </div>
          </div>
        </div>

        {/* Time Grid */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-slate-700 to-slate-800 text-white">
                  <th className="px-4 py-4 text-right font-semibold border-l border-slate-600">פרויקט</th>
                  <th className="px-4 py-4 text-center font-semibold border-l border-slate-600">מכסה אישית</th>
                  {days.map(day => (
                    <th key={day.key} className="px-4 py-4 text-center font-semibold border-l border-slate-600">
                      <div>{day.label}</div>
                      <div className="text-xs font-normal opacity-90">{day.date}</div>
                    </th>
                  ))}
                  <th className="px-4 py-4 text-center font-semibold border-l border-slate-600">סה"כ דיווח</th>
                  <th className="px-4 py-4 text-center font-semibold">שעות שנותרו</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project, idx) => {
                  const personalAllocation = allocations[userId]?.[project.id];
                  const hasAccess = project.isGlobal || personalAllocation > 0;
                  
                  if (!hasAccess) return null;

                  return (
                    <tr 
                      key={project.id} 
                      className={`${idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'} hover:bg-blue-50 transition-colors ${project.isGlobal ? 'bg-amber-50 hover:bg-amber-100' : ''}`}
                    >
                      <td className="px-4 py-3 text-right font-medium border-l border-slate-200">
                        {project.isGlobal && <span className="text-amber-600 text-xs mr-2">●</span>}
                        {project.name}
                      </td>
                      <td className="px-4 py-3 text-center border-l border-slate-200">
                        {personalAllocation ? (
                          <span className="font-semibold text-blue-700">{personalAllocation}</span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>
                      {days.map(day => (
                        <td key={day.key} className="px-2 py-3 text-center border-l border-slate-200">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={timeEntries[userId]?.[project.id]?.[day.key] || ''}
                            onChange={(e) => handleHourChange(userId, project.id, day.key, e.target.value)}
                            className="w-20 px-2 py-1 text-center border border-slate-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="0"
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3 text-center font-semibold text-blue-700 border-l border-slate-200">
                        {getTotalReportedHours(userId, project.id).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {project.isGlobal ? (
                          <span className="text-slate-400">-</span>
                        ) : (
                          <span className={getRemainingHours(userId, project) < 0 ? 'text-red-600' : 'text-green-600'}>
                            {getRemainingHours(userId, project).toFixed(2)}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}

                <tr className="bg-slate-200">
                  <td colSpan="9" className="py-1"></td>
                </tr>

                <tr className="bg-slate-100 font-bold">
                  <td className="px-4 py-4 text-right border-l border-slate-300" colSpan="2">
                    סך הכל דיווח יומי
                  </td>
                  {days.map(day => (
                    <td 
                      key={day.key} 
                      className={`px-4 py-4 text-center border-l border-slate-300 text-lg font-bold transition-colors ${
                        isDailyValid(userId, day.key)
                          ? 'bg-green-100 text-green-700' 
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-2">
                        {isDailyValid(userId, day.key) ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <AlertCircle className="w-5 h-5" />
                        )}
                        {getDailyTotal(userId, day.key).toFixed(2)}
                      </div>
                    </td>
                  ))}
                  <td colSpan="2"></td>
                </tr>

                <tr className="bg-blue-50">
                  <td className="px-4 py-3 text-right font-semibold border-l border-slate-300" colSpan="2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-blue-600" />
                      שעות נוכחות
                    </div>
                  </td>
                  {days.map(day => (
                    <td key={day.key} className="px-4 py-3 text-center font-semibold text-slate-700 border-l border-slate-300">
                      {attendanceHours[userId]?.[day.key]?.toFixed(2)}
                    </td>
                  ))}
                  <td colSpan="2"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-center">
          <button
            disabled={!canSave || !hasUnsavedChanges}
            className={`px-8 py-4 rounded-xl font-bold text-lg transition-all ${
              canSave && hasUnsavedChanges
                ? 'bg-green-600 hover:bg-green-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
            onClick={() => {
              setHasUnsavedChanges(false);
              alert('השינויים נשמרו בהצלחה!');
            }}
          >
            {canSave ? '💾 שמור שינויים' : '⚠️ לא ניתן לשמור - יש אי התאמות'}
          </button>
        </div>
      </div>
    );
  };

  // Admin Dashboard Component
  const AdminDashboard = () => {
    const redFlags = getRedFlags();
    const today = 'monday';

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl shadow-lg p-6 text-white">
          <div className="flex items-center gap-3">
            <Settings className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">לוח בקרה - Super User</h2>
              <p className="text-purple-100">תצוגה מלאה על כל המערכת</p>
            </div>
          </div>
        </div>

        {/* Red Flags Panel */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-red-600" />
            <h3 className="text-xl font-bold text-slate-800">התראות ({redFlags.length})</h3>
          </div>
          {redFlags.length === 0 ? (
            <div className="text-center py-8 text-green-600">
              <CheckCircle2 className="w-12 h-12 mx-auto mb-2" />
              <p className="font-semibold">אין התראות - הכל תקין!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {redFlags.map((flag, idx) => (
                <div 
                  key={idx} 
                  className={`p-4 rounded-lg border-r-4 ${
                    flag.severity === 'high' ? 'bg-red-50 border-red-500' : 'bg-yellow-50 border-yellow-500'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className={`w-5 h-5 ${flag.severity === 'high' ? 'text-red-600' : 'text-yellow-600'}`} />
                    <span className="font-semibold">{flag.message}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Real-time Activity */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="w-6 h-6 text-blue-600" />
            <h3 className="text-xl font-bold text-slate-800">מי עובד על מה היום? ({today})</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.filter(p => !p.isGlobal).map(project => {
              const users = getUsersOnProject(project.id);
              return (
                <div key={project.id} className="border border-slate-200 rounded-lg p-4">
                  <h4 className="font-semibold text-slate-800 mb-2">{project.name}</h4>
                  {users.length === 0 ? (
                    <p className="text-sm text-slate-500">אין עובדים היום</p>
                  ) : (
                    <div className="space-y-1">
                      {users.map(user => (
                        <div key={user.id} className="flex items-center justify-between text-sm">
                          <span className="text-slate-700">{user.name}</span>
                          <span className="font-semibold text-blue-600">{user.hours.toFixed(2)} שעות</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Resource Utilization */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <PieChart className="w-6 h-6 text-green-600" />
            <h3 className="text-xl font-bold text-slate-800">ניצול משאבים</h3>
          </div>
          <div className="space-y-4">
            {projects.filter(p => !p.isGlobal).map(project => {
              const util = getProjectUtilization(project.id);
              const percentage = parseFloat(util.percentage);
              const color = percentage > 90 ? 'bg-red-500' : percentage > 70 ? 'bg-yellow-500' : 'bg-green-500';
              
              return (
                <div key={project.id}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-slate-800">{project.name}</span>
                    <span className="text-sm text-slate-600">
                      {util.reported.toFixed(2)} / {util.total} ({util.percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-3">
                    <div 
                      className={`${color} h-3 rounded-full transition-all`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly Burn-down Preview */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <div className="flex items-center gap-3 mb-4">
            <TrendingDown className="w-6 h-6 text-purple-600" />
            <h3 className="text-xl font-bold text-slate-800">Burn-down שבועי</h3>
          </div>
          <div className="text-center py-8 text-slate-500">
            <BarChart3 className="w-16 h-16 mx-auto mb-3 opacity-50" />
            <p>תצוגת גרף תתווסף בגרסה הבאה</p>
            <p className="text-sm">(Chart.js integration)</p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Navigation */}
        {currentUser.role === 'super_user' && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-6 flex gap-4">
            <button
              onClick={() => setSelectedView('personal')}
              className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
                selectedView === 'personal'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Users className="w-5 h-5 inline mr-2" />
              תצוגה אישית
            </button>
            <button
              onClick={() => setSelectedView('admin')}
              className={`flex-1 py-3 px-6 rounded-lg font-semibold transition-all ${
                selectedView === 'admin'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Settings className="w-5 h-5 inline mr-2" />
              לוח בקרה מנהל
            </button>
          </div>
        )}

        {/* User Selector (for demo purposes in personal view) */}
        {selectedView === 'personal' && currentUser.role === 'super_user' && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-2">בחר משתמש לצפייה:</label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(parseInt(e.target.value))}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {MOCK_USERS.map(user => (
                <option key={user.id} value={user.id}>{user.name} ({user.role})</option>
              ))}
            </select>
          </div>
        )}

        {/* Main Content */}
        {selectedView === 'personal' ? (
          <PersonalDashboard userId={selectedUserId} />
        ) : (
          <AdminDashboard />
        )}

        {/* Legend */}
        <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">מקרא</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <div className="font-semibold text-slate-800">תקין</div>
                <div className="text-sm text-slate-600">שעות דיווח = נוכחות</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <div className="font-semibold text-slate-800">חסימת שמירה</div>
                <div className="text-sm text-slate-600">יש אי התאמה בנוכחות</div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                <span className="text-2xl text-amber-600">●</span>
              </div>
              <div>
                <div className="font-semibold text-slate-800">פרויקטים גלובליים</div>
                <div className="text-sm text-slate-600">ללא מכסת שעות</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimeTrackingSystem;
