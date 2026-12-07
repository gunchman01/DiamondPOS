import type {TransactionHistoryPage,AccountPaymentDetail} from '../../shared/transactionHistory'
import type { CampaignAnalytics } from '../../shared/campaignAnalytics'
import type { MarketingConsentView, MarketingSubscriber } from '../../shared/marketingConsent'
import type { CustomerEquipment } from '../../shared/customerEquipment'
import type { EndOfDayReport, EndOfDayCloseout, EndOfDayCloseRequest } from '../../shared/endOfDay'
import type { BackupOverview, BackupSettings } from '../../shared/backups'
import type { CustomerAccount,AccountPaymentRequest } from '../../shared/accounts'
import type { ApprovalConfig } from '../../shared/approvals'
import type { SaleVoid, VoidReview, VoidRequest } from '../../shared/voids'
import type { ReportDefinition, ReportResult, SavedReport } from '../../shared/reports'
import type { Vendor, VendorInput, VendorDetail } from '../../shared/vendors'
import type { EquipmentMatch } from '../../shared/workorders'
import type { QbQueuePage } from '../../shared/quickbooks'
import type { OperationsStatus } from '../../shared/operations'
import type { ItemCostSummary, ItemReceipt, PostLineChoice, Receiving, ReceivingInput, ReceivingSummary } from '../../shared/receiving'
import type { DeleteResult } from '../../shared/deleting'
import type { ImportCustomer } from '../../shared/customerImport'
import type { HeldReceipt, HeldReceiptInput, HeldSummary } from '../../shared/held'
import type { PrintDesigns } from '../../shared/printDesigns'
import type { CustomerReceipt, ReturnableSale } from '../../shared/returns'
import type { Feedback, FeedbackInput } from '../../shared/feedback'
// Small HTTP client the UI uses to talk to the store server.
import type {
  DailyReport,
  Health,
  Product,
  ProductInput,
  Sale,
  SaleRequest,
  SaleSummary,
  StoreSettings,
  ImportSummary,
  Customer,
  CustomerDetail,
  CustomerInput,
  KioskInfo,
  KioskSession
} from '../../shared/types'
import type { ImportItem } from '../../shared/itemImport'
import type { QbConfig, QbDailySummary, QbExport, QbLogEntry, QbStatus } from '../../shared/quickbooks'
import type {
  Audience,
  AudienceOptions,
  AudienceResult,
  Campaign,
  CampaignInput,
  CampaignSend,
  SmtpSettings,
  SmtpSettingsView
} from '../../shared/marketing'
import type {
  CustomerUnit,
  CustomerUnitInput,
  WoLineInput,
  WoSettings,
  WoStatus,
  WoSummary,
  WorkOrder
} from '../../shared/workorders'

let baseUrl = ''
let apiKey = ''

/** Base URL of the store server, e.g. http://192.168.1.20:4580 */
export function serverBaseUrl(): string {
  return baseUrl
}

export function configureApi(url: string, key: string): void {
  baseUrl = url.replace(/\/+$/, '')
  apiKey = key
}

async function request<T>(method: string, path: string, body?: unknown, base = baseUrl, key = apiKey, timeoutMs = 8000): Promise<T> {
  let res: Response
  try {
    res = await fetch(base + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'X-Api-Key': key },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch {
    throw new Error('Cannot reach the store server. Check the network and that the server PC is running.')
  }
  let data: unknown
  try { data = await res.json() }
  catch { throw new Error('The store server reply was incomplete. Check / retry the original checkout to confirm its receipt.') }
  if (!res.ok) {
    const error = new Error((data as { error?: string }).error ?? `Server error ${res.status}`) as Error & { definite?: boolean;status?:number;code?:string }
    error.status=res.status
    if(typeof (data as {code?:unknown}).code==='string')error.code=(data as {code:string}).code
    error.definite = res.status >= 400 && res.status < 500
    throw error
  }
  return data as T
}

export const api = {
  customerEquipment: (id:number) => request<CustomerEquipment[]>('GET', `/api/customers/${id}/equipment`),
  endOfDay: (date:string,till:string|null) => request<EndOfDayReport>('GET', `/api/end-of-day?date=${encodeURIComponent(date)}${till?'&till='+encodeURIComponent(till):''}`),
  endOfDayTills: () => request<string[]>('GET','/api/end-of-day/tills'),
  endOfDayCloseouts: (date:string) => request<EndOfDayCloseout[]>('GET','/api/end-of-day/closeouts?date='+encodeURIComponent(date)),
  saveEndOfDay: (body:EndOfDayCloseRequest) => request<EndOfDayCloseout>('POST','/api/end-of-day/closeouts',body),
  backups: () => request<BackupOverview>('GET', '/api/backups', undefined, undefined, undefined, 60000),
  testBackupDestination:(copyDirectory:string)=>request<{directory:string|null}>('POST','/api/backups/test-destination',{copyDirectory},undefined,undefined,60000),
  saveBackupSettings: (settings: BackupSettings) => request<BackupOverview>('PUT', '/api/backups/settings', settings, undefined, undefined, 60000),
  runBackup: () => request<BackupOverview>('POST', '/api/backups/run', {}, undefined, undefined, 180000),
  accountSyncStatus: () => request<{kind:string;customerId:number;customerName:string;reference:string;status:string;error:string|null;date:string}[]>('GET','/api/accounts/sync-status'),
  accountBalances: (search='') => request<import('../../shared/accounts').AccountBalanceCustomer[]>('GET',`/api/accounts/balances?search=${encodeURIComponent(search)}`),
  customerAccount: (id:number) => request<CustomerAccount>('GET',`/api/customers/${id}/account`),
  receiveAccountPayment: (id:number,body:AccountPaymentRequest) => request<{paymentId:number;account:CustomerAccount}>('POST',`/api/customers/${id}/account-payments`,body),
  retryAccountSync: (customerId:number) => request<CustomerAccount>('POST','/api/accounts/retry',{customerId}),
  vendors: (search = '', includeInactive = false) => request<Vendor[]>('GET', `/api/vendors?search=${encodeURIComponent(search)}${includeInactive ? '&includeInactive=1' : ''}`),
  vendor: (id: number) => request<VendorDetail>('GET', `/api/vendors/${id}`),
  createVendor: (value: VendorInput) => request<Vendor>('POST', '/api/vendors', value),
  updateVendor: (id: number, value: VendorInput) => request<Vendor>('PUT', `/api/vendors/${id}`, value),
  equipmentBySerial: (serial: string) => request<EquipmentMatch[]>('GET', `/api/equipment/serial?serial=${encodeURIComponent(serial)}`),
  qbQueue: (query: string) => request<QbQueuePage>('GET', `/api/qb/queue?${query}`),
  qbQueueSelected: (saleIds: number[]) => request<{ queued: number }>('POST', '/api/qb/queue', { saleIds }),
  operationsStatus: () => request<OperationsStatus>('GET', '/api/operations/status'),
  health: () => request<Health>('GET', '/api/health'),
  /** Used by the setup screen before the till is configured */
  testConnection: (url: string, key: string) =>
    request<StoreSettings>('GET', '/api/settings', undefined, url.replace(/\/+$/, ''), key),

  getSettings: () => request<StoreSettings>('GET', '/api/settings'),
  saveSettings: (s: Partial<StoreSettings>) => request<StoreSettings>('PUT', '/api/settings', s),

  listProducts: (search = '', includeInactive = false) =>
    request<Product[]>(
      'GET',
      `/api/products?search=${encodeURIComponent(search)}${includeInactive ? '&includeInactive=1' : ''}`
    ),
  /** Every item including inactive ones, no limit (for Export to Excel) */
  listAllProducts: () => request<Product[]>('GET', '/api/products?includeInactive=1&all=1', undefined, undefined, undefined, 60000),
  product: (id:number) => request<Product>('GET',`/api/products/${id}`),
  lookupProduct: (code: string) => request<Product>('GET', `/api/products/lookup/${encodeURIComponent(code)}`),
  createProduct: (p: ProductInput) => request<Product>('POST', '/api/products', p),
  updateProduct: (id: number, p: ProductInput) => request<Product>('PUT', `/api/products/${id}`, p),
  importCustomers: (rows: ImportCustomer[], opts: { dryRun: boolean; updateExisting: boolean }) =>
    request<ImportSummary>('POST', '/api/customers/import', { rows, ...opts }, undefined, undefined, 120000),
  receivings: (search = '', status = '') =>
    request<ReceivingSummary[]>('GET', `/api/receivings?search=${encodeURIComponent(search)}&status=${status}`),
  receiving: (id: number) => request<Receiving>('GET', `/api/receivings/${id}`),
  createReceiving: (r: ReceivingInput) => request<Receiving>('POST', '/api/receivings', r),
  saveReceiving: (id: number, r: ReceivingInput) => request<Receiving>('PUT', `/api/receivings/${id}`, r),
  deleteReceiving: (id: number) => request<{ ok: boolean }>('DELETE', `/api/receivings/${id}`),
  postReceiving: (id: number, lines: PostLineChoice[]) => request<Receiving>('POST', `/api/receivings/${id}/post`, { lines }, undefined, undefined, 60000),
  itemCosts: (id:number) => request<ItemCostSummary>('GET',`/api/products/${id}/cost-summary`),
  itemReceipts: (productId: number) => request<ItemReceipt[]>('GET', `/api/products/${productId}/receivings`),
  deleteProducts: (ids: number[]) => request<DeleteResult>('POST', '/api/products/delete', { ids }, undefined, undefined, 120000),
  deleteCustomers: (ids: number[]) => request<DeleteResult>('POST', '/api/customers/delete', { ids }, undefined, undefined, 120000),
  allCustomers: () => request<Customer[]>('GET', '/api/customers/all', undefined, undefined, undefined, 60000),
  importProducts: (items: ImportItem[], opts: { dryRun: boolean; updateExisting: boolean }) =>
    request<ImportSummary>('POST', '/api/products/import', { items, ...opts }, undefined, undefined, 120000),

  listCustomers: (search = '', includeInactive = false, startsWith=false) =>
    request<Customer[]>(
      'GET',
      `/api/customers?search=${encodeURIComponent(search)}${includeInactive ? '&includeInactive=1' : ''}${startsWith?'&startsWith=1':''}`
    ),
  getCustomer: (id: number) => request<CustomerDetail>('GET', `/api/customers/${id}`),
  createCustomer: (c: CustomerInput) => request<Customer>('POST', '/api/customers', c),
  updateCustomer: (id: number, c: CustomerInput, preserveEmailConsent=false,preserveServiceTextConsent=false) => request<Customer>('PUT', `/api/customers/${id}`, {...c,preserveEmailConsent,preserveServiceTextConsent}),

  // Customer kiosk (iPad)
  listKiosks: () => request<KioskInfo[]>('GET', '/api/kiosks'),
  pairKiosk: (code: string, name: string, tillName: string) =>
    request<KioskInfo>('POST', '/api/kiosks/pair', { code, name, tillName }),
  updateKiosk: (id: number, changes: { name?: string; tillName?: string }) =>
    request<KioskInfo>('PUT', `/api/kiosks/${id}`, changes),
  removeKiosk: (id: number) => request<{ ok: boolean }>('POST', `/api/kiosks/${id}/remove`),
  setLogo: (dataUrl: string | null) => request<StoreSettings>('PUT', '/api/settings/logo', { dataUrl }),
  startKioskSession: async (tillName:string,customerId?:number):Promise<KioskSession> => {
    if(customerId!==undefined && !(await api.health()).kioskVerification)throw new Error('Update the Store Server to v0.3.66 or newer before validating customer information. No signup form was sent.')
    return request<KioskSession>('POST',customerId!==undefined?'/api/kiosk-sessions/verify':'/api/kiosk-sessions',{tillName,customerId})
  },
  getKioskSession: (id: string) => request<KioskSession>('GET', `/api/kiosk-sessions/${id}`),
  cancelKioskSession: (id: string) => request<{ ok: boolean }>('POST', `/api/kiosk-sessions/${id}/cancel`),

  // Work orders + customer units
  woGroup: (id:number,otherId:number,by:string) => request<WorkOrder>('POST',`/api/workorders/${id}/group`,{otherId,by}),
  woUngroup: (id:number,by:string) => request<WorkOrder>('POST',`/api/workorders/${id}/ungroup`,{by}),
  estimateResponses:()=>request<import('./EstimateResponseNotice').EstimateResponse[]>('GET','/api/workorders/responses'),
  markEstimateResponsesRead:(ids:string[])=>request('POST','/api/workorders/responses/read',{ids}),
  woMechanics: () => request<import('../../shared/workorders').Mechanic[]>('GET','/api/workorders/mechanics'),
  woAddMechanic: (name:string) => request('POST','/api/workorders/mechanics',{name}),
  woRemoveMechanic: (id:number) => request('POST',`/api/workorders/mechanics/${id}/remove`),
  woAssignMechanic: (id:number,mechanicId:number|null,by:string) => request<WorkOrder>('POST',`/api/workorders/${id}/mechanic`,{mechanicId,by}),
  mechanicDevices:()=>request<import('../../shared/mechanicMobile').MechanicDevice[]>('GET','/api/mechanic-devices'),
  mechanicPair:(mechanicId:number)=>request<import('../../shared/mechanicMobile').MechanicPairing>('POST','/api/mechanic-devices/pair',{mechanicId}),
  mechanicRevoke:(id:number)=>request<{ok:boolean}>('POST',`/api/mechanic-devices/${id}/revoke`,{}),
  repairIntakeSettings:()=>request<import('../../shared/repairIntake').IntakeSettings>('GET','/api/repair-intake/settings'),
  saveRepairIntakeSettings:(b:import('../../shared/repairIntake').IntakeSettings)=>request<import('../../shared/repairIntake').IntakeSettings>('PUT','/api/repair-intake/settings',b),
  staffIntake:(id:number)=>request<import('../../shared/repairIntake').StaffIntakeDraft>('GET',`/api/workorders/${id}/staff-intake`),
  saveStaffIntake:(id:number,b:{revision:string;answers:Record<string,string>;requestId:string;by:string})=>request<import('../../shared/workorders').WorkOrder>('POST',`/api/workorders/${id}/staff-intake`,b),
  startRepairIntake:(id:number,tillName:string)=>request<KioskSession>('POST',`/api/workorders/${id}/intake-kiosk`,{tillName}),
  woCancel:(id:number,reason:string,by:string,stockConfirmed=false)=>request<WorkOrder>('POST',`/api/workorders/${id}/cancel`,{reason,by,stockConfirmed}),
  woSettings: () => request<WoSettings>('GET', '/api/workorders/settings'),
  woSaveSettings: (st: Partial<WoSettings>) => request<WoSettings>('PUT', '/api/workorders/settings', st),
  units: (customerId: number) => request<CustomerUnit[]>('GET', `/api/customers/${customerId}/units`),
  addUnit: (customerId: number, u: Partial<CustomerUnitInput>) =>
    request<CustomerUnit>('POST', `/api/customers/${customerId}/units`, u),
  updateUnit: (id: number, u: Partial<CustomerUnitInput>) => request<CustomerUnit>('PUT', `/api/units/${id}`, u),
  woList: (status: string, search = '') =>
    request<WoSummary[]>('GET', `/api/workorders?status=${status}&search=${encodeURIComponent(search)}`),
  woCounts: () => request<Record<WoStatus, number>>('GET', '/api/workorders/counts'),
  warrantyReport: (from='',to='')=>request<import('../../shared/warranty').WarrantyReportRow[]>('GET',`/api/reports/warranty?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`),
  woWarranty:(id:number,b:{revision:string;vendorId:number|null;payerId:number|null;claimReference:string;coverage:Record<number,number>;by:string})=>request<WorkOrder>('POST',`/api/workorders/${id}/warranty`,b),
  wo: (id: number) => request<WorkOrder>('GET', `/api/workorders/${id}`),
  woCreate: (b: { customerId: number; unitId: number; problem: string; hoursIn: number | null; by: string; awaitingIntake?:boolean; noFee?: boolean; feeCents?: number; linkToId?:number }) =>
    request<WorkOrder>('POST', '/api/workorders', b),
  woUpdate: (id: number, b: Partial<Pick<WorkOrder, 'problem' | 'diagnosis' | 'workDone' | 'internalNotes' | 'hoursIn'>>&{expectedRepairNotes?:{diagnosis:string;workDone:string}}) =>
    request<WorkOrder>('PUT', `/api/workorders/${id}`, b),
  woBillEstimateFee:(id:number,by:string)=>request<WorkOrder>('POST',`/api/workorders/${id}/bill-estimate-fee`,{by}),
  woStatus: (id: number, status: WoStatus, by: string) => request<WorkOrder>('POST', `/api/workorders/${id}/status`, { status, by }),
  woAddLine: (id: number, l: Partial<WoLineInput>) => request<WorkOrder>('POST', `/api/workorders/${id}/lines`, l),
  woUpdateLine: (id: number, lineId: number, l: Partial<WoLineInput>) =>
    request<WorkOrder>('PUT', `/api/workorders/${id}/lines/${lineId}`, l),
  woRemoveLine: (id: number, lineId: number) => request<WorkOrder>('POST', `/api/workorders/${id}/lines/${lineId}/remove`),
  approvalConfig: () => request<ApprovalConfig>('GET','/api/workorders/approval/config'),
  saveApprovalConfig: (value:Partial<ApprovalConfig>&{key?:string}) => request<ApprovalConfig>('PUT','/api/workorders/approval/config',value),
  testApprovalConnection: () => request<ApprovalConfig>('POST','/api/workorders/approval/test'),
  syncApprovals: () => request<ApprovalConfig>('POST','/api/workorders/approval/sync'),
  woFollowUp: (id:number,note:string,days:number,by:string) => request<WorkOrder>('POST',`/api/workorders/${id}/follow-up`,{note,days,by}),
  woCancelEstimate: (id:number,by:string) => request<WorkOrder>('POST',`/api/workorders/${id}/cancel-estimate`,{by}),
  woTextSettings: () => request<{enabled:boolean;hasKey:boolean;callbackNumber:string}>('GET','/api/workorders/text-settings'),
  woSaveTextSettings: (s:{enabled:boolean;apiKey:string;callbackNumber:string;clearKey?:boolean}) => request<{enabled:boolean;hasKey:boolean;callbackNumber:string}>('PUT','/api/workorders/text-settings',s),
  woNotify: (id:number,body:{requestId:string;by:string;estimate:boolean;email:boolean;text:boolean;permission?:boolean}) => request<{workOrder:WorkOrder;results:Record<string,{status:string;detail:string}>}>('POST',`/api/workorders/${id}/notify`,body),
  woEmailPreview: (id: number, estimate=false) => request<{ subject: string; html: string; text: string; textPreview:string }>('GET', `/api/workorders/${id}/email-preview${estimate?'?estimate=1':''}`),
  woEmail: (id: number, by: string, estimate=false) => request<WorkOrder>('POST', `/api/workorders/${id}/email`, { by, estimate }),
  woPickupNotFixed: (id: number, by: string) => request<WorkOrder>('POST', `/api/workorders/${id}/pickup-not-fixed`, { by }),

  // Marketing mailers
  mkOptions: () => request<AudienceOptions>('GET', '/api/marketing/options'),
  mkAudience: (audience: Audience) => request<AudienceResult>('POST', '/api/marketing/audience', { audience }),
  marketingActivity: () => request<{enabled:boolean;lastSyncAt:string|null;error:string|null}>('GET','/api/marketing/activity'),
  syncMarketingActivity: () => request<{enabled:boolean;lastSyncAt:string|null;error:string|null}>('POST','/api/marketing/activity/sync'),
  replayMarketingActivity: () => request<{enabled:boolean;lastSyncAt:string|null;error:string|null}>('POST','/api/marketing/activity/replay'),
  campaignAnalytics: (id:number,days:number|null=30) => request<CampaignAnalytics>('GET',`/api/marketing/campaigns/${id}/analytics?days=${days??'all'}`),
  mkCampaigns: () => request<Campaign[]>('GET', '/api/marketing/campaigns'),
  mkCampaign: (id: number,includeFlyer=true) => request<Campaign>('GET', `/api/marketing/campaigns/${id}${includeFlyer?'':'?summary=1'}`),
  mkCreate: (c: CampaignInput) => request<Campaign>('POST', '/api/marketing/campaigns', c),
  mkUpdate: (id: number, c: CampaignInput) => request<Campaign>('PUT', `/api/marketing/campaigns/${id}`, c),
  mkCopy: (id: number) => request<Campaign>('POST', `/api/marketing/campaigns/${id}/copy`),
  mkRemove: (id: number) => request<{ ok: boolean }>('POST', `/api/marketing/campaigns/${id}/remove`),
  mkTest: (id: number, email: string) => request<{ ok: boolean }>('POST', `/api/marketing/campaigns/${id}/test`, { email }),
  mkSend: (id: number) => request<Campaign>('POST', `/api/marketing/campaigns/${id}/send`),
  mkCancel: (id: number) => request<Campaign>('POST', `/api/marketing/campaigns/${id}/cancel`),
  mkSends: (id: number) => request<CampaignSend[]>('GET', `/api/marketing/campaigns/${id}/sends`),
  requestMarketingSubscription: (customerId:number) => request<{queued:boolean;message:string}>('POST','/api/marketing/subscriptions/request',{customerId}),
  marketingSubscriptions: () => request<{worker:{lastRunAt:string|null;error:string|null};recent:{requestId:string;email:string;requestedAt:string;sentAt:string|null;status:string;error:string|null}[];confirmations:{email:string;confirmedAt:string;requestId:string}[]}>('GET','/api/marketing/subscriptions'),
  processMarketingSubscriptions: () => request<unknown>('POST','/api/marketing/subscriptions/process'),
  marketingConsent: () => request<MarketingConsentView>('GET', '/api/marketing/consent'),
  saveMarketingConsent: (body: {enabled:boolean;trackingEnabled?:boolean;url:string;apiKey:string}) => request<MarketingConsentView>('PUT', '/api/marketing/consent', body),
  marketingConsentKey: () => request<{apiKey:string}>('POST', '/api/marketing/consent/key'),
  replayMarketingConsent: () => request<MarketingConsentView>('POST', '/api/marketing/consent/replay'),
  syncMarketingConsent: () => request<MarketingConsentView>('POST', '/api/marketing/consent/sync'),
  exportMarketingConsent: () => request<MarketingSubscriber[]>('POST', '/api/marketing/consent/export'),
  mkSmtp: () => request<SmtpSettingsView>('GET', '/api/marketing/smtp'),
  mkSaveSmtp: (s: Partial<SmtpSettings>) => request<SmtpSettingsView>('PUT', '/api/marketing/smtp', s),
  mkSmtpTest: (email: string) => request<{ ok: boolean }>('POST', '/api/marketing/smtp/test', { email }),

  // QuickBooks Desktop sync
  qbStatus: () => request<QbStatus>('GET', '/api/qb/status'),
  qbSaveConfig: (c: Partial<QbConfig>) => request<QbStatus>('PUT', '/api/qb/config', c),
  qbRefreshLists: () => request<QbStatus>('POST', '/api/qb/refresh-lists'),
  qbNewPassword: () => request<QbStatus>('POST', '/api/qb/new-password'),
  qbConnectorFile: (via: 'direct' | 'bridge') =>
    request<{ fileName: string; xml: string }>('GET', `/api/qb/qwc?via=${via}`),
  qbPreview: (date: string) =>
    request<{ summaries: QbDailySummary[]; qbTaxRate: number | null }>('GET', `/api/qb/preview?date=${date}`),
  qbExports: () => request<QbExport[]>('GET', '/api/qb/exports'),
  qbRetry: (id: number) => request<QbExport[]>('POST', `/api/qb/exports/${id}/retry`),
  qbManualDone: (id: number) => request<QbExport[]>('POST', `/api/qb/exports/${id}/manual-done`),
  qbLog: () => request<QbLogEntry[]>('GET', '/api/qb/log'),

  createSale: (s: SaleRequest) => request<Sale>('POST', '/api/sales', s),
  getSale: (id: number) => request<Sale>('GET', `/api/sales/${id}`),
  transactionHistory: (query:string) => request<TransactionHistoryPage>('GET',`/api/transaction-history?${query}`),
  accountPaymentDetail: (id:number) => request<AccountPaymentDetail>('GET',`/api/transaction-history/account-payments/${id}`),
  listSales: (date: string) => request<SaleSummary[]>('GET', `/api/sales?date=${date}`),
  heldList: () => request<HeldSummary[]>('GET', '/api/held'),
  heldCount: () => request<number>('GET', '/api/held/count'),
  held: (id: number) => request<HeldReceipt>('GET', `/api/held/${id}`),
  holdSale: (h: HeldReceiptInput) => request<HeldReceipt>('POST', '/api/held', h),
  updateHeld: (id: number, h: HeldReceiptInput) => request<HeldReceipt>('PUT', `/api/held/${id}`, h),
  deleteHeld: (id: number) => request<{ ok: boolean }>('DELETE', `/api/held/${id}`),
  printDesigns: () => request<PrintDesigns>('GET', '/api/print-designs'),
  savePrintDesigns: (d: PrintDesigns) => request<PrintDesigns>('PUT', '/api/print-designs', d),
  feedbackList: () => request<Feedback[]>('GET', '/api/feedback'),
  sendFeedback: (f: FeedbackInput) => request<Feedback>('POST', '/api/feedback', f),
  resendFeedback: (id: number) => request<Feedback>('POST', `/api/feedback/${id}/resend`),
  returnable: (saleId: number) => request<ReturnableSale>('GET', `/api/sales/${saleId}/returnable`),
  customerReceipts: (customerId: number) => request<CustomerReceipt[]>('GET', `/api/customers/${customerId}/receipts`),
  voidReview: (id:number) => request<VoidReview>('GET', `/api/sales/${id}/void-review`),
  voidSale: (id:number, body:VoidRequest) => request<SaleVoid>('POST', `/api/sales/${id}/void`, body),
  qbVoids: () => request<SaleVoid[]>('GET','/api/qb/voids'),
  retryVoid: (id:number) => request<SaleVoid>('POST',`/api/qb/voids/${id}/retry`),
  runReport: (definition: ReportDefinition) => request<ReportResult>('POST', '/api/reports/run', definition),
  savedReports: () => request<SavedReport[]>('GET', '/api/reports/saved'),
  saveReport: (name: string, definition: ReportDefinition, id?: string) => request<SavedReport>(id ? 'PUT' : 'POST', `/api/reports/saved${id ? '/' + encodeURIComponent(id) : ''}`, {name,definition}),
  deleteReport: (id: string) => request<{ok:boolean}>('DELETE', `/api/reports/saved/${encodeURIComponent(id)}`),
  dailyReport: (date: string) => request<DailyReport>('GET', `/api/reports/daily?date=${date}`)
}
