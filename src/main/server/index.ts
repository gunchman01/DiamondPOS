import {registerMechanicMobile} from './mechanicMobile'
import {registerWarrantyRoutes} from './warranty'
import {warrantySaleLines,warrantyPrices} from '../../shared/warranty'
import {lookupProduct,ProductLookupError} from './productLookup'
import {registerTransactionHistoryRoutes} from './transactionHistory'
import { resumeSmtpSockets } from '../lifecycle/smtpSockets'
import { pauseBackgroundIO, resumeBackgroundIO } from '../lifecycle/backgroundIO'
import { closeHttpServer } from '../lifecycle/httpClose'
import { stopMailConnections } from './marketing/mailer'
import { registerAnalyticsRoutes } from './marketing/analytics'
import { registerSubscriptionRoutes, startSubscriptionScheduler } from './marketing/subscriptions'
import { registerTrackingRoutes, startActivityScheduler } from './marketing/tracking'
import { registerConsentRoutes, startConsentScheduler } from './marketing/consent'
import { registerEndOfDayRoutes } from './endOfDay'
import { saleInstant } from '../../shared/saleDates'
import { registerAccountRoutes,createAccountInvoice } from './accounts'
import { startApprovalScheduler } from './approvals'
import { saleVoid } from './voids'
import { registerReportRoutes } from './reports'
import { registerVendorRoutes } from './vendors'
/**
 * The STORE SERVER.
 *
 * Runs inside the app on the one computer set up as "Store Server".
 * Every till (including the server PC itself) talks to it over HTTP on the
 * local network. It owns the database, so all tills see the same products and
 * sales. This file has no Electron imports, so it can also be run/tested with
 * plain Node.
 */
import express, { NextFunction, Request, Response } from 'express'
import type { Server } from 'http'
import path from 'path'
import crypto from 'crypto'
import { startBackupScheduler, registerBackupRoutes, getBackupManager } from './backup'
import { operationsStatus } from './operations'
import { openDatabase, getSchemaVersion, DB } from './db'
import {
  DEFAULTS,
  ProductRow,
  ValidationError,
  getProduct,
  importProducts,
  insertProduct,
  toProduct,
  updateProduct,
  validateProduct
} from './products'
import {
  CUSTOMER_DEFAULTS,
  customerDetail,
  allCustomers,
  importCustomers,
  getCustomer,
  insertCustomer,
  searchCustomers,
  updateCustomer,
  validateCustomer
} from './customers'
import { registerKioskRoutes } from './kiosk'
import { registerQuickBooksRoutes,quickBooksSyncing } from './quickbooks/qbwc'
import { registerMarketingRoutes } from './marketing/routes'
import { startMarketingSender, stopMarketingSender } from './marketing/mailer'
import {
  addUnitFromSale,
  feeCreditLine,
  finishWorkOrderSale,
  prepareWorkOrderSale,
  loadWorkOrder,
  registerWorkOrderRoutes,
  type PreparedWoSale
} from './workorders'
import { priceWithFeeCredit } from '../../shared/workorders'
import { DEFAULT_FEEDBACK_EMAIL } from '../../shared/feedback'
import { normaliseDesigns } from '../../shared/printDesigns'
import { registerFeedbackRoutes } from './feedback'
import { completeHeld, releaseHeldStock, registerHeldRoutes, HeldError } from './held'
import { registerDeleteRoutes } from './deleting'
import { registerReceivingRoutes } from './receiving'
import { ReturnError, finishReturns, prepareReturns, registerReturnRoutes, type PreparedReturns } from './returns'
import { MIN_CLIENT_VERSION } from '../../shared/constants'
import { customerMailingAddress,customerDisplayName, taxExemptState } from '../../shared/types'
import { MAX_PRICE_CENTS, priceSale } from '../../shared/pricing'
import { CARD_BRANDS, type CardBrand } from '../../shared/types'
import type {
  TaxRate,
  DailyReport,
  Health,
  PaymentInput,
  Sale,
  SaleRequest,
  SaleSummary,
  StoreSettings
} from '../../shared/types'

export interface ServerOptions {
  dbFile: string
  apiKey: string
  port: number
  appVersion: string
  host?: string
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message)
  }
}

let httpServer: Server | null = null
let db: DB | null = null
let stopApprovals: (()=>Promise<void>) | null = null
let stopSubscriptions:(()=>Promise<void>)|null=null
let stopActivity:(()=>Promise<void>)|null=null
let stopConsent: (()=>Promise<void>) | null = null
let stopBackups: ((cancel?:boolean) => Promise<void>) | null = null

export function isServerRunning(): boolean {
  return httpServer !== null
}

export async function startServer(opts: ServerOptions): Promise<void> {
  if(stopping)await stopping
  if (httpServer) return
  resumeBackgroundIO();resumeSmtpSockets()
  const opened = openDatabase(opts.dbFile)
  let listener: Server | null = null
  try {
    const app = createApp(opened, opts)
    stopApprovals = startApprovalScheduler(opened)
    await new Promise<void>((resolve, reject) => {
      listener = app.listen(opts.port, opts.host ?? '0.0.0.0')
      listener.once('error', reject)
      listener.once('listening', () => {
        listener!.removeListener('error', reject)
        resolve()
      })
    })
    db = opened
    httpServer = listener
    stopBackups = startBackupScheduler(opened, path.join(path.dirname(opts.dbFile), 'backups'))
    stopConsent = startConsentScheduler(opened)
    stopActivity = startActivityScheduler(opened)
    stopSubscriptions = startSubscriptionScheduler(opened,readSettings)
    await startMarketingSender(opened, readSettings)
    console.log(`[server] Listening on port ${opts.port}`)
  } catch (error) {
    await stopApprovals?.();stopApprovals=null
    await stopMarketingSender()
    await stopSubscriptions?.();stopSubscriptions=null
    await stopConsent?.(); stopConsent=null
    await stopActivity?.(); stopActivity=null
    if (stopBackups) await stopBackups()
    stopBackups = null
    if (listener) await new Promise<void>((resolve) => listener!.close(() => resolve()))
    httpServer = null
    db = null
    opened.close()
    throw error
  }
}

let stopping:Promise<void>|null=null
export function stopServer():Promise<void>{
 if(stopping)return stopping
 pauseBackgroundIO();stopMailConnections()
 const backup=stopBackups
 const services=[stopApprovals,()=>stopMarketingSender(),stopSubscriptions,stopConsent,stopActivity,backup?()=>backup(true):null]
 stopApprovals=null;stopSubscriptions=null;stopConsent=null;stopActivity=null;stopBackups=null
 const server=httpServer;httpServer=null
 stopping=(async()=>{
  try{
   const work=services.filter((stop):stop is ()=>Promise<void>=>!!stop).map(stop=>Promise.resolve().then(stop))
   if(server)work.push(closeHttpServer(server))
   const results=await Promise.allSettled(work)
   db?.close();db=null
   if(results.some(r=>r.status==='rejected'))console.error('[server] A background task failed during shutdown')
  }finally{resumeBackgroundIO();resumeSmtpSockets()}
 })().finally(()=>{stopping=null})
 return stopping
}

// ---------------------------------------------------------------------------

export function createApp(db: DB, opts: ServerOptions): express.Express {
  const app = express()
  // The QuickBooks Web Connector sends SOAP (XML), not JSON
  app.use('/qbwc', express.text({ type: () => true, limit: '20mb' }))
  app.use('/mechanic',express.json({limit:'160kb'}),(req,res,next)=>{
    res.setHeader('Cache-Control','no-store')
    const origin=req.header('Origin')
    if(origin){try{if(new URL(origin).host!==req.header('Host'))return res.status(403).json({error:'Open the mechanic page directly from the Store Server.'})}catch{return res.status(403).json({error:'Invalid request origin.'})}}
    next()
  })
  app.use(express.json({ limit: '60mb' })) // large enough for bulk item / customer imports

  // Allow the UI (loaded from a local file) to call this server
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Api-Key')
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    if (req.method === 'OPTIONS') return res.sendStatus(204)
    next()
  })

  // Health check is public so a till can test the connection before pairing
  app.get('/api/health', (_req, res) => {
    const body: Health = {
      ok: true,
      serverVersion: opts.appVersion,
      saleDates: true,
      kioskVerification:true,
      warrantyBilling:true,
      schemaVersion: getSchemaVersion(db),
      minClientVersion: MIN_CLIENT_VERSION
    }
    res.json(body)
  })

  // Everything else needs the store's pairing code
  app.use('/api', (req, _res, next) => {
    if (req.header('X-Api-Key') !== opts.apiKey) throw new HttpError(401, 'Invalid pairing code')
    next()
  })

  app.get('/api/operations/status', (_req, res) => res.json({...operationsStatus(db),backup:getBackupManager(db,path.join(path.dirname(opts.dbFile),'backups')).liveStatus()}))

  // ----- Settings ----------------------------------------------------------
  app.get('/api/settings', (_req, res) => res.json(readSettings(db)))

  app.put('/api/settings', (req, res) => {
    const s = req.body as Partial<StoreSettings>
    const put = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    db.transaction(() => {
      if (s.storeName !== undefined) put.run('store_name', String(s.storeName))
      if (s.taxRates !== undefined) {
        // The list of tax rates (Settings → Taxes)
        if (!Array.isArray(s.taxRates) || s.taxRates.length === 0) throw new HttpError(400, 'Add at least one tax rate')
        const seen = new Set<string>()
        const list: TaxRate[] = s.taxRates.slice(0, 30).map((t, i) => {
          const rate = Number(t?.rate)
          const name = String(t?.name ?? '').trim().slice(0, 40)
          if (!name) throw new HttpError(400, 'Give each tax rate a name')
          if (!(rate >= 0 && rate < 1)) throw new HttpError(400, `${name}: the rate must be between 0% and 100%`)
          let id = String(t?.id ?? '').trim().slice(0, 40) || `tax${i + 1}`
          while (seen.has(id)) id += 'x'
          seen.add(id)
          return { id, name, rate: Math.round(rate * 1e6) / 1e6 }
        })
        const def = list.find((t) => t.id === s.defaultTaxRateId) ?? list[0]
        put.run('tax_rates', JSON.stringify(list))
        put.run('tax_rate_default', def.id)
        put.run('tax_rate', String(def.rate))
      } else if (s.taxRate !== undefined) {
        // Older tills only know one rate: it changes the default rate
        const rate = Number(s.taxRate)
        if (!(rate >= 0 && rate < 1)) throw new HttpError(400, 'Tax rate must be between 0 and 1 (e.g. 0.0725)')
        const cur = readSettings(db)
        const list = (cur.taxRates ?? []).map((t) => (t.id === cur.defaultTaxRateId ? { ...t, rate } : t))
        put.run('tax_rates', JSON.stringify(list))
        put.run('tax_rate', String(rate))
      }
      if (s.receiptFooter !== undefined) put.run('receipt_footer', String(s.receiptFooter))
      if (s.kioskWelcome !== undefined) put.run('kiosk_welcome', String(s.kioskWelcome).slice(0, 200))
      if (s.storeAddress !== undefined) put.run('store_address', String(s.storeAddress).trim().slice(0, 300))
      if (s.feedbackEmail !== undefined) {
        const e = String(s.feedbackEmail).trim()
        if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new HttpError(400, 'Feedback email address is not valid')
        put.run('feedback_email', e)
      }
    })()
    res.json(readSettings(db))
  })

  // ----- Products (items) -------------------------------------------------
  app.get('/api/products', (req, res) => {
    const search = String(req.query.search ?? '').trim()
    const includeInactive = req.query.includeInactive === '1'
    const where: string[] = []
    const params: string[] = []
    if (!includeInactive) where.push('active = 1')
    if (req.query.quickPick === '1') where.push('quick_pick = 1')
    if (search) {
      where.push('(name LIKE ? OR sku LIKE ? OR barcode = ? OR alu = ? OR department LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, search, search, `%${search}%`)
    }
    const limit = req.query.all === '1' ? '' : 'LIMIT 500' // all=1 is used by Export to Excel
    const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY name ${limit}`
    res.json((db.prepare(sql).all(...params) as ProductRow[]).map(toProduct))
  })

  // Scanner / item # lookup: UPC (barcode), Item No. (sku) or ALU
  app.get('/api/products/lookup/:code', (req, res) => {
    try{res.json(lookupProduct(db,req.params.code))}catch(e){if(e instanceof ProductLookupError)return res.status(e.status).json({error:e.message});throw e}
  })

  app.get('/api/products/:id', (req,res) => { const p=getProduct(db,Number(req.params.id)); if(!p)throw new HttpError(404,'Item not found');res.json(p) })

  app.post('/api/products', (req, res) => {
    const id = insertProduct(db, validateProduct(req.body, DEFAULTS))
    res.status(201).json(getProduct(db, id))
  })

  // Bulk import from a spreadsheet. dryRun=true returns a preview without saving.
  app.post('/api/products/import', (req, res) => {
    const { items, dryRun, updateExisting } = (req.body ?? {}) as {
      items?: Record<string, unknown>[]
      dryRun?: boolean
      updateExisting?: boolean
    }
    if (!Array.isArray(items) || items.length === 0) throw new HttpError(400, 'No rows to import')
    if (items.length > 50000) throw new HttpError(400, 'Too many rows (maximum 50,000 per import)')
    res.json(importProducts(db, items, { dryRun: dryRun === true, updateExisting: updateExisting !== false }))
  })

  app.put('/api/products/:id', (req, res) => {
    const id = Number(req.params.id)
    const existing = getProduct(db, id)
    if (!existing) throw new HttpError(404, 'Item not found')
    updateProduct(db, id, validateProduct(req.body, existing))
    res.json(getProduct(db, id))
  })

  // ----- Customers ---------------------------------------------------------
  app.get('/api/customers', (req, res) => {
    res.json(searchCustomers(db, String(req.query.search ?? ''), req.query.includeInactive === '1',req.query.startsWith==='1'))
  })

  // Delete items / customers (ones with history are made inactive instead)
  registerBackupRoutes(app, db, path.join(path.dirname(opts.dbFile), 'backups'))
  registerDeleteRoutes(app, db)

  // Receiving (items in from vendors, average cost)
  registerReceivingRoutes(app, db)
  registerVendorRoutes(app, db)
  registerAccountRoutes(app, db,quickBooksSyncing)
  registerTransactionHistoryRoutes(app,db)
  registerReportRoutes(app, db)
  registerEndOfDayRoutes(app, db)

  // Every customer, for Export to Excel
  app.get('/api/customers/all', (_req, res) => res.json(allCustomers(db)))

  // Bulk import (Excel / QuickBooks POS export). dryRun=true returns a preview without saving.
  app.post('/api/customers/import', (req, res) => {
    const { rows, dryRun, updateExisting } = (req.body ?? {}) as { rows?: Record<string, unknown>[]; dryRun?: boolean; updateExisting?: boolean }
    if (!Array.isArray(rows) || rows.length === 0) throw new HttpError(400, 'No rows to import')
    if (rows.length > 50000) throw new HttpError(400, 'Too many rows (maximum 50,000 per import)')
    res.json(importCustomers(db, rows, { dryRun: dryRun === true, updateExisting: updateExisting !== false }))
  })

  app.get('/api/customers/:id', (req, res) => {
    const detail = customerDetail(db, Number(req.params.id))
    if (!detail) throw new HttpError(404, 'Customer not found')
    res.json(detail)
  })

  app.post('/api/customers', (req, res) => {
    const id = insertCustomer(db, validateCustomer(req.body, CUSTOMER_DEFAULTS))
    res.status(201).json(getCustomer(db, id))
  })

  app.put('/api/customers/:id', (req, res) => {
    const id = Number(req.params.id)
    const existing = getCustomer(db, id)
    if (!existing) throw new HttpError(404, 'Customer not found')
    const input=validateCustomer(req.body,existing)
    if(req.body?.preserveEmailConsent===true&&String(input.email??'').trim().toLowerCase()===String(existing.email??'').trim().toLowerCase())input.okToEmail=existing.okToEmail
    if(req.body?.preserveServiceTextConsent===true&&String(input.mobile||input.phone||'').replace(/\D/g,'')===String(existing.mobile||existing.phone||'').replace(/\D/g,''))input.okToServiceText=existing.okToServiceText
    updateCustomer(db,id,input)
    res.json(getCustomer(db, id))
  })

  // ----- Customer kiosk (iPad): /kiosk page + /api/kiosks… --------------------
  registerMechanicMobile(app,db)
  registerKioskRoutes(app, db, readSettings)

  // ----- QuickBooks Desktop (Web Connector) --------------------------------
  registerQuickBooksRoutes(app, db, readSettings)

  // ----- Marketing mailers (email) -----------------------------------------
  registerConsentRoutes(app, db)
  registerSubscriptionRoutes(app,db,readSettings)
  registerTrackingRoutes(app, db)
  registerAnalyticsRoutes(app,db)
  registerMarketingRoutes(app, db, readSettings)

  // ----- Work orders (repairs) + customer units -----------------------------
  registerWorkOrderRoutes(app, db, readSettings)
  registerWarrantyRoutes(app,db,readSettings,id=>loadWorkOrder(db,id,readSettings(db).taxRate))

  // ----- Label templates + receipt layout (shared by every till) -------------
  app.get('/api/print-designs', (_req, res) => {
    const row = db.prepare("SELECT value FROM settings WHERE key = 'print_designs'").get() as { value: string } | undefined
    let saved: unknown = undefined
    try {
      saved = row ? JSON.parse(row.value) : undefined
    } catch {
      /* use defaults */
    }
    res.json(normaliseDesigns(saved))
  })
  app.put('/api/print-designs', (req, res) => {
    const clean = normaliseDesigns(req.body)
    db.prepare("INSERT INTO settings (key, value) VALUES ('print_designs', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(
      JSON.stringify(clean)
    )
    res.json(clean)
  })

  // ----- Feedback / enhancement requests (emailed to the developer) ------------
  registerFeedbackRoutes(app, db, readSettings)

  // ----- Held receipts (sales on hold until the customer comes to pay) ---------
  registerHeldRoutes(app, db)

  // ----- Returns / refunds (look up a receipt, a customer's receipts) -----------
  registerReturnRoutes(app, db)

  // ----- Sales -------------------------------------------------------------
  app.post('/api/sales', (req, res) => {
    const sale = createSale(db, req.body as SaleRequest)
    res.status(201).json(sale)
  })

  app.get('/api/sales', (req, res) => {
    const date = String(req.query.date ?? '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'date=YYYY-MM-DD is required')
    const rows = db
      .prepare(
        `SELECT s.id, s.created_at, s.till_name, s.total_cents, s.status, c.id AS cid,
                c.first_name, c.last_name, c.company, c.track_as_company,
                EXISTS (SELECT 1 FROM sale_items r WHERE r.sale_id = s.id AND r.kind = 'return') AS has_return
         FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
         WHERE date(s.created_at, 'localtime') = ? ORDER BY s.id DESC`
      )
      .all(date) as SaleListRow[]
    const list: SaleSummary[] = rows.map((r) => ({
      id: r.id,
      createdAt: sqliteToIso(r.created_at),
      tillName: r.till_name,
      totalCents: r.total_cents,
      customerName: rowCustomerName(r),
      status: r.status,
      hasReturn: r.has_return === 1
    }))
    res.json(list)
  })

  app.get('/api/sales/:id', (req, res) => {
    const sale = getSale(db, Number(req.params.id))
    if (!sale) throw new HttpError(404, 'Sale not found')
    res.json(sale)
  })

  // ----- Reports -----------------------------------------------------------
  app.get('/api/reports/daily', (req, res) => {
    const date = String(req.query.date ?? '')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, 'date=YYYY-MM-DD is required')
    const totals = db
      .prepare(
        `SELECT COUNT(*) AS n, COALESCE(SUM(total_cents),0) AS total, COALESCE(SUM(tax_cents),0) AS tax,
                COALESCE(SUM(change_cents),0) AS change,
                COALESCE(SUM(tax_exempt),0) AS exemptN, COALESCE(SUM(tax_exempt_cents),0) AS exemptCents
         FROM sales WHERE status = 'completed' AND date(created_at, 'localtime') = ?`
      )
      .get(date) as { n: number; total: number; tax: number; change: number; exemptN: number; exemptCents: number }
    const byMethod = db
      .prepare(
        `SELECT p.method, COALESCE(SUM(p.amount_cents),0) AS amount
         FROM payments p JOIN sales s ON s.id = p.sale_id
         WHERE s.status = 'completed' AND date(s.created_at, 'localtime') = ?
         GROUP BY p.method`
      )
      .all(date) as { method: string; amount: number }[]
    const amt = (m: string) => byMethod.find((r) => r.method === m)?.amount ?? 0
    const refunds = db
      .prepare(
        `SELECT COUNT(DISTINCT si.sale_id) AS n,
                COALESCE(SUM(-(si.line_total_cents + CASE WHEN s.tax_mode = 'added' THEN COALESCE(si.tax_cents, 0) ELSE 0 END)),0) AS cents
         FROM sale_items si JOIN sales s ON s.id = si.sale_id
         WHERE si.kind = 'return' AND s.status = 'completed' AND date(s.created_at, 'localtime') = ?`
      )
      .get(date) as { n: number; cents: number }
    const charges=(db.prepare("SELECT COALESCE(SUM(total_cents),0) AS n FROM sales WHERE status='completed' AND on_account=1 AND date(created_at,'localtime')=?").get(date) as {n:number}).n
    const accountPayments=db.prepare("SELECT method,SUM(amount_cents) AS n FROM account_payments WHERE date(created_at,'localtime')=? GROUP BY method").all(date) as {method:string;n:number}[]
    const accountAmt=(method:string)=>accountPayments.find(r=>r.method===method)?.n??0
    const accountTotal=accountPayments.reduce((n,r)=>n+r.n,0)
    const report: DailyReport = {
      salesTotalCents: totals.total,accountChargesCents: charges,accountPaymentsCents: accountTotal,
      date,
      saleCount: totals.n,
      totalCents: totals.total-charges+accountTotal,
      taxCents: totals.tax,
      cashCents: amt('cash') - totals.change+accountAmt('cash'), // net cash kept in the drawer
      cardCents: amt('card')+accountAmt('card'),
      checkCents: amt('check')+accountAmt('check'),
      taxExemptCount: totals.exemptN,
      taxExemptCents: totals.exemptCents,
      refundCount: refunds.n,
      refundCents: refunds.cents
    }
    res.json(report)
  })

  // ----- Errors ------------------------------------------------------------
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HeldError) return res.status(err.status).json({ error: err.message })
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message })
    if (err instanceof ValidationError) return res.status(400).json({ error: err.message })
    if (err instanceof ReturnError) return res.status(err.status).json({ error: err.message })
    const msg = err instanceof Error ? err.message : String(err)
    if (msg.includes('UNIQUE constraint failed: customers.customer_no'))
      return res.status(409).json({ error: 'That Customer ID is already used by another customer' })
    if (msg.includes('UNIQUE constraint failed')) return res.status(409).json({ error: 'Item No. or UPC already used by another item' })
    console.error('[server]', err)
    res.status(500).json({ error: msg })
  })

  return app
}

// ---------------------------------------------------------------------------
// Helpers

/** Today's date (YYYY-MM-DD) in the store's local time */
function localDate(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

interface SaleListRow {
  id: number
  created_at: string
  till_name: string
  total_cents: number
  cid: number | null
  first_name: string | null
  last_name: string | null
  company: string | null
  track_as_company: number | null
  status?: string
  has_return?: number
}

/** Customer display name from a sales ⟕ customers join row (null = no customer) */
function rowCustomerName(r: Pick<SaleListRow, 'cid' | 'first_name' | 'last_name' | 'company' | 'track_as_company'>) {
  if (r.cid === null || r.cid === undefined) return null
  return customerDisplayName({
    firstName: r.first_name,
    lastName: r.last_name,
    company: r.company,
    trackAsCompany: r.track_as_company === 1
  })
}

/** SQLite's datetime('now') gives "2026-11-04 23:17:49" in UTC -> "2026-11-04T23:17:49Z" */
function sqliteToIso(s: string): string {
  return s.replace(' ', 'T') + 'Z'
}

export function readSettings(db: DB): StoreSettings {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  let taxRates: TaxRate[] = []
  try {
    taxRates = map.tax_rates ? (JSON.parse(map.tax_rates) as TaxRate[]) : []
  } catch {
    /* rebuilt below */
  }
  if (!Array.isArray(taxRates) || taxRates.length === 0) taxRates = [{ id: 'tax1', name: 'Sales tax', rate: Number(map.tax_rate ?? 0.0725) }]
  const def = taxRates.find((t) => t.id === map.tax_rate_default) ?? taxRates[0]
  return {
    storeName: map.store_name ?? 'My Store',
    taxRate: def.rate,
    taxRates,
    defaultTaxRateId: def.id,
    receiptFooter: map.receipt_footer ?? '',
    storeAddress: map.store_address ?? '',
    kioskWelcome: map.kiosk_welcome ?? '',
    hasLogo: !!map.store_logo,
    feedbackEmail: map.feedback_email || DEFAULT_FEEDBACK_EMAIL
  }
}

/**
 * Create a sale. Prices and totals are always worked out HERE on the server
 * (never trusted from the till) so every till charges the same price.
 * Shelf prices are before tax; sales tax is added at checkout at the sale's tax rate (Settings → Taxes).
 */
export function createSale(db: DB, req: SaleRequest): Sale {
  return db.transaction(() => {
    if (!req || typeof req.requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(req.requestId))
      throw new HttpError(400, 'This till needs updating before checkout. Update all PCs to v0.3.22.')
    const requestHash = crypto.createHash('sha256').update(JSON.stringify(req)).digest('hex')
    const previous = db.prepare('SELECT sale_id, request_hash FROM checkout_requests WHERE request_id = ?').get(req.requestId) as
      { sale_id: number; request_hash: string } | undefined
    if (previous) {
      if (previous.request_hash !== requestHash) throw new HttpError(409, 'Checkout ID was reused for a different sale')
      return getSale(db, previous.sale_id)!
    }
    const warranty=req.workOrder?.mode==='repair' && (db.prepare('SELECT warranty_payer_id AS id FROM work_orders WHERE id=?').get(req.workOrder.id) as {id:number|null}|undefined)?.id
    if(req.workOrder?.mode==='credit'&&(db.prepare('SELECT warranty_payer_id FROM work_orders WHERE id=?').get(req.workOrder.id) as any)?.warranty_payer_id)throw new HttpError(400,'Remove warranty coverage before crediting this work order toward another purchase.')
    if(req.warrantyRevision&&!warranty)throw new HttpError(409,'Warranty coverage was removed. Reload the work order before checkout.')
    const sale = warranty ? createWarrantyCheckout(db,req) : createSaleOnce(db, req)
    db.prepare('INSERT INTO checkout_requests (request_id, request_hash, sale_id) VALUES (?, ?, ?)').run(req.requestId, requestHash, sale.id)
    return sale
  })()
}

interface InternalSaleContext {prep:PreparedWoSale;customerId:number;deferFinish:boolean;onCredit?:(cents:number)=>void}
function createWarrantyCheckout(db:DB,req:SaleRequest):Sale{
 const store=readSettings(db),tax=req.taxRateId?store.taxRates?.find(t=>t.id===req.taxRateId):store.taxRates?.find(t=>t.id===store.defaultTaxRateId)
 if(req.taxRateId&&!tax)throw new HttpError(400,'Choose a valid tax rate')
 const rate=tax?.rate??store.taxRate,prep=prepareWorkOrderSale(db,req.workOrder!.id,'repair',rate),wo=prep.wo,w=wo.warranty
 if(!w||!req.warrantyRevision||req.warrantyRevision!==wo.warrantyRevision)throw new HttpError(409,'Warranty details changed. Reload the work order and review both payer amounts before checkout.')
 if(wo.status!=='ready_pickup')throw new HttpError(400,'Warranty checkout requires Ready for Pickup')
 if(req.items.length||req.returns?.length||req.heldId)throw new HttpError(400,'Warranty work must be checked out separately from store items, returns and held sales')
 if(req.customerId!==wo.customerId)throw new HttpError(400,'Warranty checkout must keep the original equipment owner selected')
 const provider=getCustomer(db,w.payerId)
 if(!provider?.active||!provider.accountEnabled||provider.id===wo.customerId)throw new HttpError(400,'Choose an active manufacturer/vendor billing account enabled for account sales')
 for(const line of wo.lines)if((w.coverage[line.id]??0)>Math.round(line.qty*line.unitPriceCents))throw new HttpError(400,'Warranty coverage exceeds the current line amount')
 const providerLines=warrantySaleLines(prep.lines,wo,'provider'),customerLines=warrantySaleLines(prep.lines,wo,'customer')
 if(!providerLines.length)throw new HttpError(400,'Enter the manufacturer/vendor coverage amounts before warranty checkout')
 const prices=warrantyPrices(wo,rate,req.taxExempt===true)!
 if(prep.creditAvailableCents>0&&prices.customer.creditKeptCents>0)throw new HttpError(400,'The paid estimate fee exceeds the customer share. Resolve the unused customer deposit before warranty checkout; it will not be kept or charged to the provider automatically.')
 let credit=0
 const providerSale=createSaleOnce(db,{...req,customerId:provider.id,onAccount:true,taxExempt:w.providerExempt,payments:[]},{prep:{...prep,lines:providerLines,creditAvailableCents:0},customerId:provider.id,deferFinish:true})
 const customerSale=customerLines.length||prep.creditAvailableCents>0?createSaleOnce(db,req,{prep:{...prep,lines:customerLines},customerId:wo.customerId,deferFinish:true,onCredit:c=>{credit=c}}):null
 if(!customerSale&&(req.payments.length||req.onAccount))throw new HttpError(400,'The customer owes zero. Use Bill warranty provider without customer payment or account charge.')
 db.prepare("UPDATE account_invoices SET receivable_kind='warranty' WHERE sale_id=?").run(providerSale.id)
 db.prepare('INSERT INTO warranty_checkouts(work_order_id,request_id,customer_sale_id,provider_sale_id,vendor_id,payer_id,claim_reference) VALUES (?,?,?,?,?,?,?)').run(wo.id,req.requestId,customerSale?.id??null,providerSale.id,w.vendorId,provider.id,w.claimReference)
 finishWorkOrderSale(db,prep,customerSale?.id??providerSale.id,credit,req.tillName)
 db.prepare('INSERT INTO work_order_history(work_order_id,note,by_name) VALUES (?,?,?)').run(wo.id,`Warranty billed to ${w.vendorName}: receipt #${providerSale.id}; customer receipt ${customerSale?'#'+customerSale.id:'none (zero share)'}. Claim ${w.claimReference||'not provided'}.`,req.tillName)
 return getSale(db,customerSale?.id??providerSale.id)!
}
function createSaleOnce(db: DB, req: SaleRequest,context?:InternalSaleContext): Sale {
  if (!req || !Array.isArray(req.items)) throw new HttpError(400, 'Sale has no items')
  if (!Array.isArray(req.payments)) throw new HttpError(400, 'Sale has no payment')
  let saleAt: string | null
  try { saleAt = saleInstant(req.saleAt === undefined && req.heldId ? (db.prepare('SELECT sale_at FROM held_sales WHERE id=?').get(req.heldId) as {sale_at:string|null}|undefined)?.sale_at : req.saleAt) } catch (e) { throw new HttpError(400, (e as Error).message) }
  const tillName = String(req.tillName || 'Unknown till').slice(0, 60)
  // The tax rate for this sale: the one picked on the Sale screen, or the store's default
  const store = readSettings(db)
  const chosen = req.taxRateId ? store.taxRates?.find((t) => t.id === req.taxRateId) : undefined
  if (req.taxRateId && !chosen) throw new HttpError(400, 'That tax rate no longer exists. Pick another one.')
  const taxInfo = chosen ?? store.taxRates?.find((t) => t.id === store.defaultTaxRateId) ?? { id: 'tax1', name: 'Sales tax', rate: store.taxRate }
  const taxRate = taxInfo.rate

  // Paying for a work order (estimate fee, repair pick-up, or fee credited on a new purchase)
  let woSale: PreparedWoSale | null = context?.prep??null
  if (req.workOrder) {
    try {
      woSale = context?.prep??prepareWorkOrderSale(db, Number(req.workOrder.id), req.workOrder.mode, taxRate)
    } catch (e) {
      throw new HttpError(400, (e as Error).message)
    }
    if (req.customerId && Number(req.customerId) !== (context?.customerId??woSale.wo.customerId))
      throw new HttpError(400, `${woSale.wo.number} belongs to a different customer`)
    if (woSale.mode === 'credit' && req.items.length === 0)
      throw new HttpError(400, 'Add the new item(s) the estimate fee is being credited toward')
  }
  // Items coming back (refund / exchange)
  const returnReq = Array.isArray(req.returns) ? req.returns : []
  if (returnReq.length && woSale) throw new HttpError(400, 'Do returns on their own sale, not on a work order payment')
  if (req.items.length === 0 && !woSale && returnReq.length === 0) throw new HttpError(400, 'Sale has no items')
  const returns: PreparedReturns | null = returnReq.length ? prepareReturns(db, returnReq, taxRate) : null

  let customerId: number | null = context?.customerId??(woSale ? woSale.wo.customerId : null)
  let customer: ReturnType<typeof getCustomer> = null
  if (!woSale && req.customerId !== undefined && req.customerId !== null) customerId = Number(req.customerId)
  if (returns?.customerId) {
    // A return goes on the customer of the original receipt
    if (customerId !== null && customerId !== returns.customerId)
      throw new HttpError(400, 'The receipt being returned is for a different customer than the one on this sale')
    customerId = returns.customerId
  }
  if (customerId !== null) {
    customer = getCustomer(db, customerId)
    if (!customer) throw new HttpError(400, 'The selected customer no longer exists')
  }

  if(req.onAccount!==undefined&&typeof req.onAccount!=='boolean')throw new HttpError(400,'Invalid account charge flag')
  if(req.onAccount&&(!customer||!customer.active||!customer.accountEnabled))throw new HttpError(400,'Select an active customer approved for account sales')
  if(req.onAccount&&(req.payments.length||returnReq.length))throw new HttpError(400,'Charge the entire positive sale to account without other tenders or returns')

  // Tax exemption: only for a tax-exempt customer whose Farm Tax ID is on file and current
  const taxExempt = req.taxExempt === true
  if (taxExempt) {
    if (!customer || !customer.taxExempt) throw new HttpError(400, 'Only a tax-exempt customer can have a tax-exempt sale')
    if (!customer.taxExemptId) throw new HttpError(400, "The customer's Farm Tax ID is missing. Add it to the customer first.")
    if (taxExemptState(customer, localDate()).kind === 'expired')
      throw new HttpError(400, "The customer's Farm Tax ID has expired. Update it with their new card, or charge tax.")
  }

  const getActive = db.prepare('SELECT * FROM products WHERE id = ? AND active = 1')
  const serialsInSale = new Set<string>()
  const lines = req.items.map((it) => {
    const qty = Number(it.qty)
    if (!Number.isInteger(qty) || qty <= 0) throw new HttpError(400, 'Quantity must be a whole number above 0')
    const row = getActive.get(it.productId) as ProductRow | undefined
    if (!row) throw new HttpError(400, `Item ${it.productId} not found or inactive`)
    const p = toProduct(row)
    const serial = String(it.serial ?? '').trim()
    if (serial.length > 80) throw new HttpError(400, `${p.name}: serial number must be 80 characters or less`)
    if (p.useSerial && !serial) throw new HttpError(400, `${p.name}: enter the serial number before checkout`)
    if (serial && !customerId) throw new HttpError(400, `${p.name}: select a customer for this serialized sale`)
    if (serial && qty !== 1) throw new HttpError(400, `${p.name}: a serial-numbered item must be one per line`)
    if (serial) {
      const key = serial.replace(/[a-z]/g, (c) => c.toUpperCase())
      if (serialsInSale.has(key)) throw new HttpError(400, `Serial ${serial} is already on this sale`)
      serialsInSale.add(key)
      const sold = db.prepare(`SELECT si.id, si.sale_id, si.qty,
          COALESCE((SELECT SUM(-r.qty) FROM sale_items r JOIN sales rs ON rs.id = r.sale_id
            WHERE r.kind = 'return' AND r.return_of_item_id = si.id AND rs.status = 'completed'), 0) AS returned
        FROM sale_items si JOIN sales s ON s.id = si.sale_id
        WHERE si.kind = 'item' AND s.status = 'completed' AND UPPER(TRIM(si.serial)) = ?`).all(key) as
        { id: number; sale_id: number; qty: number; returned: number }[]
      for (const original of sold) {
        const comingBack = (returns?.lines ?? []).filter((r) => r.kind === 'return' && r.returnOfItemId === original.id).reduce((n,r) => n - r.qty, 0)
        if (original.qty > original.returned + comingBack)
          throw new HttpError(409, `Serial ${serial} was already sold on receipt #${original.sale_id}. Link its original receipt when returning it before resale.`)
      }
    }
    // Price changed at the till for this sale
    let unit = p.priceCents
    if (it.unitPriceCents !== undefined && it.unitPriceCents !== null) {
      const c = Number(it.unitPriceCents)
      if (!Number.isInteger(c) || c < 0 || c > MAX_PRICE_CENTS) throw new HttpError(400, `${p.name}: the price must be between $0.00 and $100,000.00`)
      unit = c
    }
    return {
      regularPriceCents: unit !== p.priceCents ? p.priceCents : null,
      productId: p.id,
      serial,
      manufacturer: p.manufacturer,
      name: p.name,
      unitPriceCents: unit,
      qty,
      lineTotalCents: unit * qty,
      taxable: p.taxable,
      department: p.department,
      tracksStock: p.type === 'inventory',
      kind: 'item' as 'item' | 'wo' | 'credit'
    }
  })

  // Work order lines: priced from the ticket; parts were already taken from stock when it was approved
  if (woSale)
    for (const l of woSale.lines)
      lines.push({
        productId: l.productId as number,
        serial: '',
        manufacturer: null,
        name: l.description,
        unitPriceCents: l.unitPriceCents,
        qty: l.qty,
        lineTotalCents: l.unitPriceCents * l.qty,
        taxable: l.taxable,
        department: l.department,
        tracksStock: false,
        kind: 'wo',
        regularPriceCents: null
      })

  // Tax is added on the taxable items at the sale's rate; none on exempt sales.
  // A paid estimate fee is credited last (never more than the sale total).
  const priced = priceWithFeeCredit(lines, taxRate, taxExempt, woSale?.creditAvailableCents ?? 0)
  const creditCents = priced.creditCents
  if (woSale && creditCents > 0) {
    const c = feeCreditLine(woSale.wo, creditCents)
    lines.push({
      productId: null as unknown as number,
      serial: '',
      manufacturer: null,
      name: c.description,
      unitPriceCents: c.unitPriceCents,
      qty: 1,
      lineTotalCents: c.unitPriceCents,
      taxable: false,
      department: c.department,
      tracksStock: false,
      kind: 'credit',
      regularPriceCents: null
    })
  }
  lines.forEach((l, i) => {
    l.unitPriceCents = priced.lines[i].unitPriceCents
    l.lineTotalCents = priced.lines[i].lineTotalCents
  })
  // Returned items (negative) are added on top of what's being bought
  // Returned lines are stored before tax (negative) with their tax alongside; fee-kept lines have no tax
  const retLines = returns?.lines ?? []
  const totalCents = priced.totalCents + retLines.reduce((s, l) => s + l.lineTotalCents + l.taxCents, 0)
  const taxCents = priced.taxCents + retLines.reduce((s, l) => s + l.taxCents, 0)
  const { taxExemptCents } = priced
  if(req.onAccount&&totalCents<=0)throw new HttpError(400,'Account charges must be positive')
  if (!req.onAccount && totalCents !== 0 && req.payments.length === 0) throw new HttpError(400, totalCents < 0 ? 'Choose how the refund is given' : 'Sale has no payment')

  const refund = totalCents < 0
  const payments: PaymentInput[] = req.payments.map((p) => {
    const amountCents = Number(p.amountCents)
    if (p.method !== 'cash' && p.method !== 'card' && p.method !== 'check') throw new HttpError(400, 'Unknown payment method')
    if (p.method === 'check' && !String(p.reference ?? '').trim()) throw new HttpError(400, 'Enter the check number')
    if (!Number.isInteger(amountCents) || amountCents === 0 || (refund ? amountCents > 0 : amountCents < 0))
      throw new HttpError(400, refund ? 'A refund is entered as money given back (a negative amount)' : 'Payment amount must be above 0')
    if (p.cardBrand !== undefined && (p.method !== 'card' || !Object.hasOwn(CARD_BRANDS, p.cardBrand))) throw new HttpError(400, 'Choose a valid card type for card payments only')
    return { method: p.method, amountCents, cardBrand: p.method === 'card' ? p.cardBrand ?? 'unknown' : undefined, reference: p.reference ? String(p.reference).slice(0, 60) : undefined }
  })
  if (new Set(payments.filter((p) => p.method === 'card').map((p) => p.cardBrand)).size > 1) throw new HttpError(400, 'Use one card type per transaction')
  const paid = payments.reduce((s, p) => s + p.amountCents, 0)
  let changeCents = 0
  if (refund) {
    if (paid !== totalCents) throw new HttpError(400, `The refund must be exactly $${(-totalCents / 100).toFixed(2)}`)
  } else if(!req.onAccount) {
    if (paid < totalCents) throw new HttpError(400, 'Payment is less than the sale total')
    changeCents = paid - totalCents
    const cashPaid = payments.filter((p) => p.method === 'cash').reduce((s, p) => s + p.amountCents, 0)
    if (changeCents > cashPaid) throw new HttpError(400, 'Card and check payments cannot be more than the amount owed (change is only given from cash)')
  }

  const id = db.transaction(() => {
    if(req.heldId)releaseHeldStock(db,Number(req.heldId))
    const info = db
      .prepare(
        `INSERT INTO sales (till_name, total_cents, tax_cents, change_cents, customer_id, tax_exempt, tax_exempt_id, tax_exempt_cents, work_order_id, no_receipt_return,
                            tax_mode, tax_rate, tax_rate_id, tax_rate_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'added', ?, ?, ?)`
      )
      .run(
        tillName,
        totalCents,
        taxCents,
        changeCents,
        customerId,
        taxExempt ? 1 : 0,
        taxExempt ? customer!.taxExemptId : null,
        taxExemptCents,
        woSale ? woSale.wo.id : null,
        returns?.noReceipt ? 1 : 0,
        taxRate,
        taxInfo.id,
        taxInfo.name
      )
    const saleId = Number(info.lastInsertRowid)
    db.prepare('UPDATE sales SET customer_address_snapshot=? WHERE id=?').run(customerMailingAddress(customer),saleId)
    db.prepare("UPDATE sales SET recorded_at=datetime('now'), date_overridden=?, created_at=COALESCE(?,created_at) WHERE id=?").run(saleAt ? 1 : 0, saleAt ? saleAt.slice(0,-1).replace('T',' ') : null, saleId)
    if(req.onAccount){db.prepare('UPDATE sales SET on_account=1 WHERE id=?').run(saleId);createAccountInvoice(db,saleId,customerId!)}
    const addItem = db.prepare(
      `INSERT INTO sale_items (sale_id, product_id, name, unit_price_cents, qty, line_total_cents, department, taxable, serial,
                               kind, return_of_item_id, return_of_sale_id, return_reason, restocked, tax_cents, regular_price_cents, stock_removed)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    const takeStock = db.prepare(`UPDATE products SET on_hand = on_hand - ? WHERE id = ?`)
    for (const l of lines) {
      addItem.run(saleId, l.productId, l.name, l.unitPriceCents, l.qty, l.lineTotalCents, l.department, l.taxable ? 1 : 0, l.serial || null,
        l.kind, null, null, null, 0, null, l.regularPriceCents ?? null, l.tracksStock ? l.qty : 0)
      // A serial-numbered item sold to a customer is saved as one of their units (for repairs later)
      if (l.serial && customerId && l.kind === 'item')
        addUnitFromSale(db, { customerId, saleId, serial: l.serial, name: l.name, department: l.department, manufacturer: l.manufacturer })
      if (l.tracksStock) takeStock.run(l.qty, l.productId) // on-hand quantity for inventory items
    }
    for (const r of retLines)
      addItem.run(saleId, r.productId, r.name, r.unitPriceCents, r.qty, r.lineTotalCents, r.department, r.taxable ? 1 : 0, r.serial || null,
        r.kind, r.returnOfItemId, r.returnOfSaleId, r.reason, r.restock ? 1 : 0, r.taxCents, null, null)
    db.prepare(`UPDATE sale_items SET alu_snapshot=CASE WHEN return_of_item_id IS NOT NULL THEN
      COALESCE((SELECT COALESCE(original.alu_snapshot,p.alu,'') FROM sale_items original LEFT JOIN products p ON p.id=original.product_id WHERE original.id=sale_items.return_of_item_id),'')
      ELSE COALESCE((SELECT alu FROM products WHERE id=sale_items.product_id),'') END WHERE sale_id=?`).run(saleId)
    finishReturns(db, retLines)
    const addPay = db.prepare('INSERT INTO payments (sale_id, method, amount_cents, reference, card_brand,card_type) VALUES (?, ?, ?, ?, ?,?)')
    for (const p of payments) {const type=p.cardBrand==='credit'||p.cardBrand==='debit'?p.cardBrand:null;addPay.run(saleId,p.method,p.amountCents,p.reference??null,type?null:p.cardBrand??null,type)}
    context?.onCredit?.(creditCents)
    if (woSale && !context?.deferFinish) finishWorkOrderSale(db, woSale, saleId, creditCents, tillName)
    if (req.heldId) completeHeld(db, Number(req.heldId), saleId)
    return saleId
  })()

  return getSale(db, id)!
}

export function getSale(db: DB, id: number): Sale | null {
  const s = db
    .prepare(
      `SELECT s.*, c.id AS cid, c.first_name, c.last_name, c.company, c.track_as_company
       FROM sales s LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ?`
    )
    .get(id) as
    | ({
        id: number
        created_at: string
        recorded_at: string | null
        date_overridden: number
        till_name: string
        total_cents: number
        status: string
        on_account: number
        tax_cents: number
        change_cents: number
        tax_exempt: number
        tax_exempt_id: string | null
        tax_exempt_cents: number
        work_order_id: number | null
        no_receipt_return: number
        tax_mode: 'added' | 'inclusive' | null
        tax_rate: number | null
        tax_rate_name: string | null
        customer_address_snapshot: string | null
      } & Pick<
        SaleListRow,
        'cid' | 'first_name' | 'last_name' | 'company' | 'track_as_company'
      >)
    | undefined
  if (!s) return null
  const items = db
    .prepare('SELECT si.*, p.sku AS product_sku,p.alu AS product_alu FROM sale_items si LEFT JOIN products p ON p.id = si.product_id WHERE si.sale_id = ? ORDER BY si.id')
    .all(id) as {
    product_sku: string | null
    product_alu: string | null
    alu_snapshot: string | null
    id: number
    tax_cents: number | null
    kind: 'item' | 'wo' | 'credit' | 'return' | 'feekept'
    return_of_sale_id: number | null
    return_reason: string | null
    restocked: number
    product_id: number | null
    name: string
    unit_price_cents: number
    qty: number
    line_total_cents: number
    serial: string | null
    regular_price_cents: number | null
  }[]
  const payments = db.prepare('SELECT * FROM payments WHERE sale_id = ? ORDER BY id').all(id) as {
    method: 'cash' | 'card' | 'check'
    amount_cents: number
    reference: string | null
    card_brand: CardBrand | null
    card_type: CardBrand | null
  }[]
  return {
    id: s.id,
    status: s.status,
    onAccount: s.on_account === 1,
    warrantyBilling:(()=>{const x=db.prepare('SELECT * FROM warranty_checkouts WHERE customer_sale_id=? OR provider_sale_id=?').get(id,id) as any;if(!x)return null;const original=loadWorkOrder(db,x.work_order_id,0)!;const provider=getCustomer(db,x.payer_id)!;return {providerSaleId:x.provider_sale_id,customerSaleId:x.customer_sale_id,providerName:customerDisplayName(provider),ownerName:original.customerName,claimReference:x.claim_reference,provider:id===x.provider_sale_id}})(),
    void: saleVoid(db,s.id),
    createdAt: sqliteToIso(s.created_at),
    recordedAt: sqliteToIso(s.recorded_at ?? s.created_at),
    dateOverridden: s.date_overridden === 1,
    tillName: s.till_name,
    totalCents: s.total_cents,
    taxCents: s.tax_cents,
    changeCents: s.change_cents,
    customerId: s.cid ?? null,
    customerName: rowCustomerName(s),
    customerAddress:s.customer_address_snapshot??customerMailingAddress(s.cid?getCustomer(db,s.cid):null),
    taxExempt: s.tax_exempt === 1,
    taxExemptId: s.tax_exempt_id,
    taxExemptCents: s.tax_exempt_cents,
    workOrderId: s.work_order_id ?? null,
    taxMode: s.tax_mode ?? 'inclusive',
    taxRate: s.tax_rate,
    taxRateName: s.tax_rate_name,
    refundCents: -items
      .filter((i) => i.kind === 'return')
      .reduce((n, i) => n + i.line_total_cents + (s.tax_mode === 'added' ? i.tax_cents ?? 0 : 0), 0),
    noReceiptReturn: s.no_receipt_return === 1,
    items: items.map((i) => ({
      id: i.id,
      kind: i.kind,
      returnOfSaleId: i.return_of_sale_id,
      returnReason: i.return_reason,
      restocked: i.restocked === 1,
      productId: i.product_id,
      sku: i.product_sku,
      alu: i.alu_snapshot===null?i.product_alu:(i.alu_snapshot||null),
      name: i.name,
      unitPriceCents: i.unit_price_cents,
      qty: i.qty,
      lineTotalCents: i.line_total_cents,
      serial: i.serial,
      regularPriceCents: i.regular_price_cents ?? null
    })),
    payments: payments.map((p) => ({ method: p.method, amountCents: p.amount_cents, cardBrand: p.card_type ?? p.card_brand ?? undefined, reference: p.reference ?? undefined }))
  }
}
