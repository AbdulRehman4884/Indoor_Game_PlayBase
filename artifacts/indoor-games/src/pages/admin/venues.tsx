import { useState } from "react";
import { useListVenues, useCreateVenue, useDeleteVenue } from "@workspace/api-client-react";
import { Button, Card, Badge } from "@/components/ui/primitives";
import { Plus, Trash2, Edit } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

export default function AdminVenues() {
  const { data, refetch } = useListVenues({ limit: 50 });
  const deleteMutation = useDeleteVenue();
  // Simplified for completeness: a full admin would have a modal form here.

  const handleDelete = async (id: number) => {
    if(confirm("Delete venue forever?")) {
      await deleteMutation.mutateAsync({ venueId: id });
      refetch();
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black">Manage Venues</h1>
        <Button><Plus className="w-5 h-5 mr-2"/> Add Venue</Button>
      </div>

      <Card className="border-white/5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-white/5 text-muted-foreground uppercase tracking-wider text-xs font-bold">
              <tr>
                <th className="p-4">Venue</th>
                <th className="p-4">City</th>
                <th className="p-4">Price</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {data?.venues.map(v => (
                <tr key={v.id} className="hover:bg-white/5 transition-colors">
                  <td className="p-4 font-bold">{v.name}</td>
                  <td className="p-4">{v.city}</td>
                  <td className="p-4 text-primary font-bold">{formatCurrency(v.pricePerHour)}/hr</td>
                  <td className="p-4"><Badge variant={v.isActive ? 'success' : 'default'}>{v.isActive ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="p-4 text-right space-x-2">
                    <Button variant="ghost" size="sm" className="h-8 px-2"><Edit className="w-4 h-4"/></Button>
                    <Button variant="danger" size="sm" className="h-8 px-2" onClick={() => handleDelete(v.id)}><Trash2 className="w-4 h-4"/></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
