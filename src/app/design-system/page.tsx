import {
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  LayoutDashboard,
  Milk,
  Package,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sprout,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { Sidebar } from "@/components/layout/sidebar";
import type { SidebarNavSection } from "@/components/layout/sidebar-nav";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumbs } from "@/components/ui/breadcrumbs";
import { Button, buttonStyles } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox, Radio } from "@/components/ui/checkbox";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { DescriptionList } from "@/components/ui/description-list";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { FileUpload } from "@/components/ui/file-upload";
import { FormActions } from "@/components/ui/form-actions";
import { FormField } from "@/components/ui/form-field";
import { FormSection } from "@/components/ui/form-section";
import { IconButton } from "@/components/ui/icon-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { PasswordInput } from "@/components/ui/password-input";
import { Progress } from "@/components/ui/progress";
import { SearchInput } from "@/components/ui/search-input";
import { SectionHeading } from "@/components/ui/section-heading";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StatCard } from "@/components/ui/stat-card";
import { StatusBadge, type RecordStatus } from "@/components/ui/status-badge";
import { TableToolbar } from "@/components/ui/table-toolbar";
import { Textarea } from "@/components/ui/textarea";
import { Timeline } from "@/components/ui/timeline";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/utils/cn";

import {
  DialogDemo,
  DropdownDemo,
  PaginationDemo,
  SwitchDemo,
} from "./interactive-demos";

export const metadata: Metadata = {
  title: "Component library",
  robots: { index: false, follow: false },
};

const colorTokens = [
  { name: "brand-50", className: "bg-brand-50" },
  { name: "brand-100", className: "bg-brand-100" },
  { name: "brand-500", className: "bg-brand-500" },
  { name: "brand-600", className: "bg-brand-600" },
  { name: "brand-700", className: "bg-brand-700" },
  { name: "brand-800", className: "bg-brand-800" },
  { name: "canvas", className: "bg-canvas" },
  { name: "surface", className: "bg-surface" },
  { name: "ink", className: "bg-ink" },
  { name: "muted", className: "bg-muted" },
  { name: "line", className: "bg-line" },
  { name: "danger-600", className: "bg-danger-600" },
  { name: "warning-600", className: "bg-warning-600" },
  { name: "info-600", className: "bg-info-600" },
];

const baseStatuses: RecordStatus[] = [
  "active",
  "inactive",
  "pending",
  "suspended",
  "archived",
  "draft",
  "completed",
];

interface SampleFarmer {
  id: string;
  name: string;
  code: string;
  district: string;
  animals: number;
  status: RecordStatus;
}

const sampleFarmers: SampleFarmer[] = [
  {
    id: "1",
    name: "Sita Adhikari",
    code: "FRM-1042",
    district: "Kaski",
    animals: 6,
    status: "active",
  },
  {
    id: "2",
    name: "Ram Bahadur Thapa",
    code: "FRM-1043",
    district: "Chitwan",
    animals: 4,
    status: "active",
  },
  {
    id: "3",
    name: "Gita Shrestha",
    code: "FRM-1044",
    district: "Lalitpur",
    animals: 9,
    status: "pending",
  },
  {
    id: "4",
    name: "Bishnu Yadav",
    code: "FRM-1045",
    district: "Bardiya",
    animals: 12,
    status: "inactive",
  },
];

const statusLabels: Record<RecordStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  pending: "Pending",
  suspended: "Suspended",
  archived: "Archived",
  draft: "Draft",
  completed: "Completed",
};

const sampleColumns: DataTableColumn<SampleFarmer>[] = [
  {
    key: "name",
    header: "Farmer",
    sortDirection: "asc",
    cell: (row) => (
      <div className="min-w-0">
        <p className="font-medium text-ink">{row.name}</p>
        <p className="text-xs text-muted">{row.code}</p>
      </div>
    ),
  },
  { key: "district", header: "District", cell: (row) => row.district },
  {
    key: "animals",
    header: "Animals",
    align: "right",
    cell: (row) => row.animals,
  },
  {
    key: "status",
    header: "Status",
    cell: (row) => <StatusBadge status={row.status} label={statusLabels[row.status]} />,
  },
  {
    key: "actions",
    header: "Actions",
    align: "right",
    cell: (row) => (
      <div className="flex justify-end gap-1">
        <IconButton label={`Edit ${row.name}`} variant="outline" size="sm">
          <Pencil aria-hidden="true" />
        </IconButton>
        <IconButton label={`Delete ${row.name}`} variant="dangerSoft" size="sm">
          <Trash2 aria-hidden="true" />
        </IconButton>
      </div>
    ),
  },
];

const previewSections: SidebarNavSection[] = [
  {
    title: "Main",
    items: [
      {
        href: "#navigation",
        label: "Dashboard",
        icon: <LayoutDashboard aria-hidden="true" />,
      },
      {
        label: "Farmers",
        icon: <Users aria-hidden="true" />,
        children: [
          { href: "#table", label: "All farmers" },
          { href: "#forms", label: "Registration" },
        ],
      },
      {
        href: "#feedback",
        label: "Reports",
        icon: <ClipboardList aria-hidden="true" />,
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        href: "#foundations",
        label: "Settings",
        icon: <ShieldCheck aria-hidden="true" />,
      },
    ],
  },
];

function Demo({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="rounded-xl border border-line bg-surface p-5 shadow-card"
    >
      <div id={`${id}-title`}>
        <SectionHeading title={title} description={description} />
      </div>
      <div className={cn("mt-5", className)}>{children}</div>
    </section>
  );
}

export default function DesignSystemPage() {
  // The showcase is developer-only and must not be reachable in production.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <PageHeader
          title="Component library"
          eyebrow="Stage 1"
          description="Design tokens and reusable FEEDAX components. All content on this page is sample data for visual review; nothing here is connected to the backend."
          back={{ href: "/admin", label: "Back to admin" }}
          actions={
            <>
              <Badge tone="warning">Development only</Badge>
              <Link
                href="/admin"
                className={buttonStyles({ variant: "secondary", size: "sm" })}
              >
                Open app shell
              </Link>
            </>
          }
        />

        <div className="mt-6 space-y-6">
          <Demo
            id="foundations"
            title="Foundations"
            description="Colour tokens, type scale and surface treatment from the design system."
          >
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Colour tokens
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {colorTokens.map((token) => (
                    <div key={token.name}>
                      <div
                        className={cn(
                          "h-12 rounded-lg border border-line",
                          token.className,
                        )}
                      />
                      <p className="mt-1 truncate font-mono text-[10px] text-muted">
                        {token.name}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Typography
                </h3>
                <div className="mt-3 space-y-2">
                  <p className="text-2xl font-bold tracking-tight text-ink">
                    Page heading
                  </p>
                  <p className="text-lg font-semibold text-ink">Section title</p>
                  <p className="text-sm text-ink">
                    Body text for forms, tables and descriptions.
                  </p>
                  <p className="text-xs font-medium text-muted">
                    Secondary label and helper text
                  </p>
                  <p className="text-xs text-subtle">
                    Caption · १२,४५० लिटर दूध · २०८३ साल
                  </p>
                  <p className="text-sm leading-relaxed text-ink">
                    नेपाली पाठ लामो हुँदा पनि लेआउट नबिग्रने गरी परीक्षण गरिएको छ।
                  </p>
                </div>
              </div>
            </div>
          </Demo>

          <Demo
            id="buttons"
            title="Buttons and actions"
            description="One Button component with six variants, four sizes and a loading state."
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Button>Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Delete</Button>
                <Button variant="dangerSoft">Remove</Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
                <Button>
                  <Plus aria-hidden="true" />
                  With icon
                </Button>
                <Button variant="secondary">
                  <Download aria-hidden="true" />
                  Export
                </Button>
                <Button loading>Saving</Button>
                <Button disabled>Disabled</Button>
              </div>

              <Separator />

              <div className="flex flex-wrap items-center gap-2">
                <IconButton label="Search">
                  <Search aria-hidden="true" />
                </IconButton>
                <IconButton label="Notifications" variant="secondary">
                  <Bell aria-hidden="true" />
                </IconButton>
                <IconButton label="Settings" variant="outline">
                  <Settings aria-hidden="true" />
                </IconButton>
                <IconButton label="Delete sample" variant="dangerSoft">
                  <Trash2 aria-hidden="true" />
                </IconButton>
                <IconButton label="Small edit" variant="outline" size="sm">
                  <Pencil aria-hidden="true" />
                </IconButton>
              </div>
            </div>
          </Demo>

          <Demo
            id="forms"
            title="Inputs and form controls"
            description="Labels, hints and errors are composed with FormField so spacing and validation presentation stay consistent."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Farmer name"
                htmlFor="demo-name"
                required
                hint="Write the name as it appears on the registration card."
              >
                <Input id="demo-name" placeholder="e.g. Sita Adhikari" />
              </FormField>

              <FormField
                label="Mobile number"
                htmlFor="demo-mobile"
                required
                error="Enter a valid 10-digit mobile number."
              >
                <Input
                  id="demo-mobile"
                  invalid
                  defaultValue="98123"
                  aria-describedby="demo-mobile-error"
                />
              </FormField>

              <FormField label="Password" htmlFor="demo-password">
                <PasswordInput
                  id="demo-password"
                  placeholder="Enter password"
                  showLabel="Show password"
                  hideLabel="Hide password"
                />
              </FormField>

              <FormField label="District" htmlFor="demo-district">
                <Select id="demo-district" defaultValue="">
                  <option value="" disabled>
                    Select district
                  </option>
                  <option value="kaski">Kaski</option>
                  <option value="chitwan">Chitwan</option>
                  <option value="lalitpur">Lalitpur</option>
                </Select>
              </FormField>

              <FormField label="Search" htmlFor="demo-search">
                <SearchInput
                  id="demo-search"
                  label="Search farmers"
                  placeholder="Name, ID or mobile"
                />
              </FormField>

              <div>
                <Label htmlFor="demo-inline">Inline label</Label>
                <Input
                  id="demo-inline"
                  className="mt-1.5"
                  placeholder="Disabled sample"
                  disabled
                />
              </div>

              <FormField
                label="Notes"
                htmlFor="demo-notes"
                hint="Optional translated guidance appears here."
                className="sm:col-span-2"
              >
                <Textarea id="demo-notes" placeholder="Add context for this record" />
              </FormField>
            </div>

            <Separator className="my-5" />

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-3">
                <Checkbox
                  label="Enable SMS reminders"
                  description="Sample checkbox with supporting text."
                  defaultChecked
                />
                <Checkbox
                  label="सूचना नेपालीमा पठाउनुहोस्"
                  description="Longer Nepali labels wrap without clipping."
                />
              </div>
              <div className="space-y-3">
                <Radio name="demo-milking" label="Morning" defaultChecked />
                <Radio name="demo-milking" label="Evening" />
              </div>
            </div>

            <Separator className="my-5" />

            <div className="grid gap-5 sm:grid-cols-2">
              <SwitchDemo />
              <FileUpload
                id="demo-upload"
                label="Upload logo"
                hint="PNG or JPG up to 2 MB"
                accept="image/png,image/jpeg"
              />
            </div>
          </Demo>

          <Demo
            id="badges"
            title="Badges, status and avatars"
            description="Semantic tones are fixed in one component so record states look the same everywhere."
          >
            <div className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Badge>Neutral</Badge>
                <Badge tone="brand">Brand</Badge>
                <Badge tone="success">Success</Badge>
                <Badge tone="warning">Warning</Badge>
                <Badge tone="danger">Danger</Badge>
                <Badge tone="info">Information</Badge>
                <Badge tone="violet">Violet</Badge>
                <Badge tone="success" dot>
                  With dot
                </Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {baseStatuses.map((status) => (
                  <StatusBadge
                    key={status}
                    status={status}
                    label={statusLabels[status]}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Avatar name="Sita Adhikari" size="sm" />
                <Avatar name="Ram Bahadur Thapa" size="md" />
                <Avatar name="गीता श्रेष्ठ" size="lg" />
                <span className="text-xs text-muted">
                  Initials avatars support Latin and Devanagari names.
                </span>
              </div>
            </div>
          </Demo>

          <Demo
            id="cards"
            title="Cards and statistics"
            description="Reference-style statistic cards with tinted icon tiles, plus a composable content card."
          >
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Registered farmers"
                value="1,248"
                hint="Sample data"
                tone="blue"
                icon={<Users />}
              />
              <StatCard
                label="Animals"
                value="3,902"
                hint="Sample data"
                tone="green"
                icon={<Milk />}
              />
              <StatCard
                label="Follow-ups"
                value="18"
                hint="Sample data"
                tone="amber"
                icon={<Stethoscope />}
              />
              <StatCard
                label="Feed products"
                value="24"
                hint="Sample data"
                tone="violet"
                icon={<Package />}
              />
            </div>

            <div className="mt-5 grid gap-3 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Card title</CardTitle>
                    <CardDescription>
                      Supporting description for the card content.
                    </CardDescription>
                  </div>
                  <Badge tone="brand">Sample</Badge>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-muted">
                    Cards share one border, radius and shadow token. Use the header,
                    content and footer sections instead of new wrappers.
                  </p>
                </CardContent>
                <CardFooter>
                  <span className="text-xs text-muted">Updated just now</span>
                  <Button size="sm" variant="secondary">
                    Action
                  </Button>
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Profile completion</CardTitle>
                  <Badge tone="info">68%</Badge>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Progress value={68} label="Sample profile completion" />
                  <p className="text-xs text-muted">
                    Progress bars always carry an accessible label.
                  </p>
                </CardContent>
              </Card>
            </div>
          </Demo>

          <Demo
            id="table"
            title="Tables"
            description="Toolbar, sortable column indicators, status badges, row actions and pagination."
          >
            <div className="overflow-hidden rounded-xl border border-line">
              <TableToolbar
                left={
                  <>
                    <Button size="sm">
                      <Plus aria-hidden="true" />
                      New farmer
                    </Button>
                    <Button size="sm" variant="secondary">
                      Filter
                    </Button>
                  </>
                }
                right={
                  <SearchInput
                    label="Search sample farmers"
                    placeholder="Search"
                    className="sm:w-56"
                  />
                }
              />
              <DataTable
                columns={sampleColumns}
                rows={sampleFarmers}
                rowKey={(row) => row.id}
                caption="Sample farmer records"
                className="border-t border-line"
              />
            </div>

            <div className="mt-4">
              <PaginationDemo />
            </div>
          </Demo>

          <Demo
            id="states"
            title="Loading, empty and error states"
            description="Every data surface must use one of these states rather than inventing its own."
          >
            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  <Spinner className="size-3.5" />
                  Loading
                </div>
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-16 w-full" />
                </div>
              </Card>

              <Card padded={false}>
                <EmptyState
                  title="No records yet"
                  description="Records appear here once the first entry is approved."
                />
              </Card>

              <ErrorState
                title="Could not load records"
                description="Check the connection and try again. Backend states are connected in Stage 2."
              />
            </div>
          </Demo>

          <Demo
            id="navigation"
            title="Navigation"
            description="Sidebar, breadcrumbs and page headers. The sidebar below is a sample inside a fixed-height frame."
          >
            <div className="space-y-5">
              <Breadcrumbs
                label="Sample breadcrumb"
                items={[
                  { label: "Admin", href: "/admin" },
                  { label: "Farmers", href: "#navigation" },
                  { label: "Sita Adhikari" },
                ]}
              />

              <div className="grid gap-5 lg:grid-cols-[16rem_1fr]">
                <div className="h-[420px] overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                  <Sidebar
                    sections={previewSections}
                    navLabel="Sample navigation"
                    footer={
                      <div className="flex items-center gap-2.5 rounded-lg bg-canvas px-2.5 py-2">
                        <Avatar name="Sita Adhikari" size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">
                            Sita Adhikari
                          </p>
                          <p className="truncate text-[11px] text-muted">Field staff</p>
                        </div>
                      </div>
                    }
                  />
                </div>

                <div className="rounded-xl border border-dashed border-line-strong bg-canvas/60 p-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-600">
                    Content area
                  </p>
                  <h3 className="mt-2 text-lg font-bold tracking-tight text-ink">
                    Page heading
                  </h3>
                  <p className="mt-1 max-w-md text-sm leading-relaxed text-muted">
                    Pages compose PageHeader, section cards and tables inside the
                    application shell. Collapsible groups keep long navigation readable in
                    both languages.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm">Primary action</Button>
                    <Button size="sm" variant="secondary">
                      Secondary
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Demo>

          <Demo
            id="feedback"
            title="Feedback and overlays"
            description="Alerts, dialogs, dropdown menus, tooltips and activity display."
          >
            <div className="space-y-5">
              <div className="grid gap-3 lg:grid-cols-2">
                <Alert tone="info" title="Information">
                  Sample informational message for the page body.
                </Alert>
                <Alert tone="success" title="Saved">
                  Sample success message with no business action attached.
                </Alert>
                <Alert tone="warning" title="Needs attention">
                  Sample warning message with guidance text.
                </Alert>
                <Alert tone="danger" title="Could not load">
                  Sample error message shown when a request fails.
                </Alert>
              </div>

              <Separator />

              <div className="flex flex-wrap items-center gap-3">
                <DialogDemo />
                <DropdownDemo />
                <Tooltip content="Short translated hint">
                  <Button variant="secondary">Hover or focus</Button>
                </Tooltip>
              </div>

              <Separator />

              <div className="grid gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Activity timeline
                  </h3>
                  <div className="mt-3">
                    <Timeline
                      items={[
                        {
                          title: "Visit scheduled",
                          description: "Sample field visit for a demo farm.",
                          meta: "Today · 09:30",
                          icon: <Clock aria-hidden="true" />,
                          tone: "info",
                        },
                        {
                          title: "Record approved",
                          description: "Sample verification by an administrator.",
                          meta: "Yesterday",
                          icon: <CheckCircle2 aria-hidden="true" />,
                          tone: "brand",
                        },
                        {
                          title: "Follow-up needed",
                          description: "Sample reminder for the next check.",
                          meta: "2 days ago",
                          icon: <Sprout aria-hidden="true" />,
                          tone: "warning",
                        },
                      ]}
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Detail rows
                  </h3>
                  <div className="mt-3">
                    <DescriptionList
                      items={[
                        { label: "Farmer ID", value: "FRM-1042" },
                        { label: "District", value: "Kaski" },
                        { label: "Animals", value: "6" },
                        { label: "Status", value: <Badge tone="success">Active</Badge> },
                        { label: "Registered", value: "2026-02-14" },
                      ]}
                    />
                  </div>
                </div>
              </div>
            </div>
          </Demo>

          <Demo
            id="layouts"
            title="Form layout"
            description="A reference-style two-column form with upload, sections and a sticky action row. This preview does not submit."
          >
            <Card>
              <FormSection
                title="Farmer details"
                description="Required fields are marked with an asterisk."
              >
                <FormField label="Full name" htmlFor="layout-name" required>
                  <Input id="layout-name" placeholder="Farmer full name" />
                </FormField>
                <FormField label="Mobile number" htmlFor="layout-mobile" required>
                  <Input id="layout-mobile" placeholder="98XXXXXXXX" />
                </FormField>
                <FormField label="District" htmlFor="layout-district" required>
                  <Select id="layout-district" defaultValue="">
                    <option value="" disabled>
                      Select district
                    </option>
                    <option value="kaski">Kaski</option>
                    <option value="chitwan">Chitwan</option>
                  </Select>
                </FormField>
                <FormField label="Preferred language" htmlFor="layout-language">
                  <Select id="layout-language" defaultValue="ne">
                    <option value="ne">नेपाली</option>
                    <option value="en">English</option>
                  </Select>
                </FormField>
              </FormSection>

              <Separator className="my-5" />

              <FormSection
                title="Farm information"
                description="Group related fields into sections instead of one long form."
              >
                <FormField label="Farm name" htmlFor="layout-farm">
                  <Input id="layout-farm" placeholder="Farm name" />
                </FormField>
                <FormField label="Animal count" htmlFor="layout-animals">
                  <Input id="layout-animals" type="number" min={0} placeholder="0" />
                </FormField>
                <FormField label="Notes" htmlFor="layout-notes" className="sm:col-span-2">
                  <Textarea id="layout-notes" placeholder="Optional notes" />
                </FormField>
              </FormSection>

              <FormActions>
                <Button variant="secondary">Cancel</Button>
                <Button>Save sample</Button>
              </FormActions>
            </Card>
          </Demo>
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          Stage 1 component preview · sample content only · not linked from production
          navigation.
        </p>
      </div>
    </div>
  );
}
