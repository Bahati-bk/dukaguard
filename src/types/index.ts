// ============================================================================
// DukaGuard - Agricultural Input Authentication & Dealer Trust Platform
// Complete TypeScript Type Definitions
// ============================================================================

// ============ Enums / Union Types ============

/** Roles supported by the platform */
export type UserRole = 'farmer' | 'dealer' | 'brand' | 'regulator' | 'admin';

/** Product categories for agricultural inputs */
export type ProductCategory = 'seed' | 'fertilizer' | 'pesticide' | 'vet';

/** Methods used to verify a product */
export type VerificationMethod = 'cv_scan' | 'official_code' | 'composite';

/** Possible results when checking an official code */
export type OfficialCodeResult = 'valid' | 'invalid' | 'not_found' | 'n/a';

/** Types of product failure reported by users */
export type FailureType =
  | 'no_germination'
  | 'crop_failure'
  | 'livestock_illness'
  | 'ineffective_pesticide'
  | 'other';

/** Lifecycle statuses for a crowd-sourced report */
export type ReportStatus = 'open' | 'under_review' | 'confirmed' | 'dismissed';

/** Subscription tiers for brand accounts */
export type SubscriptionTier = 'free_pilot' | 'standard' | 'enterprise';

/** Supported UI languages */
export type Language = 'en' | 'lg';

// ============ Prisma Model Interfaces ============

export interface User {
  id: string;
  phoneNumber: string;
  role: UserRole;
  district: string | null;
  language: Language;
  createdAt: Date;
  dealer?: Dealer | null;
  brand?: Brand | null;
  verifications: Verification[];
  reports: Report[];
}

export interface Dealer {
  id: string;
  ownerUserId: string;
  shopName: string;
  latitude: number | null;
  longitude: number | null;
  district: string;
  createdAt: Date;
  owner: User;
  verifications: Verification[];
  reports: Report[];
  trustScore?: DealerTrustScore | null;
}

export interface Brand {
  id: string;
  name: string;
  contactUserId: string;
  subscriptionTier: SubscriptionTier;
  createdAt: Date;
  contactUser: User;
  products: Product[];
}

export interface Product {
  id: string;
  brandId: string | null;
  category: ProductCategory;
  productName: string;
  referenceImageUrls: string; // JSON array string
  officialCodeScheme: string | null;
  brand?: Brand | null;
  batches: ProductBatch[];
  verifications: Verification[];
  reports: Report[];
}

export interface ProductBatch {
  id: string;
  productId: string;
  batchCode: string;
  officialCodeVerified: boolean;
  manufacturedDate: Date | null;
  isRecalled: boolean;
  product: Product;
  verifications: Verification[];
  reports: Report[];
}

export interface Verification {
  id: string;
  userId: string;
  dealerId: string | null;
  productId: string | null;
  batchId: string | null;
  method: VerificationMethod;
  cvConfidenceScore: number | null;
  officialCodeResult: OfficialCodeResult | null;
  compositeScore: number | null;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  clientCreatedAt: Date | null;
  syncedAt: Date | null;
  createdAt: Date;
  user: User;
  dealer?: Dealer | null;
  product?: Product | null;
  batch?: ProductBatch | null;
}

export interface Report {
  id: string;
  userId: string;
  dealerId: string | null;
  productId: string | null;
  batchId: string | null;
  failureType: FailureType;
  description: string;
  imageUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  status: ReportStatus;
  createdAt: Date;
  user: User;
  dealer?: Dealer | null;
  product?: Product | null;
  batch?: ProductBatch | null;
}

export interface DealerTrustScore {
  id: string;
  dealerId: string;
  score: number;
  verificationPassRate: number;
  reportDensity: number;
  lastRecomputedAt: Date;
  contributingFactors: string; // JSON string
  dealer: Dealer;
}

export interface ModelVersion {
  id: string;
  versionTag: string;
  category: 'seed' | 'fertilizer';
  fileUrl: string | null;
  signatureHash: string | null;
  isActive: boolean;
  releasedAt: Date;
}

export interface UssdSession {
  id: string;
  phoneNumber: string;
  sessionId: string;
  batchCodeEntered: string | null;
  result: 'valid' | 'invalid' | 'not_found' | null;
  createdAt: Date;
}

// ============ Dashboard Types ============

/** A dealer with their trust score and report count for dashboard listing */
export interface DealerRiskItem {
  dealer: Pick<Dealer, 'id' | 'shopName' | 'district' | 'createdAt'>;
  trustScore: number;
  reportCount: number;
  district: string;
}

/** District-level aggregated data for the heatmap */
export interface DistrictHeatmapData {
  district: string;
  reportCount: number;
  verificationPassRate: number;
  avgTrustScore: number;
}

/** Severity levels for batch-level fraud alerts */
export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

/** A batch-level fraud alert for brand/regulator dashboards */
export interface BrandAlert {
  productName: string;
  batchCode: string;
  district: string;
  count: number;
  severity: AlertSeverity;
  date: Date;
  batchId: string;
  productId: string;
  failureType?: FailureType;
}

/** Recommended actions for risk queue items */
export type RecommendedAction =
  | 'immediate_investigation'
  | 'schedule_inspection'
  | 'issue_warning'
  | 'monitor_closely'
  | 'no_action';

/** A dealer risk item with priority ranking and recommended action */
export interface RiskQueueItem extends DealerRiskItem {
  priorityRank: number;
  recommendedAction: RecommendedAction;
}

// ============ Trust Score Contributing Factors ============

/** Breakdown of the composite score by method */
export interface CompositeBreakdown {
  cvScanAvg: number;
  officialCodePassRate: number;
  weightCvScan: number;
  weightOfficialCode: number;
}

/** Structured contributing factors stored as JSON in DealerTrustScore */
export interface TrustScoreContributingFactors {
  verificationPassRate: number;
  reportDensity: number;
  reportRecencyWeight: number;
  selfCheckCount: number;
  compositeBreakdown?: CompositeBreakdown;
}

// ============ API Request Types ============

// --- Auth ---

export interface PhoneLoginRequest {
  phoneNumber: string;
}

export interface PhoneLoginResponse {
  user: Pick<User, 'id' | 'phoneNumber' | 'role' | 'district' | 'language' | 'createdAt'>;
  isNewUser: boolean;
}

// --- Verification ---

export interface CreateVerificationRequest {
  dealerId?: string;
  productId?: string;
  batchId?: string;
  method: VerificationMethod;
  cvConfidenceScore?: number;
  officialCodeResult?: OfficialCodeResult;
  compositeScore?: number;
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
  clientCreatedAt?: string;
}

export interface CreateVerificationResponse {
  verification: Verification;
}

export interface GetVerificationsRequest {
  userId?: string;
  dealerId?: string;
  productId?: string;
  method?: VerificationMethod;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface GetVerificationsResponse {
  verifications: Verification[];
  total: number;
  page: number;
  limit: number;
}

// --- Reports ---

export interface CreateReportRequest {
  dealerId?: string;
  productId?: string;
  batchId?: string;
  failureType: FailureType;
  description?: string;
  imageUrl?: string;
  latitude?: number;
  longitude?: number;
}

export interface CreateReportResponse {
  report: Report;
}

export interface GetReportsRequest {
  status?: ReportStatus;
  failureType?: FailureType;
  dealerId?: string;
  productId?: string;
  district?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export interface GetReportsResponse {
  reports: Report[];
  total: number;
  page: number;
  limit: number;
}

export interface UpdateReportStatusRequest {
  status: ReportStatus;
}

export interface UpdateReportStatusResponse {
  report: Report;
}

// --- Dashboard ---

export interface GetDashboardRequest {
  district?: string;
  dateRange?: '7d' | '30d' | '90d';
}

export interface DashboardOverview {
  totalVerifications: number;
  totalReports: number;
  avgTrustScore: number;
  verificationTrend: { date: string; count: number }[];
  reportTrend: { date: string; count: number }[];
  categoryBreakdown: { category: ProductCategory; count: number }[];
}

export interface GetDealerRiskListRequest {
  district?: string;
  sortBy?: 'score_asc' | 'score_desc' | 'reports_desc';
  page?: number;
  limit?: number;
}

export interface GetDealerRiskListResponse {
  items: DealerRiskItem[];
  total: number;
  page: number;
  limit: number;
}

export interface GetDistrictHeatmapRequest {
  dateRange?: '7d' | '30d' | '90d';
}

export interface GetDistrictHeatmapResponse {
  districts: DistrictHeatmapData[];
}

export interface GetBrandAlertsRequest {
  brandId?: string;
  severity?: AlertSeverity;
  dateRange?: '7d' | '30d' | '90d';
  page?: number;
  limit?: number;
}

export interface GetBrandAlertsResponse {
  alerts: BrandAlert[];
  total: number;
  page: number;
  limit: number;
}

export interface GetRiskQueueRequest {
  minReports?: number;
  maxScore?: number;
  page?: number;
  limit?: number;
}

export interface GetRiskQueueResponse {
  queue: RiskQueueItem[];
  total: number;
  page: number;
  limit: number;
}

// --- Dealer ---

export interface GetDealerTrustScoreRequest {
  dealerId: string;
}

export interface GetDealerTrustScoreResponse {
  trustScore: DealerTrustScore;
  history?: { date: string; score: number }[];
}

export interface ListDealersRequest {
  district?: string;
  page?: number;
  limit?: number;
}

export interface ListDealersResponse {
  dealers: Dealer[];
  total: number;
  page: number;
  limit: number;
}

// --- Brand ---

export interface GetBrandProductsRequest {
  brandId: string;
  category?: ProductCategory;
  page?: number;
  limit?: number;
}

export interface GetBrandProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
}

// --- Model Version ---

export interface GetModelVersionsRequest {
  category?: 'seed' | 'fertilizer';
  activeOnly?: boolean;
}

export interface GetModelVersionsResponse {
  versions: ModelVersion[];
}

// --- USSD ---

export interface UssdCheckRequest {
  phoneNumber: string;
  sessionId: string;
  batchCode: string;
}

export interface UssdCheckResponse {
  result: 'valid' | 'invalid' | 'not_found';
  productName?: string;
  brandName?: string;
  isRecalled: boolean;
}

export interface GetUssdSessionsRequest {
  phoneNumber?: string;
  page?: number;
  limit?: number;
}

export interface GetUssdSessionsResponse {
  sessions: UssdSession[];
  total: number;
  page: number;
  limit: number;
}

// --- Products ---

export interface GetProductsRequest {
  category?: ProductCategory;
  brandId?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetProductsResponse {
  products: Product[];
  total: number;
  page: number;
  limit: number;
}

export interface GetProductBatchesRequest {
  productId: string;
  page?: number;
  limit?: number;
}

export interface GetProductBatchesResponse {
  batches: (ProductBatch & { productName: string; brandName?: string })[];
  total: number;
  page: number;
  limit: number;
}

// ============ Generic API Response Wrapper ============

export interface ApiSuccessResponse<T = unknown> {
  success: true;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T = unknown> = ApiSuccessResponse<T> | ApiErrorResponse;

// ============ Client-Side Display Types ============

/** Flat product info for cards and lists (no nested relations) */
export interface ProductDisplay {
  id: string;
  productName: string;
  category: ProductCategory;
  brandName: string | null;
  officialCodeScheme: string | null;
  totalBatches: number;
  totalVerifications: number;
  totalReports: number;
}

/** Flat verification info for lists */
export interface VerificationDisplay {
  id: string;
  method: VerificationMethod;
  score: number | null;
  result: OfficialCodeResult | null;
  productName: string | null;
  batchCode: string | null;
  dealerName: string | null;
  district: string | null;
  createdAt: string;
}

/** Flat report info for lists */
export interface ReportDisplay {
  id: string;
  failureType: FailureType;
  status: ReportStatus;
  description: string;
  productName: string | null;
  batchCode: string | null;
  dealerName: string | null;
  district: string | null;
  createdAt: string;
}

/** Dashboard KPI card data */
export interface KpiCard {
  label: string;
  value: number | string;
  change?: number; // percentage change
  trend?: 'up' | 'down' | 'neutral';
}
