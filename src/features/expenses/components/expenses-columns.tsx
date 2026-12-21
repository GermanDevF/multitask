"use client";
import { ColumnDef } from "@tanstack/react-table";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { DataTableColumnHeader } from "@/components/data-table-column-header";
import { useConfirm } from "@/hooks/use-confirm";
import { DataTableFeatures } from "@/lib/table-features";

import { Doc } from "../../../../convex/_generated/dataModel";
import { useRemoveExpense } from "../api/use-remove-expense";
import { useEditExpense } from "../hooks/use-edit-expense";
import { CATEGORY_LABELS, ExpenseCategory } from "../schemas/expense";

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DeleteAction({
  id,
  size = "sm",
}: {
  id: Doc<"expenses">["_id"];
  size?: "sm" | "touch";
}) {
  const [ConfirmDialog, confirm] = useConfirm(
    "¿Eliminar este gasto?",
    "Si lo pagaste con tarjeta, también se quita de la tarjeta. Esta acción no se puede deshacer."
  );
  const { mutate, isPending } = useRemoveExpense();

  const handleDelete = async () => {
    const ok = await confirm();
    if (ok) {
      mutate(id, {
        onSuccess: () => toast.success("Gasto eliminado correctamente"),
        onError: () => toast.error("Error al eliminar el gasto"),
      });
    }
  };

  return (
    <>
      <Button
        size={size === "touch" ? "icon" : "icon-sm"}
        variant="ghost"
        className={
          size === "touch"
            ? "size-11 shrink-0 text-destructive hover:text-destructive"
            : "text-destructive hover:text-destructive"
        }
        disabled={isPending}
        onClick={handleDelete}
        aria-label="Eliminar gasto">
        <Trash2 className="size-4" />
      </Button>
      <ConfirmDialog />
    </>
  );
}

function EditAction({ id }: { id: Doc<"expenses">["_id"] }) {
  const { onOpen } = useEditExpense();
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      onClick={() => onOpen(id)}
      aria-label="Editar gasto">
      <Pencil className="size-4" />
    </Button>
  );
}

export const expenseColumns: ColumnDef<DataTableFeatures, Doc<"expenses">>[] = [
  {
    accessorKey: "date",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Fecha" />
    ),
    cell: ({ row }) => (
      <span className="text-sm">{formatDate(row.original.date)}</span>
    ),
  },
  {
    accessorKey: "description",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Descripción" />
    ),
    cell: ({ row }) => (
      <span className="font-medium text-sm max-w-[180px] truncate block" title={row.original.description}>
        {row.original.description}
      </span>
    ),
  },
  {
    accessorKey: "paidByName",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Pagó" />
    ),
    cell: ({ row }) => (
      <span className="text-sm">{row.original.paidByName}</span>
    ),
  },
  {
    accessorKey: "amountCents",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Monto" />
    ),
    cell: ({ row }) => (
      <Money cents={row.original.amountCents} size="sm" />
    ),
  },
  {
    accessorKey: "category",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Categoría" />
    ),
    meta: { className: "hidden md:table-cell" },
    cell: ({ row }) => (
      <Badge variant="secondary">
        {CATEGORY_LABELS[row.original.category as ExpenseCategory] ??
          row.original.category}
      </Badge>
    ),
  },
  {
    id: "actions",
    enableSorting: false,
    enableHiding: false,
    header: () => <span className="sr-only">Acciones</span>,
    cell: ({ row }) => (
      <div className="flex items-center justify-end gap-1">
        <EditAction id={row.original._id} />
        <DeleteAction id={row.original._id} />
      </div>
    ),
  },
];
