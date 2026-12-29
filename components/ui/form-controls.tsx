"use client";

import type { ComponentProps } from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const controlClass = "w-full appearance-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 text-base text-slate-950 outline-none transition-colors placeholder:text-slate-500 hover:border-purple-400 focus:border-purple-600 focus:bg-white focus:ring-2 focus:ring-purple-500/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-600 aria-invalid:focus:ring-red-500/30";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input data-slot="input" className={cn(controlClass, className)} {...props} />
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlClass, "block min-h-32 resize-y", className)}
      {...props}
    />
  );
}

type SelectOption = { value: string; label: string };

type SelectProps = {
  id: string;
  label: string;
  labelClassName?: string;
  options: SelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  disabled?: boolean;
};

export function Select({
  id,
  label,
  labelClassName,
  options,
  value,
  onValueChange,
  disabled,
}: SelectProps) {
  return (
    <SelectPrimitive.Root<string>
      id={id}
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onValueChange(next);
      }}
    >
      <SelectPrimitive.Label className={cn("mb-2 block text-sm font-semibold", labelClassName)}>
        {label}
      </SelectPrimitive.Label>
      <SelectPrimitive.Trigger
        data-slot="select-trigger"
        className={cn(controlClass, "flex min-h-12 cursor-pointer items-center justify-between gap-2 text-left text-sm data-popup-open:border-purple-600 data-popup-open:bg-white data-popup-open:ring-2 data-popup-open:ring-purple-500/30")}
      >
        <SelectPrimitive.Value className="min-w-0 flex-1 truncate" />
        <SelectPrimitive.Icon className="shrink-0 text-purple-700 transition-transform data-popup-open:rotate-180">
          <ChevronDownIcon className="size-4" aria-hidden="true" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          align="start"
          sideOffset={6}
          alignItemWithTrigger={false}
          className="z-50 w-(--anchor-width)"
        >
          <SelectPrimitive.Popup className="max-h-(--available-height) overflow-y-auto rounded-xl border border-purple-100 bg-white p-1.5 text-sm text-slate-950 shadow-xl outline-none">
            <SelectPrimitive.List>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 outline-none select-none data-selected:font-semibold data-selected:text-purple-800 data-highlighted:bg-purple-100 data-highlighted:text-purple-900"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="shrink-0 text-purple-700">
                    <CheckIcon className="size-4" aria-hidden="true" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
