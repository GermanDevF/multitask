"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Money } from "@/components/gadgets/money";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";

import type { CardWithMovements } from "../../../../convex/cards";
import type { Id } from "../../../../convex/_generated/dataModel";
import { useApplyStatement } from "../api/mutations";
import { useGetCardsWithMovements } from "../api/use-get-cards-with-movements";
import { useImportStatement } from "../hooks/use-import-statement";
import { useNewCard } from "../hooks/use-new-card";
import { formatFullDay } from "../lib/format";
import { SUPPORTED_BANKS, parseStatement } from "../statements/detect";
import { pdfToText } from "../statements/extract";
import {
  type Suggestion,
  type SuggestionType,
  projectBalance,
  reconcileStatement,
  statementBlocker,
} from "../statements/reconcile";
import { statementSummary, statementToCardForm } from "../statements/statement-to-card";
import { type ParsedStatement, StatementError } from "../statements/types";

const ISSUER_NAMES = { NU: "Nu", RAPPI: "RappiCard" } as const;

const GROUPS: { type: SuggestionType; title: string }[] = [
  { type: "PAYMENT", title: "Pagos y abonos" },
  { type: "PURCHASE", title: "Compras" },
  { type: "INTEREST", title: "Intereses" },
  { type: "FEE", title: "Comisiones" },
];

function SuggestionRow({
  suggestion,
  checked,
  onToggle,
}: {
  suggestion: Suggestion;
  checked: boolean;
  onToggle: () => void;
}) {
  const id = `suggestion-${suggestion.id}`;
  return (
    <li className="flex items-start gap-3 py-2">
      <Checkbox id={id} checked={checked} onCheckedChange={onToggle} className="mt-1" />
      <label htmlFor={id} className="flex flex-1 flex-wrap items-baseline justify-between gap-2">
        <span className="flex flex-col">
          <span className="text-sm font-medium">{suggestion.description}</span>
          <span className="text-xs text-muted-foreground">
            {formatFullDay(suggestion.date)} · {suggestion.reason}
          </span>
        </span>
        <span className={cn(suggestion.type === "PAYMENT" && "text-success")}>
          {suggestion.type === "PAYMENT" && "−"}
          <Money cents={suggestion.amountCents} size="sm" />
        </span>
      </label>
    </li>
  );
}

function Review({
  statement,
  data,
  onDone,
}: {
  statement: ParsedStatement;
  data: CardWithMovements;
  onDone: () => void;
}) {
  const apply = useApplyStatement();
  const rec = useMemo(
    () =>
      reconcileStatement({
        statement,
        charges: data.charges,
        installments: data.installments,
        payments: data.payments,
      }),
    [statement, data],
  );
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(rec.suggestions.map((s) => s.id)),
  );
  const [withAdjustment, setWithAdjustment] = useState(true);
  const { resultingCents, adjustmentCents } = projectBalance(rec, selected);
  const finalCents = resultingCents + (withAdjustment ? adjustmentCents : 0);
  const closingDay = new Date(statement.closingDate).getDate();

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleApply = () => {
    const items: {
      type: SuggestionType | "ADJUSTMENT" | "CREDIT_ADJUSTMENT";
      description: string;
      amountCents: number;
      date: number;
    }[] = rec.suggestions
      .filter((s) => selected.has(s.id))
      .map((s) => ({
        type: s.type,
        description: s.description,
        amountCents: s.amountCents,
        date: s.date,
      }));
    if (withAdjustment && adjustmentCents !== 0) {
      items.push({
        type: adjustmentCents > 0 ? "ADJUSTMENT" : "CREDIT_ADJUSTMENT",
        description: "Ajuste por estado de cuenta",
        amountCents: Math.abs(adjustmentCents),
        date: statement.closingDate,
      });
    }
    apply.mutate(
      { cardId: data.card._id, statement: statementSummary(statement), items },
      {
        onSuccess: () => {
          toast.success(`${data.card.name} quedó cuadrada con su estado de cuenta`);
          onDone();
        },
        onError: (error) =>
          toast.error(errorMessage(error, "No se pudo aplicar el estado de cuenta.")),
      },
    );
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {data.card.name} · corte del {formatFullDay(statement.closingDate)}
        {rec.matchedCount > 0 &&
          ` · ${rec.matchedCount} movimiento${rec.matchedCount === 1 ? "" : "s"} ya registrado${rec.matchedCount === 1 ? "" : "s"}`}
      </p>

      <dl className="grid grid-cols-3 gap-3 rounded-xl border bg-card p-4">
        <div>
          <dt className="text-xs text-muted-foreground">Banco dice</dt>
          <dd><Money cents={rec.bankCents} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">App dice</dt>
          <dd><Money cents={rec.appCents} /></dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Diferencia</dt>
          <dd><Money cents={rec.bankCents - rec.appCents} /></dd>
        </div>
      </dl>

      {statement.warnings.map((w) => (
        <p key={w} role="alert" className="text-sm text-warning">{w}</p>
      ))}
      {closingDay !== data.card.closingDay && (
        <p className="text-sm text-warning">
          Tu tarjeta corta el día {data.card.closingDay} y el estado de cuenta dice el día{" "}
          {closingDay}. Puedes corregirlo en Editar.
        </p>
      )}

      {rec.suggestions.length === 0 ? (
        <p className="text-sm">Todos los movimientos del estado ya están registrados.</p>
      ) : (
        <div className="max-h-[40vh] space-y-4 overflow-y-auto pr-1">
          {GROUPS.map(({ type, title }) => {
            const items = rec.suggestions.filter((s) => s.type === type);
            if (items.length === 0) return null;
            return (
              <section key={type} aria-label={title}>
                <h3 className="text-sm font-semibold">{title}</h3>
                <ul className="divide-y">
                  {items.map((s) => (
                    <SuggestionRow
                      key={s.id}
                      suggestion={s}
                      checked={selected.has(s.id)}
                      onToggle={() => toggle(s.id)}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      <div className="space-y-3 rounded-xl border bg-muted/40 p-4">
        {adjustmentCents !== 0 && (
          <div className="flex items-start gap-3">
            <Checkbox
              id="statement-adjustment"
              checked={withAdjustment}
              onCheckedChange={(v) => setWithAdjustment(v === true)}
              className="mt-1"
            />
            <label htmlFor="statement-adjustment" className="flex flex-1 justify-between gap-2 text-sm">
              <span>
                {adjustmentCents > 0 ? "Ajuste a cargo" : "Ajuste a tu favor"} para igualar al banco
                <span className="block text-xs text-muted-foreground">
                  Lo que los movimientos no explican, p. ej. diferencias de cortes anteriores
                </span>
              </span>
              <Money cents={Math.abs(adjustmentCents)} size="sm" />
            </label>
          </div>
        )}
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">Así quedaría tu saldo al corte</span>
          <Money cents={finalCents} size="lg" />
        </div>
        {finalCents === rec.bankCents ? (
          <p className="text-xs text-success">Igual al banco.</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Faltarían <Money cents={Math.abs(rec.bankCents - finalCents)} size="sm" /> para igualar al banco.
          </p>
        )}
      </div>

      <Button className="w-full" onClick={handleApply} disabled={apply.isPending}>
        {apply.isPending && <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
        Cuadrar tarjeta
      </Button>
    </div>
  );
}

function CardNotFound({
  statement,
  candidates,
  onPick,
  onCreate,
}: {
  statement: ParsedStatement;
  candidates: CardWithMovements[];
  onPick: (cardId: Id<"cards">) => void;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-4">
      <p className="text-sm">
        No tienes registrada la tarjeta {ISSUER_NAMES[statement.issuer]} terminación{" "}
        {statement.last4}.
      </p>
      <Button className="w-full" onClick={onCreate}>
        Agregarla con los datos del estado de cuenta
      </Button>
      {candidates.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">O cuadra una tarjeta que ya tienes:</p>
          <Select onValueChange={(v) => onPick(v as Id<"cards">)}>
            <SelectTrigger className="h-11 w-full" aria-label="Tarjeta existente">
              <SelectValue placeholder="Elige la tarjeta" />
            </SelectTrigger>
            <SelectContent>
              {candidates.map((c) => (
                <SelectItem key={c.card._id} value={c.card._id}>
                  {c.card.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

export function ImportStatementDialog() {
  const { isOpen, cardId, onClose } = useImportStatement();
  const onNewCard = useNewCard((s) => s.onOpen);
  const { cards } = useGetCardsWithMovements();
  const inputRef = useRef<HTMLInputElement>(null);
  const [statement, setStatement] = useState<ParsedStatement | null>(null);
  const [pickedCardId, setPickedCardId] = useState<Id<"cards"> | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);

  const reset = () => {
    setStatement(null);
    setPickedCardId(undefined);
    setError(null);
    setReading(false);
  };
  const close = () => {
    reset();
    onClose();
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    reset();
    setReading(true);
    try {
      setStatement(parseStatement(await pdfToText(file)));
    } catch (e) {
      setError(
        e instanceof StatementError ? e.message : "No pudimos leer el estado de cuenta.",
      );
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const target = useMemo(() => {
    if (!statement) return undefined;
    const id = pickedCardId ?? cardId;
    if (id) return cards.find((c) => c.card._id === id);
    return cards.find(
      (c) => c.card.issuer === statement.issuer && c.card.last4 === statement.last4,
    );
  }, [statement, pickedCardId, cardId, cards]);

  const blocker =
    statement && target
      ? statementBlocker(
          statement.closingDate,
          target.statements.map((s) => s.closingDate),
        )
      : null;

  const handleCreate = () => {
    if (!statement) return;
    onNewCard({ ...statementToCardForm(statement), statement });
    close();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Adjuntar estado de cuenta</DialogTitle>
          <DialogDescription>
            Cuadra el saldo de tu tarjeta con el de tu banco. El PDF se lee en tu navegador y no se
            sube a ningún lado. Por ahora se aceptan {SUPPORTED_BANKS}.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          aria-label="Archivo PDF del estado de cuenta"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />

        {!statement && (
          <div className="space-y-3">
            <Button
              variant="outline"
              className="h-24 w-full flex-col gap-2 border-dashed"
              disabled={reading}
              onClick={() => inputRef.current?.click()}>
              {reading ? (
                <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <FileUp className="size-5" aria-hidden="true" />
              )}
              {reading ? "Leyendo el PDF…" : "Elegir PDF"}
            </Button>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        )}

        {statement && target && blocker && (
          <div className="space-y-3">
            <p role="alert" className="text-sm">
              {target.card.name}: {blocker}
            </p>
            <Button variant="outline" className="w-full" onClick={() => inputRef.current?.click()}>
              Elegir otro PDF
            </Button>
          </div>
        )}
        {statement && target && !blocker && (
          <Review key={target.card._id} statement={statement} data={target} onDone={close} />
        )}
        {statement && !target && (
          <CardNotFound
            statement={statement}
            candidates={cards.filter((c) => !c.card.last4)}
            onPick={setPickedCardId}
            onCreate={handleCreate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
