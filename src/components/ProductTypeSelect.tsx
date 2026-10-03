"use client";

import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { PRODUCT_TYPES } from "@/lib/product-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

type Props = {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
};

export function ProductTypeSelect({ value, onChange, required }: Props) {
  const [open, setOpen] = useState(false);
  const selected = PRODUCT_TYPES.find((t) => t.value === value);

  const groups = Array.from(new Set(PRODUCT_TYPES.map((t) => t.group)));

  return (
    <div className="space-y-2">
      <Label>Product type</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal"
          >
            {selected ? `${selected.label} · ${selected.group}` : "Search and select…"}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
          <Command>
            <CommandInput placeholder="Search types…" />
            <CommandList>
              <CommandEmpty>No matches</CommandEmpty>
              {groups.map((group) => (
                <CommandGroup key={group} heading={group}>
                  {PRODUCT_TYPES.filter((t) => t.group === group).map((t) => (
                    <CommandItem
                      key={t.value}
                      value={`${t.label} ${t.value} ${t.group}`}
                      onSelect={() => {
                        onChange(t.value);
                        setOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 size-4",
                          t.value === value ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {t.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {required && (
        <input
          tabIndex={-1}
          className="pointer-events-none absolute h-0 w-0 opacity-0"
          value={value}
          onChange={() => undefined}
          required
        />
      )}
    </div>
  );
}
