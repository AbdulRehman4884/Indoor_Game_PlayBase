import { useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/primitives";
import { 
  Settings,
  Users,
  Clock,
  Building,
  Shield,
  Bell,
  Palette,
  Save
} from "lucide-react";

export default function SettingsPage() {
  const { isAuthenticated, user, isAdmin, isPlayer, isCafeOwner } = useAuth();
  const [activeTab, setActiveTab] = useState("club");

  if (!isAuthenticated) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please login to access settings</h2>
          <Link href="/auth">
            <Button>Login</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isPlayer) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          Access denied for players.
          <div className="mt-4">
            <Link href="/venues">
              <Button>Go to venues</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }
  if (isCafeOwner) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        <div className="text-center">
          Access denied for cafe owners.
          <div className="mt-4">
            <Link href="/cafe">
              <Button>Go to cafe</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "club", label: "Club Info", icon: Building },
    { id: "timings", label: "Timings", icon: Clock },
    { id: "users", label: "Users & Roles", icon: Users },
    { id: "permissions", label: "Permissions", icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-background py-6 sm:py-10">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-display font-black text-2xl sm:text-3xl text-white flex items-center gap-3">
            <Settings className="w-8 h-8 text-primary" />
            SETTINGS
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Manage club configuration and users</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="padel-card p-2">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${
                    activeTab === tab.id 
                      ? 'bg-primary/10 text-primary' 
                      : 'text-muted-foreground hover:bg-white/5'
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  <span className="font-bold text-sm">{tab.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Content */}
          <div className="lg:col-span-3">
            {activeTab === "club" && (
              <div className="padel-card p-6">
                <h2 className="font-bold text-white text-lg mb-6">Club Information</h2>
                <form className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Club Name
                      </label>
                      <input
                        type="text"
                        defaultValue="Padel Club"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        defaultValue="0300-1234567"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Address
                    </label>
                    <input
                      type="text"
                      defaultValue="123 Sports Avenue, Lahore"
                      className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Email
                      </label>
                      <input
                        type="email"
                        defaultValue="info@padelclub.pk"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Website
                      </label>
                      <input
                        type="url"
                        defaultValue="https://padelclub.pk"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="pt-4">
                    <Button>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === "timings" && (
              <div className="padel-card p-6">
                <h2 className="font-bold text-white text-lg mb-6">Club Timings</h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Opening Time
                      </label>
                      <input
                        type="time"
                        defaultValue="08:00"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                        Closing Time
                      </label>
                      <input
                        type="time"
                        defaultValue="22:00"
                        className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Slot Duration (minutes)
                    </label>
                    <select className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary">
                      <option value="30">30 minutes</option>
                      <option value="60">60 minutes</option>
                      <option value="90">90 minutes</option>
                    </select>
                  </div>

                  <div className="border-t border-white/10 pt-4">
                    <h3 className="font-bold text-white text-sm mb-3">Special Timings</h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span className="text-sm text-white">Ramadan Timing</span>
                        <input type="checkbox" className="w-4 h-4" />
                      </div>
                      <div className="flex items-center justify-between p-3 bg-background rounded-lg">
                        <span className="text-sm text-white">Weekend Extended Hours</span>
                        <input type="checkbox" defaultChecked className="w-4 h-4" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4">
                    <Button>
                      <Save className="w-4 h-4 mr-2" />
                      Save Timings
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "users" && (
              <div className="padel-card p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-bold text-white text-lg">Users & Roles</h2>
                  <Button size="sm">
                    <Users className="w-4 h-4 mr-2" />
                    Add User
                  </Button>
                </div>
                
                <div className="space-y-3">
                  {[
                    { name: "Admin User", email: "admin@padelclub.pk", role: "Founder", status: "active" },
                    { name: "Manager Ali", email: "ali@padelclub.pk", role: "Manager", status: "active" },
                    { name: "Cashier Sara", email: "sara@padelclub.pk", role: "Cashier", status: "active" },
                    { name: "Coach Ahmad", email: "ahmad@padelclub.pk", role: "Coach", status: "active" },
                  ].map((u, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-background rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-sm font-bold text-primary">
                            {u.name.split(' ').map(n => n[0]).join('')}
                          </span>
                        </div>
                        <div>
                          <div className="font-bold text-white text-sm">{u.name}</div>
                          <div className="text-xs text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          u.role === 'Founder' ? 'bg-sky-500/20 text-sky-300' :
                          u.role === 'Manager' ? 'bg-blue-500/20 text-blue-300' :
                          u.role === 'Cashier' ? 'bg-amber-500/20 text-amber-300' :
                          'bg-emerald-500/20 text-emerald-300'
                        }`}>
                          {u.role}
                        </span>
                        <Button variant="ghost" size="sm">
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "permissions" && (
              <div className="padel-card p-6">
                <h2 className="font-bold text-white text-lg mb-6">Role Permissions</h2>
                <p className="text-muted-foreground text-sm mb-6">
                  Configure what each role can access in the system.
                </p>
                
                <div className="space-y-4">
                  {["Manager", "Cashier", "Cafe Staff", "Coach"].map(role => (
                    <div key={role} className="p-4 bg-background rounded-xl">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-white">{role}</span>
                        <Button variant="outline" size="sm">Configure</Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {["Dashboard", "Bookings", "Billing", "Customers", "Finance", "Reports"].map(perm => (
                          <span key={perm} className="text-xs px-2 py-1 rounded bg-white/5 text-muted-foreground">
                            {perm}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
