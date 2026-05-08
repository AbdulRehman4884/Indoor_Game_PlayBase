import { useState, useEffect } from "react";
import { useGetMyVenues, useCreateVenue, useUpdateVenue, useDeleteVenue } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button, Input } from "@/components/ui/primitives";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";
import { ArrowLeft, Building2, Plus, Edit3, Trash2, CheckCircle, MapPin, Clock, Layers } from "lucide-react";
import type { Venue, VenueCourt } from "@workspace/api-client-react";

const SPORTS = ["Cricket", "Badminton", "Football", "Basketball", "Squash", "Snooker", "Tennis", "Volleyball", "Padel", "Table tennis"];
const AMENITIES = ["Parking", "Washroom", "Cafeteria", "WiFi", "AC", "Locker Room", "First Aid", "Security"];
const CITIES = ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Faisalabad", "Multan", "Peshawar", "Quetta"];

type VenueCourtForm = { name: string; sports: string[]; pricePerHour: number | null };

const EMPTY_FORM = {
  name: "", description: "", city: "", address: "",
  sports: [] as string[], amenities: [] as string[],
  courts: [] as VenueCourtForm[],
  pricePerHour: 0, imageUrl: "", openTime: "08:00", closeTime: "22:00", isActive: true,
};

function normalizeCourtsForApi(rows: VenueCourtForm[]): VenueCourt[] {
  return rows
    .filter((c) => c.name.trim() && c.sports.length > 0)
    .map((c) => ({
      name: c.name.trim(),
      sports: c.sports.map((s) => s.toLowerCase()),
      pricePerHour:
        c.pricePerHour === null ||
        c.pricePerHour === undefined ||
        !Number.isFinite(Number(c.pricePerHour))
          ? null
          : Number(c.pricePerHour),
    }));
}

function hasCourtSports(rows: VenueCourtForm[]) {
  return rows.some((c) => c.name.trim() && c.sports.length > 0);
}

export default function VenueManagerVenuesPage() {
  const { isVenueManager } = useAuth();
  const { data: venues, isLoading, refetch } = useGetMyVenues();
  const createMutation = useCreateVenue();
  const updateMutation = useUpdateVenue();
  const deleteMutation = useDeleteVenue();

  const [showForm, setShowForm] = useState(false);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [error, setError] = useState("");

  if (!isVenueManager) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Access denied</p>
      </div>
    );
  }

  const openCreate = () => {
    setEditingVenue(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setShowForm(true);
  };

  const openEdit = (venue: Venue) => {
    setEditingVenue(venue);
    setForm({
      name: venue.name, description: venue.description || "", city: venue.city, address: venue.address,
      sports: venue.sports.map((s) => s.toLowerCase()), amenities: venue.amenities, pricePerHour: venue.pricePerHour,
      courts: (venue.courts ?? []).map((c) => ({
        name: c.name,
        sports: c.sports.map((s) => s.toLowerCase()),
        pricePerHour: c.pricePerHour ?? null,
      })),
      imageUrl: venue.imageUrl || "", openTime: venue.openTime, closeTime: venue.closeTime, isActive: venue.isActive,
    });
    setError("");
    setShowForm(true);
  };

  const toggleArrayItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter(x => x !== item) : [...arr, item];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.name || !form.city || !form.address) {
      setError("Name, city, and address are required");
      return;
    }
    if (form.sports.length === 0 && !hasCourtSports(form.courts)) {
      setError("Add at least one venue sport, or define at least one court with a name and sports");
      return;
    }
    const courtsPayload = normalizeCourtsForApi(form.courts);
    const payload = { ...form, courts: courtsPayload };
    try {
      if (editingVenue) {
        await updateMutation.mutateAsync({ venueId: editingVenue.id, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      setShowForm(false);
      refetch();
    } catch (err: any) {
      setError(err?.response?.data?.message || "Failed to save venue");
    }
  };

  const handleDelete = async (venueId: number, name: string) => {
    if (!confirm(`Delete venue "${name}"? This cannot be undone.`)) return;
    await deleteMutation.mutateAsync({ venueId });
    refetch();
  };

  const inputClass = "w-full bg-background border border-border rounded-xl px-4 py-3 text-white placeholder-muted-foreground focus:outline-none focus:border-primary text-sm";

  return (
    <div className="min-h-screen bg-background py-10">
      <div className="container mx-auto px-4">
        <Link href="/venue-manager" className="inline-flex items-center gap-2 text-muted-foreground hover:text-white transition-colors mb-8">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>

        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display font-black text-3xl text-white">MY VENUES</h1>
          <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" /> Add Venue</Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => <div key={i} className="h-48 bg-card rounded-2xl animate-pulse" />)}
          </div>
        ) : !venues?.length ? (
          <div className="text-center py-20 bg-card border border-border rounded-2xl">
            <Building2 className="w-16 h-16 text-muted-foreground/20 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-muted-foreground mb-2">No venues yet</h3>
            <p className="text-muted-foreground/60 mb-6">Add your first venue to start receiving bookings</p>
            <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" /> Add Venue</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {venues.map(venue => (
              <motion.div
                key={venue.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-card border border-border rounded-2xl overflow-hidden"
              >
                <div className="h-40 bg-gradient-to-br from-primary/20 to-card relative">
                  {venue.imageUrl && (
                    <img src={venue.imageUrl} alt={venue.name} className="w-full h-full object-cover" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                    <div>
                      <h3 className="font-display font-black text-xl text-white">{venue.name}</h3>
                      <div className="flex items-center gap-1 text-sm text-white/80">
                        <MapPin className="w-3 h-3" /> {venue.city}
                      </div>
                    </div>
                    <div className={`flex items-center gap-1 text-xs font-bold px-3 py-1 rounded-full ${venue.isActive ? "bg-green-500/80 text-white" : "bg-gray-500/80 text-white"}`}>
                      {venue.isActive ? <CheckCircle className="w-3 h-3" /> : null}
                      {venue.isActive ? "Active" : "Inactive"}
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground mb-3">
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{venue.openTime}–{venue.closeTime}</span>
                    <span className="font-black text-primary">PKR {venue.pricePerHour.toLocaleString()}/hr</span>
                  </div>
                  {(venue.courts?.length ?? 0) > 0 && (
                    <div className="flex items-start gap-2 text-xs text-muted-foreground mb-2">
                      <Layers className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        {venue.courts!.length} area{venue.courts!.length > 1 ? "s" : ""}:{" "}
                        {venue.courts!.map((c) => `${c.name} (${c.sports.join(", ")})`).join(" · ")}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {venue.sports.map(s => (
                      <span key={s} className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-lg capitalize">{s}</span>
                    ))}
                  </div>
                  <div className="flex gap-3">
                    <Button size="sm" variant="outline" onClick={() => openEdit(venue)} className="flex-1">
                      <Edit3 className="w-4 h-4 mr-2" /> Edit
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => handleDelete(venue.id, venue.name)} disabled={deleteMutation.isPending}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Cafe owner invites moved to /venue-manager/users */}
      </div>

      {/* Venue Form Modal */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 bg-black/70 z-50 overflow-y-auto">
            <div className="min-h-screen flex items-start justify-center pt-16 pb-10 px-4">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                className="bg-card border border-border rounded-2xl p-8 w-full max-w-2xl"
              >
                <h2 className="font-display font-black text-2xl text-white mb-6">
                  {editingVenue ? "EDIT VENUE" : "ADD VENUE"}
                </h2>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Venue Name *</label>
                    <input type="text" placeholder="e.g. Diamond Sports Arena" value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className={inputClass} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-muted-foreground mb-2">City *</label>
                      <select value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))} className={inputClass}>
                        <option value="">Select City</option>
                        {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-muted-foreground mb-2">Price Per Hour (PKR) *</label>
                      <input type="number" placeholder="2000" value={form.pricePerHour}
                        onChange={e => setForm(f => ({ ...f, pricePerHour: parseInt(e.target.value) || 0 }))}
                        className={inputClass} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Address *</label>
                    <input type="text" placeholder="Full address" value={form.address}
                      onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className={inputClass} />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-muted-foreground mb-2">Open Time</label>
                      <input type="time" value={form.openTime}
                        onChange={e => setForm(f => ({ ...f, openTime: e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-muted-foreground mb-2">Close Time</label>
                      <input type="time" value={form.closeTime}
                        onChange={e => setForm(f => ({ ...f, closeTime: e.target.value }))} className={inputClass} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">
                      Venue sports <span className="font-normal text-muted-foreground/70">(or use courts below)</span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {SPORTS.map(s => (
                        <button
                          key={s} type="button"
                          onClick={() => setForm(f => ({ ...f, sports: toggleArrayItem(f.sports, s.toLowerCase()) }))}
                          className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${form.sports.includes(s.toLowerCase()) ? "bg-primary text-white" : "bg-background border border-border text-muted-foreground hover:border-primary/50"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border border-border rounded-2xl p-5 space-y-4 bg-background/40">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          <Layers className="w-4 h-4 text-primary" />
                          Courts / areas
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Different spaces (e.g. cricket cage, padel, badminton) with optional PKR/hr override
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            courts: [...f.courts, { name: "", sports: [], pricePerHour: null }],
                          }))
                        }
                      >
                        <Plus className="w-4 h-4 mr-1" /> Add court
                      </Button>
                    </div>
                    {form.courts.length === 0 ? (
                      <p className="text-xs text-muted-foreground">Optional — add rows for multi-sport venues.</p>
                    ) : (
                      <div className="space-y-4">
                        {form.courts.map((court, idx) => (
                          <div key={idx} className="rounded-xl border border-border p-4 space-y-3">
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder="Court or area name (e.g. Padel Court 1)"
                                value={court.name}
                                onChange={(e) =>
                                  setForm((f) => {
                                    const courts = f.courts.map((c, i) =>
                                      i === idx ? { ...c, name: e.target.value } : c,
                                    );
                                    return { ...f, courts };
                                  })
                                }
                                className={inputClass}
                              />
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                className="shrink-0"
                                onClick={() =>
                                  setForm((f) => ({
                                    ...f,
                                    courts: f.courts.filter((_, i) => i !== idx),
                                  }))
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                            <div>
                              <span className="text-xs font-bold text-muted-foreground">Sports on this court</span>
                              <div className="flex flex-wrap gap-2 mt-2">
                                {SPORTS.map((s) => {
                                  const key = s.toLowerCase();
                                  const on = court.sports.includes(key);
                                  return (
                                    <button
                                      key={`${idx}-${s}`}
                                      type="button"
                                      onClick={() =>
                                        setForm((f) => {
                                          const courts = f.courts.map((c, i) =>
                                            i === idx
                                              ? { ...c, sports: toggleArrayItem(c.sports, key) }
                                              : c,
                                          );
                                          return { ...f, courts };
                                        })
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                        on
                                          ? "bg-primary text-white"
                                          : "bg-card border border-border text-muted-foreground hover:border-primary/50"
                                      }`}
                                    >
                                      {s}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                            <div>
                              <label className="text-xs font-bold text-muted-foreground">Price / hr (PKR), optional</label>
                              <input
                                type="number"
                                min={0}
                                placeholder="Uses venue default if empty"
                                value={court.pricePerHour === null ? "" : court.pricePerHour}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setForm((f) => {
                                    const courts = f.courts.map((c, i) =>
                                      i === idx
                                        ? {
                                            ...c,
                                            pricePerHour:
                                              v === "" ? null : Math.max(0, parseInt(v, 10) || 0),
                                          }
                                        : c,
                                    );
                                    return { ...f, courts };
                                  });
                                }}
                                className={`${inputClass} mt-1`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Amenities</label>
                    <div className="flex flex-wrap gap-2">
                      {AMENITIES.map(a => (
                        <button
                          key={a} type="button"
                          onClick={() => setForm(f => ({ ...f, amenities: toggleArrayItem(f.amenities, a) }))}
                          className={`px-3 py-1.5 rounded-xl text-sm font-bold transition-colors ${form.amenities.includes(a) ? "bg-primary/20 text-primary border border-primary/40" : "bg-background border border-border text-muted-foreground hover:border-primary/50"}`}
                        >
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Image URL</label>
                    <input type="url" placeholder="https://..." value={form.imageUrl}
                      onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))} className={inputClass} />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-muted-foreground mb-2">Description</label>
                    <textarea placeholder="Describe your venue..." value={form.description}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      rows={3} className={inputClass + " resize-none"} />
                  </div>

                  <div className="flex items-center justify-between bg-background rounded-xl px-4 py-3">
                    <div>
                      <div className="font-bold text-white text-sm">Active</div>
                      <div className="text-xs text-muted-foreground">Accept bookings</div>
                    </div>
                    <button type="button"
                      onClick={() => setForm(f => ({ ...f, isActive: !f.isActive }))}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${form.isActive ? "bg-primary" : "bg-border"}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${form.isActive ? "translate-x-6" : "translate-x-1"}`} />
                    </button>
                  </div>

                  {error && <p className="text-destructive text-sm font-bold bg-destructive/10 rounded-xl px-4 py-3">{error}</p>}

                  <div className="flex gap-3 pt-2">
                    <Button type="submit" className="flex-1" disabled={createMutation.isPending || updateMutation.isPending}>
                      {createMutation.isPending || updateMutation.isPending ? "Saving..." : editingVenue ? "Update Venue" : "Add Venue"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                  </div>
                </form>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
