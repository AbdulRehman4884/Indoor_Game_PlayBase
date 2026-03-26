import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useUpdateCurrentUser } from "@workspace/api-client-react";
import { Button, Input, Card, Select } from "@/components/ui/primitives";
import { User as UserIcon } from "lucide-react";

export default function Profile() {
  const { user, setUser } = useAuth();
  const updateMutation = useUpdateCurrentUser();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    language: 'en' as 'en'|'ur',
  });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if(user) {
      setFormData({
        name: user.name,
        phone: user.phone || '',
        language: user.language
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await updateMutation.mutateAsync({ data: formData });
      setUser(res);
      setMsg("Profile updated successfully");
      setTimeout(() => setMsg(""), 3000);
    } catch (err) {
      setMsg("Failed to update profile");
    }
  };

  if(!user) return null;

  return (
    <div className="container max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-4xl font-black mb-8">My Profile</h1>
      <Card className="border-white/10 p-8">
        <div className="flex items-center gap-6 mb-8 pb-8 border-b border-white/5">
          <div className="w-24 h-24 rounded-full bg-secondary border-2 border-primary flex items-center justify-center overflow-hidden">
            {user.avatarUrl ? <img src={user.avatarUrl} className="w-full h-full object-cover" alt="avatar"/> : <UserIcon className="w-10 h-10 text-muted-foreground" />}
          </div>
          <div>
            <h2 className="text-2xl font-bold">{user.name}</h2>
            <p className="text-muted-foreground font-medium">{user.email}</p>
            <div className="mt-2 inline-block px-3 py-1 bg-white/5 rounded-full text-xs font-bold uppercase tracking-wider text-primary border border-primary/20">
              {user.role.replace('_', ' ')}
            </div>
          </div>
        </div>

        {msg && <div className="mb-6 p-4 bg-primary/20 text-primary rounded-xl font-bold border border-primary/30 text-center">{msg}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Full Name</label>
            <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Phone Number</label>
            <Input value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-muted-foreground uppercase tracking-wider ml-1">Preferred Language</label>
            <Select value={formData.language} onChange={e => setFormData({...formData, language: e.target.value as 'en'|'ur'})}>
              <option value="en">English</option>
              <option value="ur">Urdu</option>
            </Select>
          </div>
          <div className="pt-4">
            <Button type="submit" size="lg" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
