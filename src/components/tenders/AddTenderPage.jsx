import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X, Loader2, Building2, FileText, DollarSign, Calendar,
  ChevronLeft, Zap, PenLine, ShieldCheck, ChevronDown
} from 'lucide-react'
import { toast } from 'sonner'

import { Button }    from '@/components/ui/button'
import { Input }     from '@/components/ui/input'
import { Label }     from '@/components/ui/label'
import { Textarea }  from '@/components/ui/textarea'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { createBid } from '../../services/bids'
import { tokenStorage } from '../../services/auth'
import { useBidStore } from '../../store/useBidStore'

const PORTAL_SOURCES = ['GeM', 'CPPP', 'eProcure']
const BID_TYPES      = ['CUSTOM_BID', 'REGULAR', 'RA_BID']
const EMD_TYPES      = ['ONLINE', 'DD', 'BG', 'EXEMPTED']

function inputCls(err) {
  return `h-9 text-sm w-full bg-background ${err ? 'border-destructive focus-visible:ring-destructive/30' : ''}`
}

function Field({ label, error, children, required }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        {label} {required && <span className="text-destructive font-bold">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive font-medium">{error}</p>}
    </div>
  )
}

export function AddTenderPage() {
  const navigate = useNavigate()
  const currentUser = tokenStorage.getUser()

  const { users, usersLoading, loadUsers } = useBidStore()

  const [form, setForm] = useState({
    creation_mode:     'MANUAL',
    title:             '',
    bid_no:            '',
    gem_bid_no:        '',
    organization_name: '',
    department_name:   '',
    portal_source:     'GeM',
    bid_type:          'CUSTOM_BID',
    category:          '',
    estimated_value:   '',
    emd_amount:        '',
    emd_type:          'ONLINE',
    emd_exempted:      false,
    oem_required:      false,
    has_tech_eval:     false,
    opening_date:      '',
    closing_date:      '',
    bid_owner_id:      currentUser?.id ?? '',
    remarks:           '',
  })

  const [errors, setErrors]   = useState({})
  const [loading, setLoading] = useState(false)

  // Load users for owner selector
  useEffect(() => {
    loadUsers()
  }, [loadUsers])

  function set(field, value) {
    setForm((f) => {
      let updated = { ...f, [field]: value }

      if (field === 'emd_exempted') {
        if (value) {
          updated.emd_type = 'EXEMPTED'
          updated.emd_amount = ''
        } else {
          if (f.emd_type === 'EXEMPTED') {
            updated.emd_type = 'ONLINE'
          }
        }
      } else if (field === 'emd_type') {
        if (value === 'EXEMPTED') {
          updated.emd_exempted = true
          updated.emd_amount = ''
        } else {
          updated.emd_exempted = false
        }
      }

      return updated
    })
    setErrors((e) => ({ ...e, [field]: undefined }))
  }

  function validate() {
    const e = {}
    if (!form.title.trim())      e.title = 'Tender title is required'
    if (!form.bid_owner_id)      e.bid_owner_id = 'Bid owner is required'
    return e
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length > 0) { setErrors(e); return }

    setLoading(true)
    try {
      const payload = {
        ...form,
        estimated_value: form.estimated_value ? Number(form.estimated_value) : undefined,
        emd_amount:      form.emd_amount ? Number(form.emd_amount) : undefined,
        opening_date:    form.opening_date ? new Date(form.opening_date).toISOString() : undefined,
        closing_date:    form.closing_date ? new Date(form.closing_date).toISOString() : undefined,
      }
      // Remove empty strings
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '' || payload[k] === undefined) delete payload[k]
      })

      const res = await createBid(payload)
      if (res.ok) {
        toast.success('Tender created successfully')
        navigate('/dashboard/tenders')
      } else {
        toast.error(res.error?.message ?? 'Failed to create tender')
      }
    } catch {
      toast.error('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6  max-w-5xl mx-auto pb-12">
      {/* Breadcrumb / Back Button */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/dashboard/tenders')}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          Back to Tenders
        </Button>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-foreground">Create New Tender</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Fill in the tender specification and compliance parameters to instantiate the workspace.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column: Form Details (Span 2) */}
          <div className="md:col-span-2 space-y-6">
            
            {/* Basic Info */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <FileText className="size-4 text-primary" />
                <h3 className="text-sm font-semibold text-foreground">Basic Specifications</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Field label="Tender Title" error={errors.title} required>
                    <Input
                      value={form.title}
                      onChange={(e) => set('title', e.target.value)}
                      placeholder="e.g. Supply of Enterprise Firewall — NIC Delhi"
                      className={inputCls(errors.title)}
                    />
                  </Field>
                </div>
                
                <Field label="Bid Reference No">
                  <Input value={form.bid_no} onChange={(e) => set('bid_no', e.target.value)}
                    placeholder="TENDER/2026/IT/001" className={inputCls()} />
                </Field>
                
                <Field label="GeM Bid Number">
                  <Input value={form.gem_bid_no} onChange={(e) => set('gem_bid_no', e.target.value)}
                    placeholder="GEM/2026/B/12345" className={inputCls()} />
                </Field>
                
                <Field label="Portal Source">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full h-9 text-xs font-normal justify-between bg-background border-input text-foreground hover:bg-muted/50 gap-1.5">
                        <span>{form.portal_source}</span>
                        <ChevronDown className="size-3 text-muted-foreground ml-auto" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuLabel>Select Source</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {PORTAL_SOURCES.map((p) => (
                        <DropdownMenuItem key={p} onSelect={() => set('portal_source', p)}>
                          {p}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Field>
                
                <Field label="Bid Type">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full h-9 text-xs font-normal justify-between bg-background border-input text-foreground hover:bg-muted/50 gap-1.5">
                        <span>{form.bid_type}</span>
                        <ChevronDown className="size-3 text-muted-foreground ml-auto" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuLabel>Select Type</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {BID_TYPES.map((t) => (
                        <DropdownMenuItem key={t} onSelect={() => set('bid_type', t)}>
                          {t}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Category / Scope">
                    <Input value={form.category} onChange={(e) => set('category', e.target.value)}
                      placeholder="e.g. Networking Equipment & Cyber Security" className={inputCls()} />
                  </Field>
                </div>
              </div>
            </div>

            {/* Organization */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Building2 className="size-4 text-blue-500" />
                <h3 className="text-sm font-semibold text-foreground">Organization Details</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Authority / Organization">
                  <Input value={form.organization_name} onChange={(e) => set('organization_name', e.target.value)}
                    placeholder="e.g. National Informatics Centre" className={inputCls()} />
                </Field>
                
                <Field label="Department / Ministry">
                  <Input value={form.department_name} onChange={(e) => set('department_name', e.target.value)}
                    placeholder="e.g. MeitY" className={inputCls()} />
                </Field>
              </div>
            </div>

            {/* Timelines */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <Calendar className="size-4 text-amber-500" />
                <h3 className="text-sm font-semibold text-foreground">Critical Timelines</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Opening Date / Time">
                  <Input type="date" value={form.opening_date}
                    onChange={(e) => set('opening_date', e.target.value)} className={inputCls()} />
                </Field>
                
                <Field label="Closing Date / Time">
                  <Input type="date" value={form.closing_date}
                    onChange={(e) => set('closing_date', e.target.value)} className={inputCls()} />
                </Field>
              </div>
            </div>

          </div>

          {/* Right Column: Financials & Compliance (Span 1) */}
          <div className="space-y-6">
            
            {/* Financials & Compliance */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <DollarSign className="size-4 text-emerald-500" />
                <h3 className="text-sm font-semibold text-foreground">Financial Parameters</h3>
              </div>

              <div className="space-y-4">
                <Field label="Estimated Tender Value (₹)">
                  <Input type="number" value={form.estimated_value} onChange={(e) => set('estimated_value', e.target.value)}
                    placeholder="e.g. 2500000" className={inputCls()} />
                </Field>
                
                <Field label="EMD Amount (₹)">
                  <Input type="number" value={form.emd_amount} onChange={(e) => set('emd_amount', e.target.value)}
                    placeholder="e.g. 50000" className={`${inputCls()} ${form.emd_exempted ? 'opacity-50' : ''}`}
                    disabled={form.emd_exempted} />
                </Field>
                
                <Field label="EMD Payment Mode">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild disabled={form.emd_exempted}>
                      <Button variant="outline" size="sm" className="w-full h-9 text-xs font-normal justify-between bg-background border-input text-foreground hover:bg-muted/50 gap-1.5 disabled:opacity-50">
                        <span>{form.emd_type}</span>
                        <ChevronDown className="size-3 text-muted-foreground ml-auto" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuLabel>Select Mode</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {EMD_TYPES.map((t) => (
                        <DropdownMenuItem key={t} onSelect={() => set('emd_type', t)}>
                          {t}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Field>

                <div className="space-y-3 pt-2">
                  {[
                    { field: 'emd_exempted', label: 'EMD Exempted Status' },
                    { field: 'oem_required', label: 'OEM Authorization Required' },
                    { field: 'has_tech_eval', label: 'Technical Evaluation Required' },
                  ].map(({ field, label }) => (
                    <label key={field} className="flex items-center gap-2.5 cursor-pointer select-none">
                      <div
                        onClick={() => set(field, !form[field])}
                        className={`w-8 h-4 rounded-full transition-colors relative cursor-pointer
                          ${form[field] ? 'bg-primary' : 'bg-muted-foreground/30'}`}
                      >
                        <span className={`absolute top-0.5 size-3 rounded-full bg-white shadow transition-transform
                          ${form[field] ? 'translate-x-4' : 'translate-x-0.5'}`} />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Assignment & Internal Notes */}
            <div className="rounded-xl border border-border bg-card p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <ShieldCheck className="size-4 text-violet-500" />
                <h3 className="text-sm font-semibold text-foreground">Ownership & Notes</h3>
              </div>

              <div className="space-y-4">
                <Field label="Bid Owner" error={errors.bid_owner_id} required>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className={`w-full h-9 text-xs font-normal justify-between bg-background text-foreground hover:bg-muted/50 gap-1.5 ${errors.bid_owner_id ? 'border-destructive' : 'border-input'}`}>
                        <span>
                          {form.bid_owner_id 
                            ? (users.find(u => u.id === form.bid_owner_id)?.full_name ?? 'Select Owner...')
                            : 'Select Owner...'}
                        </span>
                        <ChevronDown className="size-3 text-muted-foreground ml-auto" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="max-h-60 overflow-y-auto w-[var(--radix-dropdown-menu-trigger-width)]">
                      <DropdownMenuLabel>Select Owner</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      {usersLoading ? (
                        <DropdownMenuItem disabled>Loading users…</DropdownMenuItem>
                      ) : (
                        users.map((u) => (
                          <DropdownMenuItem key={u.id} onSelect={() => set('bid_owner_id', u.id)}>
                            {u.full_name} (@{u.username})
                          </DropdownMenuItem>
                        ))
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </Field>

                <Field label="Remarks / Internal Notes">
                  <Textarea
                    value={form.remarks}
                    onChange={(e) => set('remarks', e.target.value)}
                    placeholder="Provide additional details regarding delivery terms, OEMs, etc."
                    className="text-sm min-h-[90px] bg-background"
                  />
                </Field>
              </div>
            </div>

          </div>

        </div>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 border-t border-border pt-6">
          <Button type="button" variant="outline" onClick={() => navigate('/dashboard/tenders')} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" disabled={loading} className="px-6 gap-2">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
            {loading ? 'Creating...' : 'Create Tender Workspace'}
          </Button>
        </div>
      </form>
    </div>
  )
}
