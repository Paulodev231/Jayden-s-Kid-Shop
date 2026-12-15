"use client";

import { useState } from "react";
import { deleteCategory, reorder, saveCategory, setCategoryActive } from "@/app/admin/catalogue-actions";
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
  Toggle,
  moved,
} from "@/components/admin/ui";
import { useListOrder } from "@/components/admin/useListOrder";
import { useSafeAction } from "@/lib/use-safe-action";

type Category = {
  id: string;
  slug: string;
  name_fr: string | null;
  name_en: string | null;
  is_active: boolean;
  products: number;
};

export function CategoriesManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<{ category?: Category } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const order = useListOrder(categories);
  const move = useSafeAction(reorder);
  const toggle = useSafeAction(setCategoryActive);

  async function moveItem(index: number, dir: -1 | 1) {
    const next = moved(order.ids, index, dir);
    order.setIds(next);
    const result = await move.run("categories", next);
    if (!result || !result.ok) {
      order.reset();
      setError(result ? result.error : NETWORK_ERROR);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ErrorNote>{error}</ErrorNote>
      {categories.length ? (
        <ul className="flex flex-col divide-y divide-line rounded-[24px] bg-white px-4 shadow-soft ring-1 ring-line">
          {order.ordered.map((c, index) => {
            const name = c.name_fr || c.name_en || "";
            return (
              <li key={c.id} className="flex flex-col gap-1 py-3">
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-extrabold">{name}</p>
                    <p className="text-sm text-ink-muted">
                      {[c.name_en && c.name_en !== c.name_fr ? c.name_en : null, `${c.products} ${c.products === 1 ? "product" : "products"}`]
                        .filter(Boolean)
                        .join(" · ")}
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
                  <IconButton label={`Edit ${name}`} onClick={() => setEditing({ category: c })}>
                    <PencilIcon />
                  </IconButton>
                </div>
                <Toggle
                  label={c.is_active ? "Shown in the shop" : "Hidden from the shop"}
                  checked={c.is_active}
                  disabled={toggle.pending}
                  onChange={async (next) => {
                    setError(null);
                    const result = await toggle.run(c.id, next);
                    if (!result || !result.ok) setError(result ? result.error : NETWORK_ERROR);
                  }}
                />
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-[24px] bg-white p-5 ring-1 ring-line">
          <p className="font-extrabold">No categories yet</p>
          <p className="mt-1 text-[15px] text-ink-muted">For example: Robes, Ensembles, T-shirts, Pantalons.</p>
        </div>
      )}

      <Button variant={categories.length ? "secondary" : "primary"} onClick={() => setEditing({})}>
        <PlusIcon /> New category
      </Button>

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title={editing?.category ? "Edit category" : "New category"}>
        {editing ? <CategoryForm category={editing.category} onDone={() => setEditing(null)} /> : null}
      </Sheet>
    </div>
  );
}

function CategoryForm({ category, onDone }: { category?: Category; onDone: () => void }) {
  const [nameFr, setNameFr] = useState(category?.name_fr ?? "");
  const [nameEn, setNameEn] = useState(category?.name_en ?? "");
  const [error, setError] = useState<string | null>(null);
  const save = useSafeAction(saveCategory);
  const remove = useSafeAction(deleteCategory);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(null);
        const result = await save.run({ id: category?.id, name_fr: nameFr, name_en: nameEn });
        if (result?.ok) onDone();
        else setError(result ? result.error : NETWORK_ERROR);
      }}
    >
      <Field id="cat-fr" label="Name in French" placeholder="Robes" value={nameFr} onChange={(e) => setNameFr(e.target.value)} />
      <Field id="cat-en" label="Name in English" placeholder="Dresses" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
      <ErrorNote>{error}</ErrorNote>
      <Button type="submit" disabled={save.pending}>
        {save.pending ? "Saving…" : "Save"}
      </Button>
      {category ? (
        <Button
          variant="danger"
          disabled={remove.pending}
          onClick={async () => {
            const note = category.products
              ? ` Its ${category.products} ${category.products === 1 ? "product stays" : "products stay"} in the shop, with no category.`
              : "";
            if (!confirm(`Delete “${category.name_fr || category.name_en}”?${note}`)) return;
            setError(null);
            const result = await remove.run(category.id);
            if (result?.ok) onDone();
            else setError(result ? result.error : NETWORK_ERROR);
          }}
        >
          Delete category
        </Button>
      ) : null}
    </form>
  );
}
