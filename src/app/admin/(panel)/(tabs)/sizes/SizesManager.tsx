"use client";

import { useState } from "react";
import {
  deleteSizeGroup,
  deleteSizeOption,
  reorder,
  saveSizeGroup,
  saveSizeOption,
} from "@/app/admin/catalogue-actions";
import { Field } from "@/components/admin/Field";
import {
  Button,
  ErrorNote,
  IconButton,
  MoveButtons,
  NETWORK_ERROR,
  PencilIcon,
  PlusIcon,
  Sheet,
  moved,
} from "@/components/admin/ui";
import { useListOrder } from "@/components/admin/useListOrder";
import { useSafeAction } from "@/lib/use-safe-action";

type Option = {
  id: string;
  label_fr: string | null;
  label_en: string | null;
  position: number;
  height_min_cm: number | null;
  height_max_cm: number | null;
  chest_cm: number | null;
  waist_cm: number | null;
};
type Group = {
  id: string;
  name_fr: string | null;
  name_en: string | null;
  size_options: Option[];
};

type Editing =
  | { kind: "group"; group?: Group }
  | { kind: "option"; groupId: string; option?: Option }
  | null;

export function SizesManager({ groups }: { groups: Group[] }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [error, setError] = useState<string | null>(null);
  const order = useListOrder(groups);
  const move = useSafeAction(reorder);

  async function moveGroup(index: number, dir: -1 | 1) {
    const next = moved(order.ids, index, dir);
    order.setIds(next);
    const result = await move.run("size_groups", next);
    if (!result || !result.ok) {
      order.reset();
      setError(result ? result.error : NETWORK_ERROR);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ErrorNote>{error}</ErrorNote>

      {groups.length === 0 ? (
        <div className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <p className="font-extrabold">No sizes yet</p>
          <p className="mt-1 text-[15px] text-ink-muted">
            Sizes are kept in groups. For example, a group called “Kids” with 3-4 ans, 5-6 ans,
            7-8 ans… Each product uses one group.
          </p>
        </div>
      ) : null}

      {order.ordered.map((group, index) => (
        <GroupCard
          key={group.id}
          group={group}
          first={index === 0}
          last={index === order.ordered.length - 1}
          moving={move.pending}
          onMove={(dir) => moveGroup(index, dir)}
          onEditGroup={() => setEditing({ kind: "group", group })}
          onAddOption={() => setEditing({ kind: "option", groupId: group.id })}
          onEditOption={(option) => setEditing({ kind: "option", groupId: group.id, option })}
          onError={setError}
        />
      ))}

      <Button variant={groups.length ? "secondary" : "primary"} onClick={() => setEditing({ kind: "group" })}>
        <PlusIcon /> New size group
      </Button>

      <Sheet
        open={editing?.kind === "group"}
        onClose={() => setEditing(null)}
        title={editing?.kind === "group" && editing.group ? "Edit size group" : "New size group"}
      >
        {editing?.kind === "group" ? (
          <GroupForm group={editing.group} onDone={() => setEditing(null)} />
        ) : null}
      </Sheet>

      <Sheet
        open={editing?.kind === "option"}
        onClose={() => setEditing(null)}
        title={editing?.kind === "option" && editing.option ? "Edit size" : "Add a size"}
      >
        {editing?.kind === "option" ? (
          <OptionForm groupId={editing.groupId} option={editing.option} onDone={() => setEditing(null)} />
        ) : null}
      </Sheet>
    </div>
  );
}

function GroupCard({
  group,
  first,
  last,
  moving,
  onMove,
  onEditGroup,
  onAddOption,
  onEditOption,
  onError,
}: {
  group: Group;
  first: boolean;
  last: boolean;
  moving: boolean;
  onMove: (dir: -1 | 1) => void;
  onEditGroup: () => void;
  onAddOption: () => void;
  onEditOption: (option: Option) => void;
  onError: (message: string | null) => void;
}) {
  const order = useListOrder(group.size_options);
  const move = useSafeAction(reorder);
  const title = group.name_en || group.name_fr || "";

  async function moveOption(index: number, dir: -1 | 1) {
    const next = moved(order.ids, index, dir);
    order.setIds(next);
    const result = await move.run("size_options", next);
    if (!result || !result.ok) {
      order.reset();
      onError(result ? result.error : NETWORK_ERROR);
    }
  }

  return (
    <section className="rounded-[24px] bg-white p-4 shadow-soft ring-1 ring-line">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold">{title}</h2>
          {group.name_fr && group.name_en && group.name_fr !== group.name_en ? (
            <p className="text-sm text-ink-muted">{group.name_fr}</p>
          ) : null}
        </div>
        {!(first && last) ? (
          <MoveButtons name={title} isFirst={first} isLast={last} disabled={moving} onUp={() => onMove(-1)} onDown={() => onMove(1)} />
        ) : null}
        <IconButton label={`Edit ${title}`} onClick={onEditGroup}>
          <PencilIcon />
        </IconButton>
      </div>

      <ul className="mt-3 flex flex-col divide-y divide-line border-t border-line">
        {order.ordered.map((option, index) => (
          <li key={option.id} className="flex items-center gap-2 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="font-extrabold">{option.label_fr || option.label_en}</p>
              <p className="text-sm text-ink-muted">{describe(option)}</p>
            </div>
            <MoveButtons
              name={option.label_fr || option.label_en || "size"}
              isFirst={index === 0}
              isLast={index === order.ordered.length - 1}
              disabled={move.pending}
              onUp={() => moveOption(index, -1)}
              onDown={() => moveOption(index, 1)}
            />
            <IconButton label={`Edit ${option.label_fr || option.label_en}`} onClick={() => onEditOption(option)}>
              <PencilIcon />
            </IconButton>
          </li>
        ))}
      </ul>

      <Button variant="ghost" className="mt-1 w-full" onClick={onAddOption}>
        <PlusIcon /> Add a size
      </Button>
    </section>
  );
}

function describe(o: Option): string {
  const parts: string[] = [];
  if (o.label_en && o.label_en !== o.label_fr) parts.push(o.label_en);
  if (o.height_min_cm || o.height_max_cm) {
    parts.push(
      o.height_min_cm && o.height_max_cm
        ? `${o.height_min_cm}–${o.height_max_cm} cm`
        : `${o.height_min_cm ?? o.height_max_cm} cm`,
    );
  }
  if (o.chest_cm) parts.push(`chest ${o.chest_cm}`);
  if (o.waist_cm) parts.push(`waist ${o.waist_cm}`);
  if (!o.height_min_cm && !o.height_max_cm && !o.chest_cm && !o.waist_cm) parts.push("No measurements yet");
  return parts.join(" · ");
}

// ------------------------------------------------------------------ forms

function GroupForm({ group, onDone }: { group?: Group; onDone: () => void }) {
  const [nameFr, setNameFr] = useState(group?.name_fr ?? "");
  const [nameEn, setNameEn] = useState(group?.name_en ?? "");
  const [error, setError] = useState<string | null>(null);
  const save = useSafeAction(saveSizeGroup);
  const remove = useSafeAction(deleteSizeGroup);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await save.run({ id: group?.id, name_fr: nameFr, name_en: nameEn });
        if (result?.ok) onDone();
        else setError(result ? result.error : NETWORK_ERROR);
      }}
    >
      <Field id="group-fr" label="Name in French" placeholder="Enfants" value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
      <Field id="group-en" label="Name in English" placeholder="Kids" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" disabled={save.pending}>
        {save.pending ? "Saving…" : "Save"}
      </Button>
      {group ? (
        <Button
          variant="danger"
          disabled={remove.pending}
          onClick={async () => {
            if (!confirm(`Delete the size group “${group.name_en || group.name_fr}” and all its sizes?`)) return;
            setError(null);
            const result = await remove.run(group.id);
            if (result?.ok) onDone();
            else setError(result ? result.error : NETWORK_ERROR);
          }}
        >
          Delete group
        </Button>
      ) : null}
    </form>
  );
}

function OptionForm({ groupId, option, onDone }: { groupId: string; option?: Option; onDone: () => void }) {
  const str = (n: number | null | undefined) => (n == null ? "" : String(n));
  const [v, setV] = useState({
    label_fr: option?.label_fr ?? "",
    label_en: option?.label_en ?? "",
    height_min_cm: str(option?.height_min_cm),
    height_max_cm: str(option?.height_max_cm),
    chest_cm: str(option?.chest_cm),
    waist_cm: str(option?.waist_cm),
  });
  const [error, setError] = useState<string | null>(null);
  const save = useSafeAction(saveSizeOption);
  const remove = useSafeAction(deleteSizeOption);
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setV((old) => ({ ...old, [key]: e.target.value }));
  const cm = { inputMode: "numeric" as const, placeholder: "cm" };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await save.run({ id: option?.id, size_group_id: groupId, ...v });
        if (result?.ok) onDone();
        else setError(result ? result.error : NETWORK_ERROR);
      }}
    >
      <Field id="opt-fr" label="Size in French" placeholder="3-4 ans" value={v.label_fr} onChange={set("label_fr")} />
      <Field id="opt-en" label="Size in English" placeholder="3-4 yrs" hint="Leave empty to use the French one." value={v.label_en} onChange={set("label_en")} />

      <fieldset className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
        <legend className="sr-only">Measurements</legend>
        <p className="text-sm font-bold">Measurements (cm)</p>
        <p className="-mt-2 text-sm text-ink-muted">
          Shown in the size guide. Customers can&rsquo;t return items, so these help them choose right.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field id="opt-hmin" label="Height from" {...cm} value={v.height_min_cm} onChange={set("height_min_cm")} />
          <Field id="opt-hmax" label="Height to" {...cm} value={v.height_max_cm} onChange={set("height_max_cm")} />
          <Field id="opt-chest" label="Chest" {...cm} value={v.chest_cm} onChange={set("chest_cm")} />
          <Field id="opt-waist" label="Waist" {...cm} value={v.waist_cm} onChange={set("waist_cm")} />
        </div>
      </fieldset>

      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" disabled={save.pending}>
        {save.pending ? "Saving…" : "Save size"}
      </Button>
      {option ? (
        <Button
          variant="danger"
          disabled={remove.pending}
          onClick={async () => {
            if (!confirm(`Delete the size “${option.label_fr || option.label_en}”?`)) return;
            setError(null);
            const result = await remove.run(option.id);
            if (result?.ok) onDone();
            else setError(result ? result.error : NETWORK_ERROR);
          }}
        >
          Delete size
        </Button>
      ) : null}
    </form>
  );
}
