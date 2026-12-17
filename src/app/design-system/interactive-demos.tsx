"use client";

import { Pencil, Settings, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Switch } from "@/components/ui/switch";

export function SwitchDemo() {
  const [checked, setChecked] = useState(true);

  return (
    <div className="space-y-3">
      <Switch
        label="Record verification"
        description="Sample setting, controlled by the page."
        checked={checked}
        onCheckedChange={setChecked}
      />
      <Switch label="Disabled sample" disabled defaultChecked />
      <p aria-live="polite" className="text-xs text-muted">
        Current state: {checked ? "on" : "off"}
      </p>
    </div>
  );
}

export function DialogDemo() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Open sample dialog</Button>
      <Dialog
        open={open}
        onClose={close}
        title="Confirm sample action"
        description="Demonstrates header, body, footer, Escape and backdrop dismissal."
        closeLabel="Close"
        footer={
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={close}>Confirm</Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-muted">
          This dialog is a component preview only. It performs no business action.
        </p>
        <div className="mt-4">
          <FormField
            label="Sample note"
            htmlFor="sample-note"
            hint="Nepali labels can be longer without breaking the layout."
          >
            <Input id="sample-note" placeholder="Type here" />
          </FormField>
        </div>
      </Dialog>
    </>
  );
}

export function DropdownDemo() {
  const [lastAction, setLastAction] = useState("No action selected");

  return (
    <div className="flex flex-wrap items-center gap-3">
      <DropdownMenu
        triggerLabel="Row actions"
        entries={[
          {
            label: "Edit",
            icon: <Pencil aria-hidden="true" />,
            onSelect: () => setLastAction("Edit selected"),
          },
          {
            label: "Settings",
            icon: <Settings aria-hidden="true" />,
            onSelect: () => setLastAction("Settings selected"),
          },
          { separator: true },
          {
            label: "Delete",
            icon: <Trash2 aria-hidden="true" />,
            tone: "danger",
            onSelect: () => setLastAction("Delete selected"),
          },
        ]}
      />
      <p aria-live="polite" className="text-xs text-muted">
        {lastAction}
      </p>
    </div>
  );
}

export function PaginationDemo() {
  const [page, setPage] = useState(2);
  const [perPage, setPerPage] = useState(10);

  return (
    <div className="rounded-lg border border-line">
      <Pagination
        page={page}
        pageCount={12}
        onPageChange={setPage}
        ariaLabel="Showcase pagination"
        previousLabel="Previous page"
        nextLabel="Next page"
        perPage={perPage}
        perPageOptions={[10, 20, 50]}
        onPerPageChange={setPerPage}
        perPageLabel="per page"
      />
    </div>
  );
}
