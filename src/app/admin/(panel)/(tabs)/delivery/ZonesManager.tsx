"use client";

import { useState } from "react";
import { deleteZone, reorder, saveZone, setZoneActive } from "@/app/admin/catalogue-actions";
import { Field } from "@/components/admin/Field";
import { MoneyField } from "@/components/admin/MoneyField";
import {
  Button,
  ErrorNote,
  IconButton,
  MoveButtons,
  NETWORK_ERROR,
  PencilIcon,
  PlusIcon,
  Sheet,
  Toggle,
  moved,
} from "@/components/admin/ui";
import { useListOrder } from "@/components/admin/useListOrder";
import { formatFCFA } from "@/lib/money";
import { useSafeAction } from "@/lib/use-safe-action";

type Zone = {
  id: string;
  name_fr: string | null;
  name_en: string | null;
  fee: number;
  eta_fr: string | null;
  eta_en: string | null;
  is_active: boolean;
};

export function ZonesManager({ zones }: { zones: Zone[] }) {
  const [editing, setEditing] = useState<{ zone?: Zone } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const order = useListOrder(zones);
  const move = useSafeAction(reorder);
  const toggle = useSafeAction(setZoneActive);

  async function moveItem(index: number, dir: -1 | 1) {
    const next = moved(order.ids, index, dir);
    order.setIds(next);
    const result = await move.run("delivery_zones", next);
    if (!result || !result.ok) {
      order.reset();
      setError(result ? result.error : NETWORK_ERROR);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ErrorNote>{error}</ErrorNote>
      {zones.length ? (
        <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-white px-4 shadow-soft ring-1 ring-line">
          {order.ordered.map((z, index) => {
            const name = z.name_fr || z.name_en || "";
            return (
              <li key={z.id} className="flex flex-col gap-1 py-3">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">{name}</p>
                    <p className="text-sm text-ink-muted">
                      <span className="font-bold text-ink">{z.fee === 0 ? "Free" : formatFCFA(z.fee)}</span>
                      {z.eta_fr || z.eta_en ? ` · ${z.eta_fr || z.eta_en}` : ""}
                    </p>
                  </div>
                  <MoveButtons
                    name={name}
                    isFirst={index === 0}
                    isLast={index === order.ordered.length - 1}
                    disabled={move.pending}
                    onUp={() => moveItem(index, -1)}
                    onDown={() => moveItem(index, 1)}
                  />
                  <IconButton label={`Edit ${name}`} onClick={() => setEditing({ zone: z })}>
                    <PencilIcon />
                  </IconButton>
                </div>
                <Toggle
                  label={z.is_active ? "Offered at checkout" : "Not offered"}
                  checked={z.is_active}
                  disabled={toggle.pending}
                  onChange={async (next) => {
                    setError(null);
                    const result = await toggle.run(z.id, next);
                    if (!result || !result.ok) setError(result ? result.error : NETWORK_ERROR);
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <p className="font-extrabold">No delivery zones yet</p>
          <p className="mt-1 text-[15px] text-ink-muted">
            Checkout needs at least one. For example a zone for central Yaoundé with its fee and
            how long delivery takes.
          </p>
        </div>
      )}

      <Button variant={zones.length ? "secondary" : "primary"} onClick={() => setEditing({})}>
        <PlusIcon /> New delivery zone
      </Button>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.zone ? "Edit delivery zone" : "New delivery zone"}>
        {editing ? <ZoneForm zone={editing.zone} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </div>
  );
}

function ZoneForm({ zone, onDone }: { zone?: Zone; onDone: () => void }) {
  const [v, setV] = useState({
    name_fr: zone?.name_fr ?? "",
    name_en: zone?.name_en ?? "",
    fee: zone ? String(zone.fee) : "",
    eta_fr: zone?.eta_fr ?? "",
    eta_en: zone?.eta_en ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const save = useSafeAction(saveZone);
  const remove = useSafeAction(deleteZone);
  const set = (key: keyof typeof v) => (value: string) => setV((old) => ({ ...old, [key]: value }));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await save.run({ id: zone?.id, ...v });
        if (result?.ok) onDone();
        else setError(result ? result.error : NETWORK_ERROR);
      }}
    >
      <Field id="zone-fr" label="Name in French" placeholder="Yaoundé centre" value={v.name_fr} onChange={(e) => set("name_fr")(e.target.value)} />
      <Field id="zone-en" label="Name in English" hint="Leave empty to use the French one." value={v.name_en} onChange={(e) => set("name_en")(e.target.value)} />
      <MoneyField id="zone-fee" label="Delivery fee" hint="0 for free delivery." value={v.fee} onChange={set("fee")} />
      <Field id="zone-eta-fr" label="Delivery time in French" placeholder="24 à 48 heures" value={v.eta_fr} onChange={(e) => set("eta_fr")(e.target.value)} />
      <Field id="zone-eta-en" label="Delivery time in English" placeholder="24 to 48 hours" value={v.eta_en} onChange={(e) => set("eta_en")(e.target.value)} />
      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" disabled={save.pending}>
        {save.pending ? "Saving…" : "Save"}
      </Button>
      {zone ? (
        <Button
          variant="danger"
          disabled={remove.pending}
          onClick={async () => {
            if (!confirm(`Delete “${zone.name_fr || zone.name_en}”? Past orders keep their delivery details.`)) return;
            setError(null);
            const result = await remove.run(zone.id);
            if (result?.ok) onDone();
            else setError(result ? result.error : NETWORK_ERROR);
          }}
        >
          Delete zone
        </Button>
      ) : null}
    </form>
  );
}
