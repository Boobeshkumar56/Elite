import { UserButton } from '@clerk/clerk-react'
import { 
  LayoutDashboard, 
  Users, 
  CalendarCheck,
  ShieldCheck
} from 'lucide-react'

export default function BottomNav({ activeTab, setActiveTab, isAdmin }) {

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  ]

  if (isAdmin) {
    menuItems.push({ id: 'admin', label: 'Admin', icon: ShieldCheck })
  }

  return (
    <div className="bottom-nav-container">
      <nav className="bottom-nav-capsule">
        {/* Navigation Tabs */}
        <div className="nav-tabs">
          {menuItems.map((item) => {
            const IconComponent = item.icon
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`nav-tab-item ${activeTab === item.id ? 'active' : ''}`}
              >
                <IconComponent size={18} className="nav-icon" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>

        {/* Separator */}
        <div className="nav-separator"></div>

        {/* User Account Profile */}
        <div className="nav-user-profile">
          <UserButton 
            afterSignOutUrl="/"
            appearance={{
              elements: {
                userButtonAvatarBox: 'user-avatar-custom'
              }
            }}
          />
        </div>
      </nav>
    </div>
  )
}
