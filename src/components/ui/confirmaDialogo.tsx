"use client";

import { ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

type DialogSize = "sm" | "md" | "lg" | "xl";

type ConfirmDialogProps = {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;

  confirmLabel: string;
  cancelLabel?: string;

  size?: DialogSize;
  loading?: boolean;
  loadingLabel?: string;
  confirmDisabled?: boolean;
  confirmClassName?: string;
  cancelClassName?: string;
  contentClassName?: string;
  descriptionClassName?: string;
  closeOnConfirm?: boolean;

  onOpenChange: (open: boolean) => void;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
};

const dialogSizes: Record<DialogSize, string> = {
  sm: "!max-w-md sm:!max-w-md",
  md: "!max-w-2xl sm:!max-w-2xl",
  lg: "!max-w-4xl sm:!max-w-4xl",
  xl: "!max-w-6xl sm:!max-w-6xl",
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancelar",
  size = "md",
  loading = false,
  loadingLabel = "Excluindo...",
  confirmDisabled = false,
  confirmClassName,
  cancelClassName,
  contentClassName,
  descriptionClassName,
  closeOnConfirm = true,
  onOpenChange,
  onConfirm,
  onCancel,
}: Readonly<ConfirmDialogProps>) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(newOpen) => {
        if (!loading) {
          onOpenChange(newOpen);
        }
      }}
    >
      <AlertDialogContent
        onClick={(event) => event.stopPropagation()}
        className={cn(dialogSizes[size], contentClassName)}
      >
        <AlertDialogCancel asChild>
          <button
            type="button"
            aria-label="Fechar"
            disabled={loading}
            className="absolute right-4 top-4 cursor-pointer bg-transparent p-1"
          >
            <X className="size-6 text-gray" strokeWidth={2} />
          </button>
        </AlertDialogCancel>

        <AlertDialogHeader className="text-left">
          <AlertDialogTitle className="text-xl font-bold text-gray">{title}</AlertDialogTitle>

          {description && (
            <AlertDialogDescription asChild>
              <div className={cn("text-sm text-gray", descriptionClassName)}>{description}</div>
            </AlertDialogDescription>
          )}
        </AlertDialogHeader>

        <AlertDialogFooter className="mt-8">
          <AlertDialogCancel asChild className="cursor-pointer">
            <Button variant="outline" className={cancelClassName} disabled={loading} onClick={onCancel}>
              {cancelLabel}
            </Button>
          </AlertDialogCancel>

          <AlertDialogAction asChild className="cursor-pointer">
            <Button
              variant="default"
              className={confirmClassName}
              onClick={(event) => {
                if (!closeOnConfirm) event.preventDefault();
                void onConfirm();
              }}
              disabled={loading || confirmDisabled}
              aria-busy={loading}
            >
              {loading ? loadingLabel : confirmLabel}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
