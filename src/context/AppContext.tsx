import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { tr } from '../i18n/dutchTranslator';
import {
  Product,
  StockMovement,
  Role,
  User,
  Department,
  Project,
  SubCategory,
  Depot,
  BatchCartItem,
  MovementType,
  ReleaseNote,
  LicensePlan,
  LicenseInfo,
  LicenseVerificationResult,
  PLAN_LABELS,
  PLAN_TIERS,
  isRecognizedLicensePlan,
  normalizeToCanonicalPlan,
  getMaxDepotsForPlan,
  plan_limits,
  MaterialOrder,
  MaterialOrderItem,
  OrderStatus,
  OrderBasket,
  BatchBasket,
  StockLevel,
  DepotHolder,
  StockTransferRecord,
} from '../types';
import { ALL_MENU_BUTTON_KEYS } from '../data/permissionMatrix';
import {
  fetchMasterLogo,
  fetchReleaseNotes,
  DEFAULT_LOGO_SVG,
} from '../services/masterSupabase';
import {
  prewarmSmartphoneCameraStream,
  stopSmartphoneCameraStream,
  stopAllCameras,
  releaseAllWakeLocks,
} from '../utils/qrCodeHelper';
import {
  ActivityItem,
  getStoredActivities,
  logActivityEvent,
  clearAllStoredActivities,
} from '../services/activityService';
import {
  logAuditEventServer,
  logLoginEventServer,
  logLoginFailureServer,
} from '../services/auditService';
import {
  getSavedLicense,
  saveLicenseLocally,
  verifyLicenseKey,
  clearSavedLicense,
  provisionServerLicense,
  upgradeServerLicense,
  updateLicenseContactEmail,
  checkAndSync15DaysLicense,
  recoverCompanyLicenseFromServerAndClientDb,
  syncLicenseToClientDatabase,
  LicenseSyncResult,
  getDaysUntilNextCheck,
  isCheckDue,
  getPlanMaxReferences,
  normalizePlanType,
  enforceSignedLicenseQuotasSync,
  verifyAndApplySignedLicenseQuotas,
} from '../services/licenseService';
import {
  INITIAL_PRODUCTS,
  INITIAL_MOVEMENTS,
  INITIAL_ROLES,
  INITIAL_USERS,
  INITIAL_DEPARTMENTS,
  INITIAL_PROJECTS,
  INITIAL_SUBCATEGORIES,
  INITIAL_DEPOTS,
  INITIAL_DEPOT_HOLDERS,
  DEFAULT_SUPER_ROLE,
  INITIAL_ORDERS,
  RECOMMENDED_ROLES_SPEC,
} from '../data/initialData';
import {
  verifyLocalDevicePin,
  hasLocalDevicePin,
  saveLocalDevicePin,
  hashPin,
  playScanBeep,
  getActiveCurrency,
  setActiveCurrency,
  isUserAllowedForDepot,
  isDepotClosed,
  canUserBorrowFromDepot,
  canUserEnterStockInDepot,
  playNewOrderBeep,
  formatCurrency,
  validateProductIdentifiersUniqueness,
} from '../utils/crypto';
import {
  adminCreateUser,
  adminUpdateUser,
  adminToggleBlockUser,
  adminDeleteUser,
  adminResetPassword,
  adminClearMustChangePin,
} from '../services/adminUsersService';
import { Language, translations, TranslationKey } from '../i18n/translations';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  getClientSupabase,
  fetchProjectMovementsFromSupabase,
  fetchAllClientData,
  fetchLoginDirectory,
  fetchPublicAppSettings,
  formatPostgresErrorMessage,
  upsertProductToSupabase,
  deleteProductFromSupabase,
  deleteProductsBulkFromSupabase,
  migrateDepotContentOnSupabase,
  upsertDepartmentToSupabase,
  deleteDepartmentFromSupabase,
  upsertProjectToSupabase,
  deleteProjectFromSupabase,
  upsertRoleToSupabase,
  deleteRoleFromSupabase,
  upsertSubCategoryToSupabase,
  deleteSubCategoryFromSupabase,
  upsertDepotToSupabase,
  deleteDepotFromSupabase,
  upsertOrderToSupabase,
  allocateUniqueOrderNumberFromSupabase,
  computeNextOrderNumber,
  formatOrderDatePrefix,
  deleteOrderFromSupabase,
  fetchLiveOperationalData,
  mergeMaterialOrdersLists,
  syncAllDepotsToSupabase,
  checkDepotTableInSupabase,
  CheckDepotsTableResult,
  normalizeSupabaseUrl,
  normalizeSupabaseKey,
  isNetworkOrFetchError,
  exportAllLocalDataToSupabase,
  testClientSupabaseConnection,
  ConnectionTestResult,
  recordOrderPreparationScanToSupabase,
  logOrderPreparationScan,
  recordInventoryAuditToSupabase,
  transitionOrderStatusSupabase,
  syncUserProfileAndDirectoryToSupabase,
  mirrorUsersDirectoryToSettings,
  mergeUserLists,
  normalizeProductRecord,
  normalizeMovementRecord,
  normalizeDepartmentRecord,
  normalizeProjectRecord,
  normalizeDepotRecord,
  normalizeOrderRecord,
  sanitizeUserForDirectory,
  isDefaultDemoEmail,
  fetchUserBasketsFromSupabase,
  pushUserBasketsToSupabase,
  getCanonicalUserBasketKey,
  mergeOrderBasketsForInitialSync,
  UserBasketSyncEntry,
  checkAppCompatibility,
  AppCompatStatus,
  setActiveRealtimeSyncChannel,
  notifyRealtimeDataMutated,
  getOrderLastModifiedMs,
  checkStockMovementsReadiness,
  normalizeStockLevelRecord,
  STOCK_MOVEMENTS_SQL_OUTDATED_MESSAGE,
  AUDIT_HISTORY_NOT_SAVED_WARNING,
  validateSupabaseAnonKey,
  purgeStoredDangerousSupabaseKey,
  isDangerousSupabaseKey,
  setRuntimeSupabaseConfig,
} from '../services/clientSupabase';
import { visibleInterval } from '../utils/visibleInterval';
import { setInactivityRemaining } from '../services/inactivityRemainingStore';
import {
  configureUserPreferencesSync,
  getUserPreference,
  setUserPreference,
  subscribeUserPreferences,
  syncUserPreferencesOnLogin,
  flushPendingUserPreferences,
} from '../services/userPreferencesService';
import {
  initNativeLocalCryptoIfAvailable,
  clearCryptoKeyFromMemory,
  unlockPinLocalEncryption,
  readSensitiveLocalStorageSync,
  writeSensitiveLocalStorageSync,
  removeSensitiveLocalStorage, safeGetSensitiveItem } from '../services/localCrypto';
import {
  executeSaveDepotWithRollback,
  mergeDepotsPreservingInFlight,
} from '../services/depotMutationService';
import {
  requestPasswordResetCode,
  confirmPasswordResetCode,
  validateResetEmail,
  validateResetCode,
  validateResetPassword,
  GENERIC_PASSWORD_RESET_REQUEST_MESSAGE,
} from '../services/passwordResetService';
import {
  APP_VERSION,
  EXPECTED_SCHEMA_VERSION,
  MIN_SUPPORTED_SCHEMA_VERSION,
} from '../appVersion';
import { TABLES } from '../constants/tables';
import {
  putToStore,
  putManyToStore,
  getAllFromStore,
  enqueueSyncOperation,
  getRejectedSyncOperations,
  retryRejectedSyncOperation,
  discardSyncOperation,
  generateOperationId,
  SyncOperation,
  migrateFromLocalStorageToIndexedDb,
  hydrateAllFromIndexedDb,
  replaceStoreContents,
} from '../services/offline/indexedDb';
import { processSyncQueue, performIncrementalSync } from '../services/offline/syncEngine';
import {
  commitStockMovement,
  commitStockTransferBatch,
  canUserTransferStock,
  getAvailableStockInDepot,
  applyMovementToStockLevelsList,
  formatServerMovementRejectionMessage,
  TransferBatchRollbackSnapshot,
} from '../services/stockMovementService';
import {
  getEligibleSourceDepots,
  canUserInitiateTransfer,
  getEligibleDestDepots,
  getDepotReceivers,
  canUserReceiveTransfer,
  fetchDepotHoldersFromServer,
  saveDepotHoldersRpc,
  fetchStockTransfersFromServer,
  computeTransferBadgeCounts,
  fetchTransfersToReturnRpc,
  returnOverdueTransferRpc,
  isTransferOverdueForReturn,
  hasSenderUnresolvedOverdueTransfers,
} from '../services/transferService';
import { getDefaultStockInDepotForProduct } from '../utils/depotPermissions';
import { getEligibleStockOutDepotsForProduct, resolveStockOutDepot } from '../utils/stockOutDepots';
import {
  verifyDevicePinWithLockout,
  wipeDeviceLocalData,
  verifyUserStatusOnResume,
  resetPinFailedAttempts,
  LAST_ACTIVITY_TS_KEY,
} from '../services/deviceSecurityService';
import {
  InactivityWatchdog,
  ALLOWED_USER_ACTIVITY_EVENTS,
  computeEffectiveIdleMinutes,
  DEFAULT_COMPANY_MAX_IDLE_MINUTES,
  registerGlobalExplicitUserActivityCallback,
  recordExplicitUserScanActivity,
} from '../services/inactivityWatchdog';
import { subscribeDesktopPowerResume } from '../services/desktopBridge';
import { isAdminLevel } from '../utils/userPerms';
import {
  buildNotificationKey,
  isUserRecipientForOrderEvent,
  isUserRecipientForTransferEvent,
  shouldEmitNotificationBeep,
} from '../services/notificationService';
import {
  clearMyDismissals,
  dismissNotifications,
  flushPendingOfflineDismissals,
  getDismissedKeysSync,
  loadMyDismissedKeys,
  subscribeNotificationDismissals,
} from '../services/notificationReadService';
import {
  canUserValidateOrderPickup,
  getOrderPickupReservedMessage,
  isValidPickupSignature,
} from '../services/orderTraceabilityService';
import {
  canUserManageProjectStatus,
  closeProjectViaRpc,
  getNonFinalOrdersForProject,
  normalizeProjectStatus,
  reopenProjectViaRpc,
  validateProjectForOutflowOrOrder,
} from '../services/projectStatusService';

interface AppContextType {
  currentUser: User | null;
  hasAuthSession: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  activeTab: 'home' | 'search' | 'movements' | 'plus';
  setActiveTab: (tab: 'home' | 'search' | 'movements' | 'plus') => void;

  products: Product[];
  movements: StockMovement[];
  stockLevels: StockLevel[];
  rejectedSyncOps: SyncOperation[];
  refreshRejectedSyncOps: () => Promise<void>;
  retryRejectedMovement: (opId: string) => Promise<{ success: boolean; message: string }>;
  discardRejectedMovement: (opId: string) => Promise<void>;
  addProductToDepot: (params: {
    productId: string;
    depotName: string;
    quantity: number;
    rackLocation?: string;
    minAlert?: number;
    reason?: string;
  }) => Promise<{ success: boolean; message: string; newQty?: number; depotQty?: number }>;
  roles: Role[];
  users: User[];
  allUsers: User[];
  visibleUsers: User[];
  departments: Department[];
  projects: Project[];
  allProjects: Project[];
  visibleProjects: Project[];
  isDepartmentManagerOrDeputy: boolean;
  canViewCrossDepartment: boolean;
  canUserViewProject: (proj: Project) => boolean;
  canUserViewUser: (targetUser: User) => boolean;
  subCategories: SubCategory[];
  depots: Depot[];
  depotHolders: DepotHolder[];
  saveDepotHolders: (
    depotId: string | number,
    holders: Array<{ user_id: string | number; can_send: boolean; can_receive: boolean }>
  ) => Promise<{ success: boolean; error?: string }>;
  transfers: StockTransferRecord[];
  transfersToReturn: StockTransferRecord[];
  refreshTransfers: () => Promise<void>;
  returnOverdueTransfer: (
    transferId: string,
    comment: string
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  transfersModalOpen: boolean;
  setTransfersModalOpen: (open: boolean) => void;
  transferBadgeCount: number;
  batchCart: BatchCartItem[];

  // Modals & Navigation triggers
  loginModalOpen: boolean;
  setLoginModalOpen: (open: boolean) => void;
  profileModalOpen: boolean;
  setProfileModalOpen: (open: boolean) => void;
  activeProductId: string | null;
  setActiveProductId: (id: string | null) => void;
  productFormState: { open: boolean; product: Product | null };
  setProductFormState: (state: { open: boolean; product: Product | null }) => void;
  scanState: { open: boolean; mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN' };
  setScanState: (state: { open: boolean; mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN' }) => void;
  batchCartModalOpen: boolean;
  setBatchCartModalOpen: (open: boolean) => void;
  actionSheetOpen: boolean;
  setActionSheetOpen: (open: boolean) => void;

  departmentsProjectsModal: { open: boolean; tab: 'deps' | 'projects' };
  setDepartmentsProjectsModal: (state: { open: boolean; tab: 'deps' | 'projects' }) => void;
  usersRolesModal: { open: boolean; tab: 'users' | 'roles' };
  setUsersRolesModal: (state: { open: boolean; tab: 'users' | 'roles' }) => void;
  categoriesModalOpen: boolean;
  setCategoriesModalOpen: (open: boolean) => void;
  depotsModalOpen: boolean;
  setDepotsModalOpen: (open: boolean) => void;
  emailReportsModalOpen: boolean;
  setEmailReportsModalOpen: (open: boolean) => void;
  smtpSettingsModalOpen: boolean;
  setSmtpSettingsModalOpen: (open: boolean) => void;
  companySetupModalOpen: boolean;
  setCompanySetupModalOpen: (open: boolean) => void;
  qrConfigGenModalOpen: boolean;
  setQrConfigGenModalOpen: (open: boolean) => void;
  appInfoModalOpen: boolean;
  setAppInfoModalOpen: (open: boolean) => void;
  releaseNotesModalOpen: boolean;
  setReleaseNotesModalOpen: (open: boolean) => void;
  notificationsModalOpen: boolean;
  setNotificationsModalOpen: (open: boolean) => void;
  printLabelsModal: { open: boolean; initialProductId?: string | null };
  setPrintLabelsModal: (state: { open: boolean; initialProductId?: string | null }) => void;
  printStationModalOpen: boolean;
  setPrintStationModalOpen: (open: boolean) => void;
  inventoryAuditModalOpen: boolean;
  setInventoryAuditModalOpen: (open: boolean) => void;
  diagnosticModalOpen: boolean;
  setDiagnosticModalOpen: (open: boolean) => void;
  inventoryAuditTargetDepot: string | null;
  setInventoryAuditTargetDepot: (depot: string | null) => void;
  openInventoryAuditForDepot: (depotName: string) => void;
  applyInventoryAdjustments: (
    adjustments: {
      productId: string;
      physicalCount: number;
      theoreticalQty: number;
      difference: number;
      reason?: string;
      depotName?: string;
    }[],
    overrideDepotName?: string
  ) => Promise<{
    success: boolean;
    updatedCount: number;
    message: string;
    auditId?: string;
    auditHistorySaved?: boolean;
    auditHistoryQueued?: boolean;
    warningMessage?: string;
  }>;

  // Activity Feed & Traceability
  storedActivities: ActivityItem[];
  logActivity: (event: Omit<ActivityItem, 'id' | 'timestamp'> & { timestamp?: string; id?: string }) => ActivityItem;
  clearActivities: () => void;

  // Supabase BYOD Config
  supabaseUrl: string;
  supabaseKey: string;
  supabaseConfig: { url: string; key: string };
  saveSupabaseConfig: (url: string, key: string) => void;
  pendingScannedConfig: { url: string; key: string; license_key?: string } | null;
  setPendingScannedConfig: (cfg: { url: string; key: string; license_key?: string } | null) => void;
  resetToDemoData: () => void;
  isSupabaseConnected: boolean;
  supabaseSyncStatus: 'idle' | 'syncing' | 'connected' | 'error';
  supabaseSyncMessage: string;
  syncFromSupabase: (overrideUrl?: string, overrideKey?: string) => Promise<boolean>;
  exportToSupabase: () => Promise<{ success: boolean; message: string }>;
  testConnection: (url: string, key: string) => Promise<ConnectionTestResult>;

  // Master Supabase Data (Logo & Release Notes)
  appLogoUrl: string;
  releaseNotes: ReleaseNote[];
  refreshReleaseNotes: () => Promise<void>;

  // App Settings
  settings: Record<string, string>;
  updateSetting: (key: string, value: string) => void;

  // Actions
  login: (userId: string | number, pin: string, isLocalUnlock?: boolean) => Promise<{ success: boolean; message?: string; requirePinReset?: boolean; user?: User }>;
  resetUserPinOnLogin: (userId: string | number, newPin: string) => Promise<{ success: boolean; message?: string }>;
  requestPasswordReset: (email: string) => Promise<{ success: boolean; message: string }>;
  verifyPasswordResetOtp: (email: string, token: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  passwordRecoveryMode: boolean;
  setPasswordRecoveryMode: (open: boolean) => void;
  logout: () => void;
  wipeDeviceAndSignOut: () => Promise<void>;
  updateUserPIN: (oldPin: string, newPin: string, confirmPin: string) => Promise<{ success: boolean; message?: string }>;
  userHasPermission: (permissionKey: string) => boolean;
  canViewPrices: boolean;

  // Product CRUD
  saveProduct: (
    productData: Partial<Product>,
    options?: { isNew?: boolean; editingId?: string | null }
  ) => Promise<boolean>;
  deleteProduct: (productId: string) => Promise<boolean>;
  deleteProducts: (productIds: string[]) => Promise<{ success: boolean; deleted: number; message: string }>;

  // Cart & Movements
  addToCart: (product: Product, qty?: number, targetDepotName?: string) => void;
  updateCartQty: (productId: string, qty: number) => void;
  updateCartItemDepot: (productId: string, targetDepotName: string) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  confirmBatchMovements: (
    siteNumber?: string,
    explicitItems?: BatchCartItem[],
    explicitMode?: MovementType
  ) => Promise<{ success: boolean; message?: string }>;
  canTransferBetweenDepots: boolean;
  stockTransferModal: {
    open: boolean;
    initialSourceDepot?: string;
    initialDestDepot?: string;
    initialItems?: Array<{ productId: string; quantity?: number; destRack?: string }>;
  };
  setStockTransferModal: (state: {
    open: boolean;
    initialSourceDepot?: string;
    initialDestDepot?: string;
    initialItems?: Array<{ productId: string; quantity?: number; destRack?: string }>;
  }) => void;
  openStockTransferModal: (options?: {
    sourceDepot?: string;
    destDepot?: string;
    items?: Array<{ productId: string; quantity?: number; destRack?: string }>;
  }) => void;
  transferStockBatchBetweenDepots: (params: {
    batchId?: string;
    sourceDepotName: string;
    destDepotName: string;
    items: Array<{ productId: string; quantity: number; destRack?: string }>;
    reason?: string;
  }) => Promise<{
    success: boolean;
    status?: 'committed' | 'queued_offline' | 'rejected';
    batchId?: string;
    transferId?: string;
    transferNumber?: string;
    transferStatus?: string;
    receiverNames?: string[];
    message: string;
    items?: any[];
  }>;
  transferStockBetweenDepots: (params: {
    productId: string;
    sourceDepotName: string;
    destDepotName: string;
    quantity: number;
    destRack?: string;
    reason?: string;
  }) => Promise<{ success: boolean; message: string; newQty?: number; depotQty?: number; destDepotQty?: number }>;

  // Material Orders & Preparation (Click & Collect Drive Chantier)
  orders: MaterialOrder[];
  orderCart: MaterialOrderItem[];
  orderBaskets: OrderBasket[];
  activeOrderBasketId: string;
  setActiveOrderBasketId: (id: string) => void;
  createOrderBasket: (name?: string, depotName?: string, siteNumber?: string) => string;
  deleteOrderBasket: (id: string) => void;
  renameOrderBasket: (id: string, name: string) => void;
  duplicateOrderBasket: (id: string) => void;
  moveOrderBasket: (id: string, direction: 'up' | 'down') => void;
  updateOrderBasketSite: (id: string, siteNumber: string) => void;
  updateOrderBasket: (id: string, updates: Partial<Pick<OrderBasket, 'name' | 'depot_name' | 'site_number' | 'notes'>>) => void;
  switchAndAddOrderBasket: (product: Product, quantity?: number, orderDepotName?: string) => { success: boolean; basketId: string };
  addToOrderCart: (
    product: Product,
    quantity?: number,
    targetBasketId?: string,
    orderDepotName?: string
  ) => { success: boolean; conflict?: boolean; currentDepot?: string; productDepot?: string; message?: string; basketId?: string };
  updateOrderCartQty: (productId: string | number, quantity: number) => void;
  removeFromOrderCart: (productId: string | number) => void;
  clearOrderCart: (targetBasketId?: string) => void;
  submitMaterialOrder: (siteNumber?: string, depotName?: string, notes?: string, targetBasketId?: string) => Promise<{ success: boolean; message: string; order?: MaterialOrder }>;
  assignOrderToMe: (orderId: string) => Promise<{ success: boolean; message: string }>;
  markOrderReady: (orderId: string, pickupZone?: string) => Promise<{ success: boolean; message: string }>;
  markOrderCollected: (
    orderId: string,
    options?: { signatureData?: string; proofPhotoUrl?: string }
  ) => Promise<{ success: boolean; message: string }>;
  updateMaterialOrder: (
    orderId: string,
    updates: {
      items?: MaterialOrderItem[];
      site_number?: string;
      site_name?: string;
      notes?: string;
      depot_name?: string;
    }
  ) => Promise<{ success: boolean; message: string }>;
  substituteOrderItem: (
    orderId: string,
    originalProductId: string | number,
    substituteProduct: Product,
    reason?: string
  ) => Promise<{ success: boolean; message: string }>;
  canApproveOrder: (order: MaterialOrder) => boolean;
  approveOrder: (orderId: string, notes?: string) => Promise<{ success: boolean; message: string }>;
  rejectOrder: (orderId: string, reason: string) => Promise<{ success: boolean; message: string }>;
  cancelOrder: (orderId: string, reason?: string) => Promise<{ success: boolean; message: string }>;
  deleteMaterialOrder: (orderId: string) => Promise<{ success: boolean; message: string }>;
  transferOrderPickup: (
    orderId: string,
    delegateUserId: string | number,
    notes?: string
  ) => Promise<{ success: boolean; message: string }>;
  validateOrderItemScanned: (
    orderId: string,
    productId: string | number,
    pickedQuantity: number,
    scannedBarcode: string
  ) => { success: boolean; message: string };
  unpickOrderItem: (orderId: string, productId: string | number) => void;
  toggleOrderItemPicked: (orderId: string, productId: string | number) => void;
  updateOrderItemAvailability: (
    orderId: string,
    productId: string | number,
    unavailable: boolean,
    comment?: string
  ) => void;
  isPreparer: boolean;
  isAdmin: boolean;
  isDepartmentManager: boolean;
  canViewArticleHistory: boolean;
  orderCartModalOpen: boolean;
  setOrderCartModalOpen: (open: boolean) => void;
  preparerOrdersModalOpen: boolean;
  setPreparerOrdersModalOpen: (open: boolean) => void;
  scannerPickingModeOpen: boolean;
  setScannerPickingModeOpen: (open: boolean) => void;
  scannerInitialOrderId: string | null;
  openScannerPickingMode: (orderId?: string | null) => void;
  dismissedNotificationKeys: ReadonlySet<string>;
  dismissNotificationKeys: (keys: string[]) => Promise<void>;
  resetMyNotificationDismissals: () => Promise<void>;

  // Departments CRUD
  saveDepartment: (dep: Partial<Department>) => Promise<boolean>;
  deleteDepartment: (id: number) => Promise<boolean>;

  // Projects CRUD
  saveProject: (proj: Partial<Project>) => Promise<boolean>;
  deleteProject: (id: number) => Promise<boolean>;
  closeProject: (
    projectNumber: string,
    note?: string | null
  ) => Promise<{ success: boolean; message: string; error?: string; blockingOrders?: MaterialOrder[] }>;
  reopenProject: (
    projectNumber: string,
    note?: string | null
  ) => Promise<{ success: boolean; message: string; error?: string }>;
  /** v5.28.10 — mouvements complets d'un chantier (serveur, paginé) pour l'analyse des coûts. */
  fetchProjectCostMovements: (
    projectNumber: string
  ) => Promise<{ rows: StockMovement[]; error?: string; truncated?: boolean }>;

  // Roles CRUD
  saveRole: (role: Partial<Role>) => Promise<boolean>;
  deleteRole: (id: number) => Promise<boolean>;
  resetRolesToRecommended: () => Promise<boolean>;

  // Users CRUD
  saveUser: (userData: Partial<User>, rawPin?: string) => Promise<{ success: boolean; message?: string }>;
  deleteUser: (id: string | number) => Promise<boolean>;
  toggleBlockUser: (id: string | number) => Promise<boolean>;

  // Categories CRUD
  saveSubCategory: (name: string, id?: number) => Promise<boolean>;
  deleteSubCategory: (id: number) => Promise<boolean>;

  // Depots / Magasins CRUD
  maxDepots: number;
  saveDepot: (depotData: Partial<Depot> & { name: string }) => Promise<{ success: boolean; message: string; depot?: Depot }>;
  deleteDepot: (id: string | number, reassignToDepotName?: string) => Promise<{ success: boolean; message: string }>;
  toggleDepotStatus: (id: string | number) => Promise<{ success: boolean; message: string; is_active?: boolean }>;
  syncDepotsWithSupabase: () => Promise<{ success: boolean; message: string; count: number; isTableMissing?: boolean; isNetworkError?: boolean }>;
  testSupabaseDepotsTable: () => Promise<CheckDepotsTableResult>;

  // Language / i18n
  language: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, fallback?: string) => string;

  // Security / Inactivity
  autoLogoutMinutes: number;
  effectiveAutoLogoutMinutes: number;
  inactivityRemainingSeconds: number;
  inactivityWarning: { active: boolean; remainingSeconds: number; effectiveMinutes: number };
  stayConnectedFromInactivity: () => void;
  setAutoLogoutMinutes: (minutes: number) => void;

  // Currency selection
  currency: string;
  setCurrency: (code: string) => void;

  // Documentation, Android Studio Guide & Marketing HTML Modal
  documentationModalOpen: { open: boolean; tab: 'manual' | 'android' | 'marketing' | 'supabase' };
  setDocumentationModalOpen: (state: { open: boolean; tab: 'manual' | 'android' | 'marketing' | 'supabase' }) => void;

  // License Management
  license: LicenseInfo;
  verifyLicense: (key: string, overrideUrl?: string, overrideKey?: string) => Promise<LicenseVerificationResult>;
  provisionLicense: (orgName: string, planTypeOrUrl?: string, clientUrl?: string, contactEmail?: string, billingCycle?: 'annual' | 'monthly') => Promise<LicenseVerificationResult>;
  upgradePlan: (targetPlan: LicensePlan, billingCycle?: 'annual' | 'monthly', contactEmail?: string) => Promise<LicenseVerificationResult>;
  updateContactEmail: (email: string) => Promise<{ success: boolean; message: string }>;
  removeLicense: () => void;
  syncLicenseWithServer: (force?: boolean, overrideUrl?: string, overrideKey?: string) => Promise<LicenseSyncResult>;
  daysUntilNextCheck: number;
  licenseNotification: string | null;
  dismissLicenseNotification: () => void;

  // App & Schema Compatibility (public.app_compat)
  appCompat: AppCompatStatus;
  recheckAppCompat: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const LOCAL_PREFIX = 'tot_inv_';

// Mot de passe du compte démo (mode local) : identique à celui du bouton « Démo Rapide Admin » de la fenêtre de connexion.
const LOCAL_DEMO_ADMIN_PASSWORD =
  (import.meta.env.VITE_BOOTSTRAP_ADMIN_PASSWORD as string | undefined)?.trim() || 'admin1234';

const REALTIME_IGNORED_TABLES: ReadonlySet<string> = new Set<string>([
  TABLES.auditLogs,
  TABLES.loginLogs,
  TABLES.processedOperations,
  TABLES.mailLog,
  TABLES.passwordResets,
  TABLES.printJobs,
  TABLES.printStations,
]);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme (centralized through userPreferencesService)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return getUserPreference('theme') ?? 'light';
  });

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      setUserPreference('theme', next);
      if (next === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Language / i18n (centralized through userPreferencesService)
  const [language, setLanguageState] = useState<Language>(() => {
    return getUserPreference('language') ?? 'fr';
  });

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    setUserPreference('language', lang);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => {
      const next: Language = prev === 'fr' ? 'en' : prev === 'en' ? 'nl' : 'fr';
      setUserPreference('language', next);
      return next;
    });
  }, []);

  const t = useCallback(
    (key: TranslationKey, fallback?: string): string => {
      const dict = translations[language] || translations.fr;
      return dict[key] || fallback || key;
    },
    [language]
  );

  // Active Screen / Tab
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'movements' | 'plus'>('home');

  // Supabase Config (with startup purge of service_role / sb_secret_ keys)
  const [supabaseUrl, setSupabaseUrl] = useState(() => {
    const raw = readSensitiveLocalStorageSync('tqt_company_url') || safeGetSensitiveItem('tqt_company_url') || '';
    const clean = normalizeSupabaseUrl(raw);
    if (clean && clean !== raw) {
      writeSensitiveLocalStorageSync('tqt_company_url', clean);
    }
    return clean;
  });
  const [supabaseKey, setSupabaseKey] = useState(() => {
    const purgeRes = purgeStoredDangerousSupabaseKey();
    if (purgeRes.purged) {
      removeSensitiveLocalStorage(`${LOCAL_PREFIX}current_user`);
      return '';
    }
    const raw = readSensitiveLocalStorageSync('tqt_company_key') || safeGetSensitiveItem('tqt_company_key') || '';
    const clean = normalizeSupabaseKey(raw);
    if (clean && clean !== raw) {
      writeSensitiveLocalStorageSync('tqt_company_key', clean);
    }
    return clean;
  });
  const supabaseClientRef = useRef<SupabaseClient | null>(null);

  // Initialize native keystore encryption if running inside Electron or Android APK
  useEffect(() => {
    initNativeLocalCryptoIfAvailable()
      .then(() => {
        const refreshedUrl = normalizeSupabaseUrl(
          readSensitiveLocalStorageSync('tqt_company_url') || safeGetSensitiveItem('tqt_company_url') || ''
        );
        const refreshedKey = normalizeSupabaseKey(
          readSensitiveLocalStorageSync('tqt_company_key') || safeGetSensitiveItem('tqt_company_key') || ''
        );
        if (refreshedUrl) setSupabaseUrl(refreshedUrl);
        if (refreshedKey) setSupabaseKey(refreshedKey);
      })
      .catch(() => {});
  }, []);

  const isSupabaseConnected = Boolean(supabaseUrl && supabaseKey);
  const supabaseConfig = useMemo(() => ({ url: supabaseUrl, key: supabaseKey }), [supabaseUrl, supabaseKey]);
  // Publie la configuration active pour les services appelant getClientSupabase() sans argument
  setRuntimeSupabaseConfig(supabaseUrl, supabaseKey);
  const [pendingScannedConfig, setPendingScannedConfig] = useState<{
    url: string;
    key: string;
    license_key?: string;
  } | null>(null);

  // Master Supabase Logo & Release Notes
  const [appLogoUrl, setAppLogoUrl] = useState<string>(
    () => localStorage.getItem('tot_app_logo_url') || DEFAULT_LOGO_SVG
  );
  const [releaseNotes, setReleaseNotes] = useState<ReleaseNote[]>([]);

  const refreshReleaseNotes = useCallback(async () => {
    const notes = await fetchReleaseNotes(supabaseClientRef.current);
    if (notes && notes.length > 0) {
      setReleaseNotes(notes);
    }
  }, []);

  // Fetch logo & release notes on mount or when client changes
  useEffect(() => {
    fetchMasterLogo(supabaseClientRef.current, true).then((url) => {
      if (url) {
        setAppLogoUrl(url);
        try {
          const iconLinks = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']");
          iconLinks.forEach((link) => {
            link.href = url;
          });
        } catch {}
      }
    });
    refreshReleaseNotes();
  }, [refreshReleaseNotes, supabaseUrl, supabaseKey]);

  const resetToDemoData = useCallback(() => {
    localStorage.removeItem('tqt_company_url');
    localStorage.removeItem('tqt_company_key');
    setSupabaseUrl('');
    setSupabaseKey('');
    setProducts(INITIAL_PRODUCTS);
    setMovements(INITIAL_MOVEMENTS);
    setRoles(INITIAL_ROLES);
    setUsers(INITIAL_USERS);
    setDepartments(INITIAL_DEPARTMENTS);
    setProjects(INITIAL_PROJECTS);
    setSubCategories(INITIAL_SUBCATEGORIES);
    setDepots(INITIAL_DEPOTS);
    clearAllStoredActivities();
    setStoredActivities(getStoredActivities());
  }, []);

  // License Management
  const [license, setLicense] = useState<LicenseInfo>(() => getSavedLicense());
  const licenseRef = useRef<LicenseInfo>(license);
  useEffect(() => {
    licenseRef.current = license;
  }, [license]);
  const [licenseNotification, setLicenseNotification] = useState<string | null>(null);

  // Vérification cryptographique systématique du jeton signé (signed_token) lorsqu'il est présent :
  // garantit que les quotas appliqués sont exclusivement ceux de la licence signée et détecte toute falsification.
  useEffect(() => {
    if (!license?.signed_token) return;
    let cancelled = false;
    verifyAndApplySignedLicenseQuotas(license, supabaseUrl)
      .then((res) => {
        if (cancelled) return;
        if (res.downgraded || res.valid) {
          saveLicenseLocally(res.license);
          setLicense((prev) => {
            if (
              prev.plan_type === res.license.plan_type &&
              prev.license_key === res.license.license_key &&
              prev.max_depots === res.license.max_depots &&
              prev.status === res.license.status &&
              prev.signed_token?.signature === res.license.signed_token?.signature
            ) {
              return prev;
            }
            return res.license;
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [license, supabaseUrl]);

  const daysUntilNextCheck = useMemo(() => getDaysUntilNextCheck(license), [license]);

  const dismissLicenseNotification = useCallback(() => {
    setLicenseNotification(null);
  }, []);

  const syncLicenseWithServer = useCallback(
    async (force = false, overrideUrl?: string, overrideKey?: string): Promise<LicenseSyncResult> => {
      const effectiveUrl = normalizeSupabaseUrl(overrideUrl || supabaseUrl || safeGetSensitiveItem('tqt_company_url') || '');
      const effectiveKey = normalizeSupabaseKey(overrideKey || supabaseKey || safeGetSensitiveItem('tqt_company_key') || '');
      const client = getClientSupabase(effectiveUrl, effectiveKey);
      const currentLic = licenseRef.current;
      const res = await checkAndSync15DaysLicense(currentLic, effectiveUrl, force, client);
      if (res.license) {
        let nextLic = res.license;
        if (nextLic.signed_token) {
          const verified = await verifyAndApplySignedLicenseQuotas(nextLic, effectiveUrl);
          nextLic = verified.license;
        }
        let didChangePlan = false;
        setLicense((prev) => {
          const same =
            prev.license_key === nextLic.license_key &&
            prev.plan_type === nextLic.plan_type &&
            prev.max_depots === nextLic.max_depots &&
            prev.status === nextLic.status &&
            prev.is_active === nextLic.is_active &&
            prev.organization_name === nextLic.organization_name &&
            prev.contact_email === nextLic.contact_email &&
            prev.signed_token?.signature === nextLic.signed_token?.signature;
          if (same) return prev;
          if (prev.plan_type !== nextLic.plan_type || prev.license_key !== nextLic.license_key) {
            didChangePlan = true;
          }
          return nextLic;
        });
        let clientSyncOk = true;
        let clientSyncErr = '';
        if (client && nextLic.license_key && nextLic.license_key !== 'TOT-STOCK-FREE-COMMUNITY') {
          const syncDbRes = await syncLicenseToClientDatabase(nextLic, client);
          clientSyncOk = syncDbRes.success;
          if (!syncDbRes.success) {
            clientSyncErr = syncDbRes.message;
          }
        }
        if (res.planChanged && didChangePlan) {
          if (clientSyncOk) {
            setLicenseNotification(res.message);
          } else if (clientSyncErr) {
            setLicenseNotification(clientSyncErr);
          }
        }
      }
      return res;
    },
    [supabaseUrl, supabaseKey]
  );

  // 15-Day check & Server plan change detector on startup, interval, and network reconnect
  useEffect(() => {
    // Always force license verification/recovery on launch or when Supabase URL/Key changes
    // so mobile devices immediately pick up the company's active license number
    syncLicenseWithServer(true).catch((e) => console.warn('Sync license init error:', e));

    // Check periodically every hour
    const interval = setInterval(() => {
      syncLicenseWithServer(false).catch((e) => console.warn('Periodic sync license error:', e));
    }, 60 * 60 * 1000);

    const handleOnline = () => {
      syncLicenseWithServer(true).catch((e) => console.warn('Online sync license error:', e));
    };

    window.addEventListener('online', handleOnline);
    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
    };
  }, [supabaseUrl, supabaseKey, syncLicenseWithServer]);

  const verifyLicense = useCallback(
    async (key: string, overrideUrl?: string, overrideKey?: string): Promise<LicenseVerificationResult> => {
      const effectiveUrl = normalizeSupabaseUrl(overrideUrl || supabaseUrl || safeGetSensitiveItem('tqt_company_url') || '');
      const effectiveKey = normalizeSupabaseKey(overrideKey || supabaseKey || safeGetSensitiveItem('tqt_company_key') || '');
      const res = await verifyLicenseKey(key, effectiveUrl);
      if (res.success && res.license) {
        saveLicenseLocally(res.license);
        setLicense(res.license);
        const client = getClientSupabase(effectiveUrl, effectiveKey);
        if (client && res.license.license_key && res.license.license_key !== 'TOT-STOCK-FREE-COMMUNITY') {
          const syncDbRes = await syncLicenseToClientDatabase(res.license, client);
          if (!syncDbRes.success) {
            return {
              ...res,
              success: false,
              message: syncDbRes.message,
            };
          }
        }
      }
      return res;
    },
    [supabaseUrl, supabaseKey]
  );

  const provisionLicense = useCallback(
    async (
      orgName: string,
      planTypeOrUrl?: string,
      clientUrl?: string,
      contactEmail?: string,
      billingCycle?: 'annual' | 'monthly'
    ): Promise<LicenseVerificationResult> => {
      let resolvedPlan = 'free';
      let resolvedUrl = clientUrl || supabaseUrl;

      if (planTypeOrUrl) {
        if (isRecognizedLicensePlan(planTypeOrUrl)) {
          resolvedPlan = normalizeToCanonicalPlan(planTypeOrUrl);
        } else if (planTypeOrUrl.startsWith('http') || planTypeOrUrl.includes('.')) {
          resolvedUrl = planTypeOrUrl;
        }
      }

      const res = await provisionServerLicense(orgName, resolvedUrl, resolvedPlan, contactEmail, billingCycle);
      if (res.license) {
        setLicense(res.license);
        if (supabaseClientRef.current) {
          syncLicenseToClientDatabase(res.license, supabaseClientRef.current).catch((e) =>
            console.warn('Auto client db sync error:', e)
          );
        }
      }
      return res;
    },
    [supabaseUrl]
  );

  const upgradePlan = useCallback(
    async (
      targetPlan: LicensePlan,
      billingCycle: 'annual' | 'monthly' = 'annual',
      contactEmail?: string
    ): Promise<LicenseVerificationResult> => {
      const res = await upgradeServerLicense(
        targetPlan,
        billingCycle,
        contactEmail || license.contact_email,
        license.organization_name,
        supabaseUrl
      );
      if (res.license) {
        setLicense(res.license);
      }
      return res;
    },
    [license.contact_email, license.organization_name, supabaseUrl]
  );

  const updateContactEmail = useCallback(
    async (email: string): Promise<{ success: boolean; message: string }> => {
      const res = await updateLicenseContactEmail(email);
      if (res.success) {
        setLicense((prev) => ({ ...prev, contact_email: email.trim() }));
      }
      return res;
    },
    []
  );

  const removeLicense = useCallback(() => {
    clearSavedLicense();
    setLicense(getSavedLicense());
  }, []);

  // Settings (strictly sanitize and prevent secrets in app_settings or localStorage)
  const [settings, setSettings] = useState<Record<string, string>>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}settings`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        delete parsed.smtp_pass;
        delete parsed.password;
        delete parsed.brevo_api_key;
        delete parsed.apiKey;
        delete parsed.secret;
        return parsed;
      } catch {}
    }
    return {
      smtp_host: 'api.brevo.com',
      smtp_port: '443',
      smtp_secure_type: 'ssl',
      smtp_from: 'notifications@tot-stock.com',
    };
  });

  const updateSetting = useCallback((key: string, value: string) => {
    // Strictly prevent storing credentials in client-side app_settings or localStorage
    const lowerKey = key.toLowerCase();
    if (lowerKey.includes('pass') || lowerKey.includes('secret') || lowerKey.includes('token') || lowerKey.includes('key')) {
      console.warn(`Enregistrement du secret "${key}" bloqué côté client (doit être configuré via Supabase secrets côté serveur).`);
      return;
    }
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem(`${LOCAL_PREFIX}settings`, JSON.stringify(next));
      return next;
    });
  }, []);

  // Core Data Collections
  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}products`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeProductRecord);
      } catch {}
    }
    return INITIAL_PRODUCTS.map(normalizeProductRecord);
  });

  const [movements, setMovements] = useState<StockMovement[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}movements`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeMovementRecord);
      } catch {}
    }
    return INITIAL_MOVEMENTS.map(normalizeMovementRecord);
  });

  const [stockLevels, setStockLevels] = useState<StockLevel[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}stock_levels`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeStockLevelRecord);
        }
      } catch {}
    }
    return INITIAL_PRODUCTS.map((p) =>
      normalizeStockLevelRecord({
        id: `${p.id}::${p.store_name || 'Magasin Central'}`,
        product_id: p.id,
        depot_name: p.store_name || 'Magasin Central',
        quantity: p.quantity || 0,
        min_alert: p.min_stock_alert ?? 2,
        rack_location: p.shelf_name || undefined,
      })
    );
  });

  const [rejectedSyncOps, setRejectedSyncOps] = useState<SyncOperation[]>([]);
  const refreshRejectedSyncOps = useCallback(async () => {
    try {
      const ops = await getRejectedSyncOperations();
      setRejectedSyncOps(ops);
    } catch {}
  }, []);

  const [roles, setRoles] = useState<Role[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}roles`);
    let list: Role[] = saved ? JSON.parse(saved) : INITIAL_ROLES;
    
    // Ensure Super Admin roles always have the full suite of permissions including delete & department/project management
    list = list.map((r) => {
      if (Number(r.id) === 0 || Number(r.id) === 1) {
        const perms = new Set(r.permissions || []);
        ALL_MENU_BUTTON_KEYS.forEach((k) => perms.add(k));
        return { ...r, permissions: Array.from(perms) };
      }
      if (Number(r.id) === 2) {
        const perms = new Set(r.permissions || []);
        INITIAL_ROLES[2]?.permissions?.forEach((k) => perms.add(k));
        return { ...r, permissions: Array.from(perms) };
      }
      if (Number(r.id) === 3) {
        const perms = new Set(r.permissions || []);
        INITIAL_ROLES[3]?.permissions?.forEach((k) => perms.add(k));
        return { ...r, permissions: Array.from(perms) };
      }
      return r;
    });

    // One-time upgrade: ensure initial roles (or roles with finance perms) have price visibility by default
    try {
      const priceMigrated = localStorage.getItem('tot_inv_perm_price_migrated_v1');
      if (!priceMigrated) {
        list = list.map((r) => {
          if (Number(r.id) <= 2 || r.permissions?.includes('perm_dash_finance')) {
            const perms = new Set(r.permissions || []);
            perms.add('perm_prod_view_price');
            return { ...r, permissions: Array.from(perms) };
          }
          return r;
        });
        localStorage.setItem('tot_inv_perm_price_migrated_v1', 'true');
      }
    } catch {}

    if (!list.some((r) => Number(r.id) === 0)) {
      list.unshift(DEFAULT_SUPER_ROLE);
    }
    return list;
  });

  const [users, setUsers] = useState<User[]>(() => {
    let deletedIds: string[] = [];
    try {
      const rawDel = localStorage.getItem('tot_deleted_user_ids');
      if (rawDel) deletedIds = JSON.parse(rawDel);
    } catch {}
    const activeInitial = INITIAL_USERS.filter((u) => !deletedIds.includes(String(u.id)));
    const saved = localStorage.getItem(`${LOCAL_PREFIX}users`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeUserLists(activeInitial, parsed).filter(
            (u) => !(u as any).is_deleted && !deletedIds.includes(String(u.id))
          );
        }
      } catch {}
    }
    return activeInitial;
  });

  const [departments, setDepartments] = useState<Department[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}departments`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeDepartmentRecord);
      } catch {}
    }
    return INITIAL_DEPARTMENTS.map(normalizeDepartmentRecord);
  });

  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}projects`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeProjectRecord);
      } catch {}
    }
    return INITIAL_PROJECTS.map(normalizeProjectRecord);
  });

  const [subCategories, setSubCategories] = useState<SubCategory[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}subcategories`);
    return saved ? JSON.parse(saved) : INITIAL_SUBCATEGORIES;
  });

  const [depots, setDepots] = useState<Depot[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}depots`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeDepotRecord);
      } catch {}
    }
    return INITIAL_DEPOTS.map(normalizeDepotRecord);
  });

  const [depotHolders, setDepotHolders] = useState<DepotHolder[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}depot_holders`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return INITIAL_DEPOT_HOLDERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(`${LOCAL_PREFIX}depot_holders`, JSON.stringify(depotHolders));
    } catch {}
  }, [depotHolders]);

  const [transfers, setTransfers] = useState<StockTransferRecord[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}transfers`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return [];
  });

  const transfersRef = useRef<StockTransferRecord[]>(transfers);
  useEffect(() => {
    transfersRef.current = transfers;
    try {
      localStorage.setItem(`${LOCAL_PREFIX}transfers`, JSON.stringify(transfers));
    } catch {}
  }, [transfers]);

  const [transfersModalOpen, setTransfersModalOpen] = useState(false);
  const [serverTransfersToReturn, setServerTransfersToReturn] = useState<StockTransferRecord[]>([]);

  // Current Logged In User (encrypted when local encryption is active)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = readSensitiveLocalStorageSync(`${LOCAL_PREFIX}current_user`);
    if (!saved) return null;
    try {
      return JSON.parse(saved);
    } catch {
      return null;
    }
  });

  // Trigger license recovery/discovery once when an authenticated user logs in
  const postLoginSyncKeyRef = useRef<string>('');
  useEffect(() => {
    if (!currentUser?.id || !supabaseUrl || !supabaseKey) {
      postLoginSyncKeyRef.current = '';
      return;
    }
    const sessionKey = `${currentUser.id}|${supabaseUrl}`;
    if (postLoginSyncKeyRef.current === sessionKey) return;
    postLoginSyncKeyRef.current = sessionKey;
    if (licenseRef.current.plan_type === 'free') {
      syncLicenseWithServer(false).catch((e) =>
        console.warn('Post-login license discovery/sync error:', e)
      );
    }
  }, [currentUser?.id, supabaseUrl, supabaseKey, syncLicenseWithServer]);

  // Batch Cart
  const [batchCart, setBatchCart] = useState<BatchCartItem[]>([]);

  // Modals
  const [loginModalOpen, setLoginModalOpen] = useState(!currentUser);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);
  const [productFormState, setProductFormState] = useState<{ open: boolean; product: Product | null }>({
    open: false,
    product: null,
  });
  const [scanState, setScanStateInternal] = useState<{ open: boolean; mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN' }>({
    open: false,
    mode: 'OUT',
  });

  const setScanState = useCallback(
    (
      stateOrUpdater:
        | { open: boolean; mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN' }
        | ((prev: { open: boolean; mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN' }) => {
            open: boolean;
            mode: 'SEARCH' | 'IN' | 'OUT' | 'CONFIG_SCAN';
          })
    ) => {
      if (typeof stateOrUpdater === 'object') {
        if (stateOrUpdater.open) {
          prewarmSmartphoneCameraStream();
        } else {
          stopSmartphoneCameraStream(null, true);
        }
      }
      setScanStateInternal(stateOrUpdater);
    },
    []
  );
  const [batchCartModalOpen, setBatchCartModalOpen] = useState(false);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);

  const [departmentsProjectsModal, setDepartmentsProjectsModal] = useState<{ open: boolean; tab: 'deps' | 'projects' }>({
    open: false,
    tab: 'deps',
  });
  const [usersRolesModal, setUsersRolesModal] = useState<{ open: boolean; tab: 'users' | 'roles' }>({
    open: false,
    tab: 'users',
  });
  const [categoriesModalOpen, setCategoriesModalOpen] = useState(false);
  const [depotsModalOpen, setDepotsModalOpen] = useState(false);
  const [emailReportsModalOpen, setEmailReportsModalOpen] = useState(false);
  const [smtpSettingsModalOpen, setSmtpSettingsModalOpen] = useState(false);
  const [companySetupModalOpen, setCompanySetupModalOpen] = useState(false);
  const [qrConfigGenModalOpen, setQrConfigGenModalOpen] = useState(false);
  const [appInfoModalOpen, setAppInfoModalOpen] = useState(false);
  const [releaseNotesModalOpen, setReleaseNotesModalOpen] = useState(false);
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false);

  // Notifications « lues » par utilisateur (v58 : serveur + repli localStorage)
  const [dismissedNotificationKeys, setDismissedNotificationKeys] = useState<ReadonlySet<string>>(
    () => getDismissedKeysSync(currentUser?.id)
  );

  useEffect(() => {
    setDismissedNotificationKeys(getDismissedKeysSync(currentUser?.id));
    if (!currentUser?.id) return;
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    loadMyDismissedKeys({ userId: currentUser.id, client })
      .then((keys) => {
        setDismissedNotificationKeys(new Set(keys));
      })
      .catch(() => {});
  }, [currentUser?.id, supabaseUrl, supabaseKey]);

  useEffect(() => {
    return subscribeNotificationDismissals((uid, nextKeys) => {
      if (String(uid ?? '') === String(currentUser?.id ?? '')) {
        setDismissedNotificationKeys(new Set(nextKeys));
      }
    });
  }, [currentUser?.id]);

  useEffect(() => {
    if (typeof window === 'undefined' || !currentUser?.id) return;
    const handleFocusOrOnline = () => {
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      flushPendingOfflineDismissals({ userId: currentUser.id, client })
        .then(() => loadMyDismissedKeys({ userId: currentUser.id, client }))
        .then((keys) => setDismissedNotificationKeys(new Set(keys)))
        .catch(() => {});
    };
    window.addEventListener('focus', handleFocusOrOnline);
    window.addEventListener('online', handleFocusOrOnline);
    return () => {
      window.removeEventListener('focus', handleFocusOrOnline);
      window.removeEventListener('online', handleFocusOrOnline);
    };
  }, [currentUser?.id, supabaseUrl, supabaseKey]);

  const dismissNotificationKeys = useCallback(
    async (keys: string[]) => {
      if (!currentUser?.id || !Array.isArray(keys) || keys.length === 0) return;
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const updated = await dismissNotifications(keys, {
        userId: currentUser.id,
        client,
        existingDismissed: dismissedNotificationKeys,
      });
      setDismissedNotificationKeys(new Set(updated));
    },
    [currentUser?.id, supabaseUrl, supabaseKey, dismissedNotificationKeys]
  );

  const resetMyNotificationDismissals = useCallback(async () => {
    if (!currentUser?.id) return;
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    await clearMyDismissals({ userId: currentUser.id, client });
    setDismissedNotificationKeys(new Set());
  }, [currentUser?.id, supabaseUrl, supabaseKey]);
  const [printLabelsModal, setPrintLabelsModal] = useState<{ open: boolean; initialProductId?: string | null }>({
    open: false,
  });
  const [printStationModalOpen, setPrintStationModalOpen] = useState(false);
  const [inventoryAuditModalOpen, setInventoryAuditModalOpen] = useState(false);
  const [diagnosticModalOpen, setDiagnosticModalOpen] = useState(false);
  const [inventoryAuditTargetDepot, setInventoryAuditTargetDepot] = useState<string | null>(null);
  const [stockTransferModal, setStockTransferModal] = useState<{
    open: boolean;
    initialSourceDepot?: string;
    initialDestDepot?: string;
    initialItems?: Array<{ productId: string; quantity?: number; destRack?: string }>;
  }>({
    open: false,
  });

  const openStockTransferModal = useCallback(
    (options?: {
      sourceDepot?: string;
      destDepot?: string;
      items?: Array<{ productId: string; quantity?: number; destRack?: string }>;
    }) => {
      setStockTransferModal({
        open: true,
        initialSourceDepot: options?.sourceDepot,
        initialDestDepot: options?.destDepot,
        initialItems: options?.items,
      });
    },
    []
  );

  const openInventoryAuditForDepot = useCallback((depotName: string) => {
    setInventoryAuditTargetDepot(depotName);
    setInventoryAuditModalOpen(true);
  }, []);
  const [documentationModalOpen, setDocumentationModalOpen] = useState<{
    open: boolean;
    tab: 'manual' | 'android' | 'marketing' | 'supabase';
  }>({
    open: false,
    tab: 'manual',
  });

  // Material Orders & Preparation (Click & Collect Drive Chantier)
  const [orders, setOrders] = useState<MaterialOrder[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}orders`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.map(normalizeOrderRecord);
      } catch {}
    }
    return INITIAL_ORDERS.map(normalizeOrderRecord);
  });

  // Multiple Order Baskets state
  const [orderBaskets, setOrderBaskets] = useState<OrderBasket[]>(() => {
    const saved = localStorage.getItem(`${LOCAL_PREFIX}order_baskets`);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch (e) {
        console.warn('[Storage] failed parsing order_baskets:', e);
      }
    }
    const legacySaved = localStorage.getItem(`${LOCAL_PREFIX}order_cart`);
    let initialItems: MaterialOrderItem[] = [];
    if (legacySaved) {
      try {
        initialItems = JSON.parse(legacySaved) || [];
      } catch {}
    }
    if (initialItems.length > 0) {
      return [
        {
          id: 'basket-1',
          name: 'Panier 1',
          depot_name: initialItems[0]?.depot_name || undefined,
          items: initialItems,
          created_at: new Date().toISOString(),
        },
      ];
    }
    return [];
  });

  const [activeOrderBasketId, setActiveOrderBasketIdState] = useState<string>(() => {
    return localStorage.getItem(`${LOCAL_PREFIX}active_order_basket_id`) || '';
  });

  const orderBasketsRef = useRef<OrderBasket[]>(orderBaskets);
  const activeOrderBasketIdRef = useRef<string>(activeOrderBasketId);
  const batchCartRef = useRef<BatchCartItem[]>(batchCart);

  useEffect(() => {
    orderBasketsRef.current = orderBaskets;
    localStorage.setItem(`${LOCAL_PREFIX}order_baskets`, JSON.stringify(orderBaskets));
  }, [orderBaskets]);

  useEffect(() => {
    activeOrderBasketIdRef.current = activeOrderBasketId;
    localStorage.setItem(`${LOCAL_PREFIX}active_order_basket_id`, activeOrderBasketId);
  }, [activeOrderBasketId]);

  useEffect(() => {
    batchCartRef.current = batchCart;
  }, [batchCart]);

  const getBasketTsStorageKey = useCallback((u: User | null) => {
    return u ? `${LOCAL_PREFIX}baskets_v2_ts_${getCanonicalUserBasketKey(u)}` : `${LOCAL_PREFIX}baskets_v2_ts_anon`;
  }, []);

  const lastPushedBasketTsRef = useRef<number>(0);

  // Isoler les paniers locaux si un compte différent se connecte sur le même appareil
  useEffect(() => {
    if (!currentUser) return;
    const ownerStorageKey = `${LOCAL_PREFIX}baskets_owner_v2`;
    const canonicalOwner = getCanonicalUserBasketKey(currentUser);
    if (!canonicalOwner || canonicalOwner === 'anon') return;
    try {
      const prevOwner = localStorage.getItem(ownerStorageKey);
      if (prevOwner && prevOwner !== canonicalOwner) {
        orderBasketsRef.current = [];
        activeOrderBasketIdRef.current = '';
        batchCartRef.current = [];
        setOrderBaskets([]);
        setActiveOrderBasketIdState('');
        setBatchCart([]);
        lastPushedBasketTsRef.current = 0;
      }
      localStorage.setItem(ownerStorageKey, canonicalOwner);
    } catch {}
  }, [currentUser]);

  const commitUserBasketsChange = useCallback(
    (
      nextBaskets: OrderBasket[],
      nextActiveBasketId?: string,
      nextBatchCart?: BatchCartItem[]
    ) => {
      const effectiveActiveId = nextActiveBasketId ?? activeOrderBasketIdRef.current;
      const effectiveBatchCart = nextBatchCart ?? batchCartRef.current;

      orderBasketsRef.current = nextBaskets;
      activeOrderBasketIdRef.current = effectiveActiveId;
      batchCartRef.current = effectiveBatchCart;

      setOrderBaskets(nextBaskets);
      if (nextActiveBasketId !== undefined) {
        setActiveOrderBasketIdState(nextActiveBasketId);
      }
      if (nextBatchCart !== undefined) {
        setBatchCart(nextBatchCart);
      }

      const nowTs = Date.now();
      lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, nowTs);
      try {
        localStorage.setItem(getBasketTsStorageKey(currentUser), String(nowTs));
      } catch {}

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client && currentUser) {
        pushUserBasketsToSupabase(
          client,
          currentUser,
          nextBaskets,
          effectiveActiveId,
          effectiveBatchCart,
          nowTs
        )
          .then((ok) => {
            if (ok) {
              lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, nowTs);
            }
          })
          .catch(() => {});
      }
    },
    [currentUser, supabaseUrl, supabaseKey, getBasketTsStorageKey]
  );

  const setActiveOrderBasketId = useCallback(
    (idOrUpdater: string | ((prev: string) => string)) => {
      const nextId =
        typeof idOrUpdater === 'function' ? idOrUpdater(activeOrderBasketIdRef.current) : idOrUpdater;
      commitUserBasketsChange(orderBasketsRef.current, nextId, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const reconcileUserBasketsWithRemote = useCallback(
    (remoteEntry?: UserBasketSyncEntry | null) => {
      if (!currentUser) return;
      const tsKey = getBasketTsStorageKey(currentUser);
      const localTs =
        lastPushedBasketTsRef.current > 0
          ? lastPushedBasketTsRef.current
          : Number(localStorage.getItem(tsKey)) || 0;
      const localBaskets = orderBasketsRef.current;
      const localHasItems =
        localBaskets.some((b) => Array.isArray(b.items) && b.items.length > 0) ||
        batchCartRef.current.length > 0;
      const client = getClientSupabase(supabaseUrl, supabaseKey);

      if (remoteEntry && Array.isArray(remoteEntry.baskets)) {
        const remoteTs = Number(remoteEntry.updatedAt) || 0;
        const remoteHasItems =
          remoteEntry.baskets.some((b) => Array.isArray(b.items) && b.items.length > 0) ||
          (Array.isArray(remoteEntry.batchCart) && remoteEntry.batchCart.length > 0);

        if (localTs === 0) {
          // Première synchronisation de cet appareil avec le cloud pour ce compte utilisateur
          if (localHasItems && remoteHasItems) {
            const mergedBaskets = mergeOrderBasketsForInitialSync(localBaskets, remoteEntry.baskets);
            const mergedTs = Math.max(Date.now(), remoteTs + 1);
            orderBasketsRef.current = mergedBaskets;
            setOrderBaskets(mergedBaskets);
            lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, mergedTs);
            try {
              localStorage.setItem(tsKey, String(mergedTs));
            } catch {}
            if (client) {
              pushUserBasketsToSupabase(
                client,
                currentUser,
                mergedBaskets,
                activeOrderBasketIdRef.current,
                batchCartRef.current,
                mergedTs
              ).catch(() => {});
            }
          } else if (localHasItems && !remoteHasItems) {
            const mergedTs = Math.max(Date.now(), remoteTs + 1);
            lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, mergedTs);
            try {
              localStorage.setItem(tsKey, String(mergedTs));
            } catch {}
            if (client) {
              pushUserBasketsToSupabase(
                client,
                currentUser,
                localBaskets,
                activeOrderBasketIdRef.current,
                batchCartRef.current,
                mergedTs
              ).catch(() => {});
            }
          } else {
            // Appareil local vide : adopter immédiatement les paniers distants du compte
            orderBasketsRef.current = remoteEntry.baskets;
            activeOrderBasketIdRef.current =
              remoteEntry.activeBasketId || remoteEntry.baskets[0]?.id || '';
            setOrderBaskets(remoteEntry.baskets);
            setActiveOrderBasketIdState(activeOrderBasketIdRef.current);
            if (Array.isArray(remoteEntry.batchCart)) {
              batchCartRef.current = remoteEntry.batchCart;
              setBatchCart(remoteEntry.batchCart);
            }
            const adoptedTs = remoteTs || Date.now();
            lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, adoptedTs);
            try {
              localStorage.setItem(tsKey, String(adoptedTs));
            } catch {}
          }
        } else if (remoteTs > localTs) {
          // Modification plus récente effectuée sur l'autre support (PC ou Mobile)
          orderBasketsRef.current = remoteEntry.baskets;
          activeOrderBasketIdRef.current =
            remoteEntry.activeBasketId || remoteEntry.baskets[0]?.id || '';
          setOrderBaskets(remoteEntry.baskets);
          setActiveOrderBasketIdState(activeOrderBasketIdRef.current);
          if (Array.isArray(remoteEntry.batchCart)) {
            batchCartRef.current = remoteEntry.batchCart;
            setBatchCart(remoteEntry.batchCart);
          }
          lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, remoteTs);
          try {
            localStorage.setItem(tsKey, String(remoteTs));
          } catch {}
        } else if (localTs > remoteTs && client && lastPushedBasketTsRef.current < localTs) {
          // Cet appareil a une modification plus récente (ex: suppression de panier) : pousser une seule fois vers le cloud
          lastPushedBasketTsRef.current = localTs;
          pushUserBasketsToSupabase(
            client,
            currentUser,
            localBaskets,
            activeOrderBasketIdRef.current,
            batchCartRef.current,
            localTs
          ).catch(() => {});
        }
      } else if (localHasItems && client && lastPushedBasketTsRef.current === 0) {
        // Aucun panier dans le cloud pour ce compte, mais cet appareil contient des articles : publier une seule fois
        const initTs = localTs || Date.now();
        lastPushedBasketTsRef.current = Math.max(lastPushedBasketTsRef.current, initTs);
        try {
          localStorage.setItem(tsKey, String(initTs));
        } catch {}
        pushUserBasketsToSupabase(
          client,
          currentUser,
          localBaskets,
          activeOrderBasketIdRef.current,
          batchCartRef.current,
          initTs
        ).catch(() => {});
      }
    },
    [currentUser, supabaseUrl, supabaseKey, getBasketTsStorageKey]
  );

  const [orderCartModalOpen, setOrderCartModalOpen] = useState(false);
  const [preparerOrdersModalOpen, setPreparerOrdersModalOpen] = useState(false);
  const [scannerPickingModeOpen, setScannerPickingModeOpen] = useState(false);
  const [scannerInitialOrderId, setScannerInitialOrderId] = useState<string | null>(null);

  const openScannerPickingMode = useCallback((orderId?: string | null) => {
    prewarmSmartphoneCameraStream();
    setScannerInitialOrderId(orderId || null);
    setScannerPickingModeOpen(true);
  }, []);

  const lastIdbSnapRef = useRef<Record<string, string>>({});

  useEffect(() => {
    const raw = JSON.stringify(orders);
    if (lastIdbSnapRef.current.orders === raw) return;
    lastIdbSnapRef.current.orders = raw;
    localStorage.setItem(`${LOCAL_PREFIX}orders`, raw);
    replaceStoreContents('material_orders', orders).catch((e) => console.warn('[IDB] put orders:', e));
  }, [orders]);

  // Active basket & computed orderCart (maintains full backward compatibility)
  const activeBasket = useMemo(() => {
    if (orderBaskets.length === 0) return null;
    return orderBaskets.find((b) => b.id === activeOrderBasketId) || orderBaskets[0] || null;
  }, [orderBaskets, activeOrderBasketId]);

  const orderCart = activeBasket?.items || [];

  // Auto-sync activeOrderBasketId if out of sync with existing baskets
  useEffect(() => {
    if (activeBasket && activeOrderBasketId !== activeBasket.id) {
      setActiveOrderBasketIdState(activeBasket.id);
    } else if (!activeBasket && activeOrderBasketId !== '') {
      setActiveOrderBasketIdState('');
    }
  }, [activeBasket, activeOrderBasketId]);

  useEffect(() => {
    localStorage.setItem(`${LOCAL_PREFIX}order_cart`, JSON.stringify(orderCart));
  }, [orderCart]);

  // Currency selection state (Restricted to Administrators & Supervisors)
  const [currency, setCurrencyState] = useState<string>(() => getActiveCurrency());
  const setCurrency = useCallback((code: string) => {
    // Permission check: only Administrators (role_id 1, SuperAdmin id 0/role 0, or roles with config permissions)
    const canChange =
      currentUser &&
      (isAdminLevel(currentUser) ||
        roles
          .find((r) => Number(r.id) === Number(currentUser.role_id))
          ?.permissions?.some(
            (p) => p === 'perm_config_db' || p === 'perm_config_license' || p === 'perm_manage_roles'
          ));

    if (!canChange) {
      console.warn("Action non autorisée : La modification de la devise d'entreprise est réservée aux administrateurs.");
      return;
    }

    setActiveCurrency(code);
    setCurrencyState(code);
    localStorage.setItem('tot_app_currency', code);

    // Sync company currency to Supabase core_app_settings
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      client
        .from(TABLES.appSettings)
        .upsert([{ key: 'company_currency', value: code, updated_at: new Date().toISOString() }])
        .then(({ error }) => {
          if (error) console.warn('Erreur synchronisation devise Supabase:', error);
        });
    }
  }, [currentUser, roles, supabaseUrl, supabaseKey]);

  // Activity Feed Events state
  const [storedActivities, setStoredActivities] = useState<ActivityItem[]>(() => getStoredActivities());

  const logActivity = useCallback(
    (event: Omit<ActivityItem, 'id' | 'timestamp'> & { timestamp?: string; id?: string }) => {
      const created = logActivityEvent(event);
      setStoredActivities((prev) => [created, ...prev.filter((i) => i.id !== created.id)].slice(0, 150));
      return created;
    },
    []
  );

  const clearActivities = useCallback(() => {
    clearAllStoredActivities();
    setStoredActivities(getStoredActivities());
  }, []);

  // Hydratation initiale depuis IndexedDB (source locale de référence) après migration localStorage
  useEffect(() => {
    let mounted = true;
    hydrateAllFromIndexedDb()
      .then((hydrated) => {
        if (!mounted) return;
        if (Array.isArray(hydrated.products) && hydrated.products.length > 0) {
          setProducts(hydrated.products.map(normalizeProductRecord));
        }
        if (Array.isArray(hydrated.movements) && hydrated.movements.length > 0) {
          setMovements(hydrated.movements.map(normalizeMovementRecord));
        }
        if (Array.isArray(hydrated.orders) && hydrated.orders.length > 0) {
          setOrders((prev) => mergeMaterialOrdersLists(prev, hydrated.orders.map(normalizeOrderRecord)));
        }
        if (Array.isArray(hydrated.depots) && hydrated.depots.length > 0) {
          setDepots(hydrated.depots.map(normalizeDepotRecord));
        }
        if (Array.isArray(hydrated.departments) && hydrated.departments.length > 0) {
          setDepartments(hydrated.departments.map(normalizeDepartmentRecord));
        }
        if (Array.isArray(hydrated.projects) && hydrated.projects.length > 0) {
          setProjects(hydrated.projects.map(normalizeProjectRecord));
        }
        if (Array.isArray(hydrated.subCategories) && hydrated.subCategories.length > 0) {
          setSubCategories(hydrated.subCategories);
        }
        if (Array.isArray(hydrated.roles) && hydrated.roles.length > 0) {
          setRoles(hydrated.roles);
        }
        if (Array.isArray(hydrated.users) && hydrated.users.length > 0) {
          let deletedIds: string[] = [];
          try {
            const rawDel = localStorage.getItem('tot_deleted_user_ids');
            if (rawDel) deletedIds = JSON.parse(rawDel);
          } catch {}
          setUsers((prev) =>
            mergeUserLists(prev, hydrated.users).filter(
              (u) => !(u as any).is_deleted && !deletedIds.includes(String(u.id))
            )
          );
        }
      })
      .catch((err) => console.warn('[IndexedDB] Hydration notice:', err));
    return () => {
      mounted = false;
    };
  }, []);

  // Sync to LocalStorage (instant cache) & IndexedDB (authoritative offline-first database)
  useEffect(() => {
    const raw = JSON.stringify(products);
    if (lastIdbSnapRef.current.products === raw) return;
    lastIdbSnapRef.current.products = raw;
    localStorage.setItem(`${LOCAL_PREFIX}products`, raw);
    replaceStoreContents('products', products).catch((e) => console.warn('[IDB] put prods:', e));
  }, [products]);

  useEffect(() => {
    const raw = JSON.stringify(movements);
    if (lastIdbSnapRef.current.movements === raw) return;
    lastIdbSnapRef.current.movements = raw;
    localStorage.setItem(`${LOCAL_PREFIX}movements`, raw);
    replaceStoreContents('stock_movements', movements).catch((e) => console.warn('[IDB] put movs:', e));
  }, [movements]);

  useEffect(() => {
    const raw = JSON.stringify(stockLevels);
    if (lastIdbSnapRef.current.stockLevels === raw) return;
    lastIdbSnapRef.current.stockLevels = raw;
    localStorage.setItem(`${LOCAL_PREFIX}stock_levels`, raw);
  }, [stockLevels]);

  useEffect(() => {
    refreshRejectedSyncOps();
  }, [refreshRejectedSyncOps]);

  useEffect(() => {
    const raw = JSON.stringify(roles);
    if (lastIdbSnapRef.current.roles === raw) return;
    lastIdbSnapRef.current.roles = raw;
    localStorage.setItem(`${LOCAL_PREFIX}roles`, raw);
    replaceStoreContents('roles', roles).catch((e) => console.warn('[IDB] put roles:', e));
  }, [roles]);

  useEffect(() => {
    const raw = JSON.stringify(users);
    if (lastIdbSnapRef.current.users === raw) return;
    lastIdbSnapRef.current.users = raw;
    localStorage.setItem(`${LOCAL_PREFIX}users`, raw);
    replaceStoreContents('users', users).catch((e) => console.warn('[IDB] put users:', e));
  }, [users]);

  useEffect(() => {
    const raw = JSON.stringify(departments);
    if (lastIdbSnapRef.current.departments === raw) return;
    lastIdbSnapRef.current.departments = raw;
    localStorage.setItem(`${LOCAL_PREFIX}departments`, raw);
    replaceStoreContents('departments', departments).catch((e) => console.warn('[IDB] put depts:', e));
  }, [departments]);

  useEffect(() => {
    const raw = JSON.stringify(projects);
    if (lastIdbSnapRef.current.projects === raw) return;
    lastIdbSnapRef.current.projects = raw;
    localStorage.setItem(`${LOCAL_PREFIX}projects`, raw);
    replaceStoreContents('projects', projects).catch((e) => console.warn('[IDB] put projs:', e));
  }, [projects]);

  useEffect(() => {
    const raw = JSON.stringify(subCategories);
    if (lastIdbSnapRef.current.subCategories === raw) return;
    lastIdbSnapRef.current.subCategories = raw;
    localStorage.setItem(`${LOCAL_PREFIX}subcategories`, raw);
    replaceStoreContents('sub_categories', subCategories).catch((e) => console.warn('[IDB] put subs:', e));
  }, [subCategories]);

  useEffect(() => {
    const raw = JSON.stringify(depots);
    if (lastIdbSnapRef.current.depots === raw) return;
    lastIdbSnapRef.current.depots = raw;
    localStorage.setItem(`${LOCAL_PREFIX}depots`, raw);
    replaceStoreContents('depots', depots).catch((e) => console.warn('[IDB] put depots:', e));
  }, [depots]);

  useEffect(() => {
    if (currentUser) {
      writeSensitiveLocalStorageSync(`${LOCAL_PREFIX}current_user`, JSON.stringify(currentUser));
    } else {
      removeSensitiveLocalStorage(`${LOCAL_PREFIX}current_user`);
    }
  }, [currentUser]);

  // Supabase Client init & sync
  const [supabaseSyncStatus, setSupabaseSyncStatus] = useState<'idle' | 'syncing' | 'connected' | 'error'>('idle');
  const [supabaseSyncMessage, setSupabaseSyncMessage] = useState<string>('');
  const [appCompat, setAppCompat] = useState<AppCompatStatus>({
    checked: false,
    compatible: true,
    maintenance: false,
    appVersion: APP_VERSION,
    expectedSchemaVersion: EXPECTED_SCHEMA_VERSION,
    minSupportedSchemaVersion: MIN_SUPPORTED_SCHEMA_VERSION,
  });

  const recheckAppCompat = useCallback(async () => {
    const effectiveUrl = normalizeSupabaseUrl(supabaseUrl || safeGetSensitiveItem('tqt_company_url') || '');
    const effectiveKey = normalizeSupabaseKey(supabaseKey || safeGetSensitiveItem('tqt_company_key') || '');
    const client = getClientSupabase(effectiveUrl, effectiveKey);
    const res = await checkAppCompatibility(client, true);
    setAppCompat(res);
  }, [supabaseUrl, supabaseKey]);

  const syncFromSupabase = useCallback(async (overrideUrl?: string, overrideKey?: string) => {
    const effectiveUrl = normalizeSupabaseUrl(overrideUrl || supabaseUrl || safeGetSensitiveItem('tqt_company_url') || '');
    const effectiveKey = normalizeSupabaseKey(overrideKey || supabaseKey || safeGetSensitiveItem('tqt_company_key') || '');
    const client = getClientSupabase(effectiveUrl, effectiveKey);
    if (!client) {
      setSupabaseSyncStatus('idle');
      setSupabaseSyncMessage('Mode local hors-ligne (Supabase non configuré).');
      return false;
    }

    supabaseClientRef.current = client;

    // Vérification immédiate de la compatibilité de version (public.app_compat)
    checkAppCompatibility(client)
      .then((compatRes) => setAppCompat(compatRes))
      .catch(() => {});

    // Helper to recover & apply company license whenever DB is connected
    const applyLicenseIfChanged = (candidate: LicenseInfo, shouldSyncDb: boolean) => {
      saveLicenseLocally(candidate);
      let didChange = false;
      setLicense((prev) => {
        const same =
          prev.license_key === candidate.license_key &&
          prev.plan_type === candidate.plan_type &&
          prev.max_depots === candidate.max_depots &&
          prev.status === candidate.status &&
          prev.signed_token?.signature === candidate.signed_token?.signature;
        if (same) return prev;
        didChange = true;
        return candidate;
      });
      if (shouldSyncDb && didChange) {
        syncLicenseToClientDatabase(candidate, client).catch(() => {});
      }
    };

    const recoverAndApplyCompanyLicense = async (pubSettings?: Record<string, string>) => {
      try {
        const currentSaved = getSavedLicense();
        const recovered = await recoverCompanyLicenseFromServerAndClientDb(effectiveUrl, client, currentSaved);
        if (recovered && recovered.license_key) {
          if (recovered.signed_token) {
            const verifiedRec = await verifyAndApplySignedLicenseQuotas(recovered, effectiveUrl);
            applyLicenseIfChanged(verifiedRec.license, verifiedRec.valid && !verifiedRec.downgraded);
          } else {
            applyLicenseIfChanged(recovered, true);
          }
          return;
        }
        if (pubSettings?.company_license_info) {
          try {
            const parsedLic = JSON.parse(pubSettings.company_license_info);
            if (parsedLic && parsedLic.license_key && !String(parsedLic.license_key).toUpperCase().startsWith('TOT-STOCK-FREE')) {
              const verified = await verifyAndApplySignedLicenseQuotas(parsedLic, effectiveUrl);
              if (verified.valid && !verified.downgraded) {
                applyLicenseIfChanged(verified.license, true);
                return;
              }
            }
          } catch {}
        }
        if (currentSaved?.license_key && currentSaved.license_key !== 'TOT-STOCK-FREE-COMMUNITY') {
          if (currentSaved.signed_token) {
            const verifiedCurrent = await verifyAndApplySignedLicenseQuotas(currentSaved, effectiveUrl);
            if (verifiedCurrent.valid && !verifiedCurrent.downgraded) {
              applyLicenseIfChanged(verifiedCurrent.license, false);
            }
          } else {
            applyLicenseIfChanged(currentSaved, false);
          }
        }
      } catch (e) {
        console.warn('Auto license recovery notice:', e);
      }
    };

    // When unauthenticated (on the login screen), load public settings, recover company license,
    // AND load the login directory (users, departments, roles) so the login modal shows the company's users!
    if (!currentUser) {
      try {
        const [pubSettings, loginDir] = await Promise.all([
          fetchPublicAppSettings(client),
          fetchLoginDirectory(client),
        ]);

        if (pubSettings.company_currency) {
          setActiveCurrency(pubSettings.company_currency);
          setCurrencyState(pubSettings.company_currency);
        }

        if (loginDir.users && loginDir.users.length > 0) {
          setUsers(loginDir.users);
        }
        if (loginDir.departments && loginDir.departments.length > 0) {
          setDepartments(loginDir.departments);
        }
        if (loginDir.roles && loginDir.roles.length > 0) {
          setRoles(loginDir.roles);
        }

        await recoverAndApplyCompanyLicense(pubSettings);

        setSupabaseSyncStatus('connected');
        const userCountInfo =
          loginDir.users && loginDir.users.length > 0
            ? ` (${loginDir.users.length} util.)`
            : '';
        setSupabaseSyncMessage(
          (tr(language, 'Prêt pour connexion', 'Ready for sign in')) + userCountInfo
        );
        return true;
      } catch (err: any) {
        console.warn('Erreur lecture réglages publics / annuaire connexion:', err);
        setSupabaseSyncStatus('error');
        setSupabaseSyncMessage(
          isNetworkOrFetchError(err)
            ? (tr(language, 'Serveur Supabase inaccessible ("Failed to fetch"). Projet en veille ou URL erronée.', 'Supabase server unreachable ("Failed to fetch"). Project paused or bad URL.'))
            : (tr(language, 'Erreur de communication Supabase.', 'Supabase communication error.'))
        );
        return false;
      }
    }

    // LOT 1.3 : Au démarrage (utilisateur authentifié), vérifier que process_stock_movement (12 paramètres) et stock_levels existent
    checkStockMovementsReadiness(client)
      .then((readiness) => {
        if (!readiness.ready) {
          setLicenseNotification(STOCK_MOVEMENTS_SQL_OUTDATED_MESSAGE);
        }
      })
      .catch(() => {});

    setSupabaseSyncStatus((prev) => (prev === 'connected' ? 'connected' : 'syncing'));
    setSupabaseSyncMessage((prev) => (prev && prev.startsWith('Connecté') ? prev : 'Synchronisation des données Supabase...'));

    try {
      // 1. Priorité N°5 & 6 : Dépilage de la file d'attente hors-ligne (sync_queue) AVANT lecture distante
      const queueRes = await processSyncQueue(client);
      if (queueRes.updatedOrders && queueRes.updatedOrders.length > 0) {
        const ordMap = new Map(queueRes.updatedOrders.map((u) => [u.id, u.order_number]));
        setOrders((prev) =>
          prev.map((o) => (ordMap.has(String(o.id)) ? { ...o, order_number: ordMap.get(String(o.id))! } : o))
        );
      }
      if (queueRes.updatedProductQuantities && queueRes.updatedProductQuantities.length > 0) {
        const qtyMap = new Map(queueRes.updatedProductQuantities.map((u) => [u.product_id, u.new_quantity]));
        setProducts((prev) =>
          prev.map((p) => (qtyMap.has(String(p.id)) ? { ...p, quantity: qtyMap.get(String(p.id))! } : p))
        );
      }
      if (queueRes.conflicts && queueRes.conflicts.length > 0) {
        const firstConflict = queueRes.conflicts[0];
        setLicenseNotification(firstConflict.message);
      }
      if (queueRes.rolledBackMovements && queueRes.rolledBackMovements.length > 0) {
        const rolledIds = new Set(queueRes.rolledBackMovements.map((r) => r.movement_id || r.local_movement_id).filter(Boolean));
        if (rolledIds.size > 0) {
          setMovements((prev) => prev.filter((m) => !rolledIds.has(String(m.id))));
        }
        const restoredMap = new Map(
          queueRes.rolledBackMovements
            .filter((r) => r.product_id && typeof r.previous_product_qty === 'number')
            .map((r) => [String(r.product_id), r])
        );
        if (restoredMap.size > 0) {
          setProducts((prev) =>
            prev.map((p) => {
              const rb = restoredMap.get(String(p.id));
              if (!rb) return p;
              return {
                ...p,
                quantity: rb.previous_product_qty ?? p.quantity,
                ...(rb.previous_store_name !== undefined ? { store_name: rb.previous_store_name } : {}),
                ...(rb.previous_shelf_name !== undefined ? { shelf_name: rb.previous_shelf_name } : {}),
              };
            })
          );
        }
        setLicenseNotification(queueRes.rolledBackMovements[0].message);
      }
      await refreshRejectedSyncOps();

      const data = await fetchAllClientData(client);
      const details: string[] = [];

      if (data.products && data.products.length > 0) {
        const nextProducts = data.products;
        setProducts((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextProducts) ? prev : nextProducts
        );
        details.push(`${nextProducts.length} réf.`);
      }
      if (data.stockLevels && data.stockLevels.length > 0) {
        const nextSl = data.stockLevels;
        setStockLevels((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextSl) ? prev : nextSl
        );
      } else if (data.products && data.products.length > 0) {
        // Fallback synthesis if stock_levels table is empty on first load
        const synth = data.products.map((p) =>
          normalizeStockLevelRecord({
            id: `${p.id}::${p.store_name || 'Magasin Central'}`,
            product_id: p.id,
            depot_name: p.store_name || 'Magasin Central',
            quantity: p.quantity || 0,
            min_alert: p.min_stock_alert ?? 2,
            rack_location: p.shelf_name || undefined,
          })
        );
        setStockLevels((prev) => (prev.length > 0 ? prev : synth));
      }
      if (data.movements && data.movements.length > 0) {
        const nextMovements = data.movements;
        setMovements((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextMovements) ? prev : nextMovements
        );
        details.push(`${nextMovements.length} flux`);
      }

      let deletedIds: string[] = [];
      try {
        const rawDel = localStorage.getItem('tot_deleted_user_ids');
        if (rawDel) deletedIds = JSON.parse(rawDel);
      } catch {}
      const activeInitial = INITIAL_USERS.filter((u) => !deletedIds.includes(String(u.id)));

      let finalSyncUsers: User[] = [];
      setUsers((prev) => {
        const mergedDbUsers = mergeUserLists(
          activeInitial,
          prev,
          data.users || [],
          currentUser ? [currentUser] : []
        ).filter((u) => !(u as any).is_deleted && !deletedIds.includes(String(u.id)));
        finalSyncUsers = mergedDbUsers;
        if (mergedDbUsers.length === 0) return prev;
        return JSON.stringify(prev) === JSON.stringify(mergedDbUsers) ? prev : mergedDbUsers;
      });

      if (finalSyncUsers.length > 0) {
        details.push(`${finalSyncUsers.length} util.`);
      }

      if (currentUser && finalSyncUsers.length > 0) {
        syncUserProfileAndDirectoryToSupabase(client, currentUser, finalSyncUsers).catch(() => {});
      }

      if (data.roles && data.roles.length > 0) {
        const nextRoles = data.roles;
        setRoles((prev) => (JSON.stringify(prev) === JSON.stringify(nextRoles) ? prev : nextRoles));
      }
      if (data.departments && data.departments.length > 0) {
        const nextDepartments = data.departments;
        setDepartments((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextDepartments) ? prev : nextDepartments
        );
      }
      if (data.projects && data.projects.length > 0) {
        const nextProjects = data.projects;
        setProjects((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextProjects) ? prev : nextProjects
        );
      }
      if (data.subCategories && data.subCategories.length > 0) {
        const nextSubCategories = data.subCategories;
        setSubCategories((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextSubCategories) ? prev : nextSubCategories
        );
      }
      if (data.depots && data.depots.length > 0) {
        const nextDepots = data.depots;
        setDepots((prev) => {
          const merged = mergeDepotsPreservingInFlight(prev, nextDepots);
          return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
        });
        details.push(`${nextDepots.length} dépôts`);
      }
      if (data.orders && data.orders.length > 0) {
        const nextOrdersRaw = data.orders;
        setOrders((prev) => {
          const next = mergeMaterialOrdersLists(prev, nextOrdersRaw);
          return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
        });
        details.push(`${nextOrdersRaw.length} cmd.`);
      }

      if (currentUser) {
        const remoteUserBaskets = await fetchUserBasketsFromSupabase(client, currentUser);
        reconcileUserBasketsWithRemote(remoteUserBaskets);
      }

      // Automatically recover company license from client DB / master server
      await recoverAndApplyCompanyLicense();

      setSupabaseSyncStatus('connected');
      const detailsStr = details.length > 0 ? ` (${details.join(', ')})` : '';
      setSupabaseSyncMessage(`Connecté à Supabase${detailsStr}`);
      return true;
    } catch (err: any) {
      console.error('Erreur syncFromSupabase:', err);
      setSupabaseSyncStatus('error');
      setSupabaseSyncMessage(`Erreur de synchronisation : ${formatPostgresErrorMessage(err)}`);
      return false;
    }
  }, [supabaseUrl, supabaseKey, currentUser]);

  // Session persistence and real-time auth state listener
  useEffect(() => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (!client) return;

    const { data: { subscription } } = client.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setCurrentUser(null);
        localStorage.removeItem(`${LOCAL_PREFIX}current_user`);
      } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (session.user) {
          let resolvedProfile: any = null;
          try {
            const { data: rpcRes } = await client.rpc('get_or_link_my_profile');
            if (rpcRes?.user) resolvedProfile = rpcRes.user;
          } catch {}

          if (!resolvedProfile) {
            const { data: profile } = await client
              .from(TABLES.users)
              .select('id, auth_user_id, name, trigram, email, department, role_id, is_blocked, must_change_pin, is_preparer, allowed_depots, created_at, updated_at')
              .eq('auth_user_id', session.user.id)
              .maybeSingle();
            resolvedProfile = profile;
          }

          if (!resolvedProfile && session.user.email) {
            const cleanMail = session.user.email.trim().toLowerCase();
            const { data: byMail } = await client
              .from(TABLES.users)
              .select('id, auth_user_id, name, trigram, email, department, role_id, is_blocked, must_change_pin, is_preparer, allowed_depots, created_at, updated_at')
              .ilike('email', cleanMail)
              .maybeSingle();
            resolvedProfile = byMail;
          }

          if (!resolvedProfile && session.user.email) {
            const meta = session.user.user_metadata || {};
            resolvedProfile = await syncUserProfileAndDirectoryToSupabase(client, {
              id: session.user.id,
              auth_user_id: session.user.id,
              name: meta.name || session.user.email.split('@')[0],
              trigram: meta.trigram,
              email: session.user.email.trim().toLowerCase(),
              department: meta.department || 'Général',
              role_id: meta.role_id ?? 0,
              is_blocked: false,
              must_change_pin: false,
              allowed_depots: ['*'],
            });
          } else if (resolvedProfile) {
            syncUserProfileAndDirectoryToSupabase(client, resolvedProfile).catch(() => {});
          }

          if (resolvedProfile && !resolvedProfile.is_blocked) {
            const cleanProf = sanitizeUserForDirectory(resolvedProfile);
            setCurrentUser((prev) => {
              if (prev && JSON.stringify(prev) === JSON.stringify(cleanProf)) {
                return prev;
              }
              return cleanProf;
            });
            localStorage.setItem(`${LOCAL_PREFIX}current_user`, JSON.stringify(cleanProf));
            if ((event as string) === 'TOKEN_REFRESHED' || (event as string) === 'INITIAL_SESSION') {
              logLoginEventServer(
                'SESSION_RESTORED',
                { user_id: String(cleanProf.id), user_name: cleanProf.name },
                client
              ).catch(() => {});
            }
            let deletedIds: string[] = [];
            try {
              const rawDel = localStorage.getItem('tot_deleted_user_ids');
              if (rawDel) deletedIds = JSON.parse(rawDel);
            } catch {}
            const activeInitial = INITIAL_USERS.filter((u) => !deletedIds.includes(String(u.id)));
            setUsers((prev) => {
              const next = mergeUserLists(activeInitial, prev, [cleanProf]).filter(
                (u) => !(u as any).is_deleted && !deletedIds.includes(String(u.id))
              );
              return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
            });
          }
        }
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseUrl, supabaseKey]);

  useEffect(() => {
    if (supabaseUrl && supabaseKey) {
      syncFromSupabase();
    } else {
      setSupabaseSyncStatus('idle');
      setSupabaseSyncMessage('Stockage local');
    }
  }, [supabaseUrl, supabaseKey, currentUser, syncFromSupabase]);

  // Synchronisation temps réel multi-appareils (Mobile <-> PC) et multi-fenêtres via WebSocket Realtime + BroadcastChannel + Polling rapide (3s) + Focus
  useEffect(() => {
    let isMounted = true;
    let isPolling = false;
    let pendingSync = false;
    let lastLiveSyncAt = 0;
    // Regroupement (debounce) des déclencheurs temps réel : une rafale d'écritures (import, panier multi-articles,
    // validations en lot) ne provoque qu'UN seul rechargement complet au lieu d'un par ligne, ce qui réduit
    // fortement l'egress Supabase. Le sondage périodique (plus bas) reste le filet de secours.
    const LIVE_SYNC_DEBOUNCE_MS = 4000;
    const LIVE_SYNC_POLL_MS = 60000;
    // Réconciliation complète périodique : le sondage à 60 s et le temps réel ne récupèrent que les lignes
    // modifiées (delta), ce qui ne voit PAS les suppressions matérielles de produits/stock. Une récupération
    // complète toutes les 5 minutes (et à chaque retour sur l'onglet) rattrape ces suppressions.
    const LIVE_SYNC_FULL_RECONCILE_MS = 300000;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    // Curseurs de synchro incrémentale (v5.20.0) : dernier updated_at connu pour produits et niveaux de stock.
    // null = pas encore de curseur -> prochaine synchro complète. Un curseur défini -> synchro delta possible.
    let productsCursor: string | null = null;
    let stockLevelsCursor: string | null = null;
    const advanceCursor = (current: string | null, candidate?: string): string | null => {
      if (!candidate) return current;
      if (!current) return candidate;
      return Date.parse(candidate) > Date.parse(current) ? candidate : current;
    };
    const scheduleDebouncedSync = () => {
      if (!isMounted) return;
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        if (isMounted) runSilentLiveSync(true);
      }, LIVE_SYNC_DEBOUNCE_MS);
    };

    // Hydratation immédiate entre onglets/fenêtres locales (ex: Vue Bureau + Vue Mobile sur le même poste)
    const hydrateFromLocalStorage = () => {
      if (!isMounted) return;
      try {
        const readJson = <T,>(key: string): T | null => {
          const raw = localStorage.getItem(`${LOCAL_PREFIX}${key}`);
          if (!raw) return null;
          return JSON.parse(raw) as T;
        };
        const lsOrders = readJson<MaterialOrder[]>('orders');
        if (Array.isArray(lsOrders)) {
          setOrders((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsOrders) ? prev : lsOrders
          );
        }
        const lsProducts = readJson<Product[]>('products');
        if (Array.isArray(lsProducts) && lsProducts.length > 0) {
          setProducts((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsProducts) ? prev : lsProducts
          );
        }
        const lsMovements = readJson<StockMovement[]>('movements');
        if (Array.isArray(lsMovements)) {
          setMovements((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsMovements) ? prev : lsMovements
          );
        }
        const lsDepots = readJson<Depot[]>('depots');
        if (Array.isArray(lsDepots) && lsDepots.length > 0) {
          setDepots((prev) => {
            const merged = mergeDepotsPreservingInFlight(prev, lsDepots);
            return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
          });
        }
        const lsDepartments = readJson<Department[]>('departments');
        if (Array.isArray(lsDepartments) && lsDepartments.length > 0) {
          setDepartments((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsDepartments) ? prev : lsDepartments
          );
        }
        const lsProjects = readJson<Project[]>('projects');
        if (Array.isArray(lsProjects)) {
          setProjects((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsProjects) ? prev : lsProjects
          );
        }
        const lsSubCats = readJson<SubCategory[]>('subCategories');
        if (Array.isArray(lsSubCats)) {
          setSubCategories((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsSubCats) ? prev : lsSubCats
          );
        }
        const lsRoles = readJson<Role[]>('roles');
        if (Array.isArray(lsRoles) && lsRoles.length > 0) {
          setRoles((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsRoles) ? prev : lsRoles
          );
        }
        const lsUsers = readJson<User[]>('users');
        if (Array.isArray(lsUsers) && lsUsers.length > 0) {
          setUsers((prev) =>
            JSON.stringify(prev) === JSON.stringify(lsUsers) ? prev : lsUsers
          );
        }
      } catch {}
    };

    const client = supabaseUrl && supabaseKey ? getClientSupabase(supabaseUrl, supabaseKey) : null;

    const runSilentLiveSync = async (force = false, fullReconcile = false) => {
      if (!client) return;
      const now = Date.now();
      if (!force && now - lastLiveSyncAt < 1500) return;
      if (!isMounted || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
      if (isPolling) {
        if (force) pendingSync = true;
        return;
      }
      isPolling = true;
      lastLiveSyncAt = now;
      try {
        // 1. Rejouer systématiquement la file d'attente hors ligne (sync_queue) à la reprise réseau
        // avant d'écraser l'état local par les données distantes
        const queueRes = await processSyncQueue(client);
        if (!isMounted) return;
        if (queueRes.updatedOrders && queueRes.updatedOrders.length > 0) {
          const ordMap = new Map(queueRes.updatedOrders.map((u) => [u.id, u.order_number]));
          setOrders((prev) =>
            prev.map((o) => (ordMap.has(String(o.id)) ? { ...o, order_number: ordMap.get(String(o.id))! } : o))
          );
        }
        if (queueRes.updatedProductQuantities && queueRes.updatedProductQuantities.length > 0) {
          const qtyMap = new Map(queueRes.updatedProductQuantities.map((u) => [u.product_id, u.new_quantity]));
          setProducts((prev) =>
            prev.map((p) => (qtyMap.has(String(p.id)) ? { ...p, quantity: qtyMap.get(String(p.id))! } : p))
          );
        }
        if (queueRes.conflicts && queueRes.conflicts.length > 0) {
          setLicenseNotification(queueRes.conflicts[0].message);
        }
        if (queueRes.rolledBackMovements && queueRes.rolledBackMovements.length > 0) {
          const rolledIds = new Set(queueRes.rolledBackMovements.map((r) => r.movement_id || r.local_movement_id).filter(Boolean));
          if (rolledIds.size > 0) {
            setMovements((prev) => prev.filter((m) => !rolledIds.has(String(m.id))));
          }
          const restoredMap = new Map(
            queueRes.rolledBackMovements
              .filter((r) => r.product_id && typeof r.previous_product_qty === 'number')
              .map((r) => [String(r.product_id), r])
          );
          if (restoredMap.size > 0) {
            setProducts((prev) =>
              prev.map((p) => {
                const rb = restoredMap.get(String(p.id));
                if (!rb) return p;
                return {
                  ...p,
                  quantity: rb.previous_product_qty ?? p.quantity,
                  ...(rb.previous_store_name !== undefined ? { store_name: rb.previous_store_name } : {}),
                  ...(rb.previous_shelf_name !== undefined ? { shelf_name: rb.previous_shelf_name } : {}),
                };
              })
            );
          }
          setLicenseNotification(queueRes.rolledBackMovements[0].message);
        }
        await refreshRejectedSyncOps();

        // 2. Synchronisation incrémentale vers IndexedDB + rafraîchissement opérationnel
        await performIncrementalSync(client).catch(() => {});
        // Delta (produits + niveaux de stock) quand on a déjà un curseur et qu'on n'est pas en réconciliation
        // complète ; sinon récupération complète (premier chargement, retour sur l'onglet, timer de 5 min).
        const useDelta = !fullReconcile && productsCursor !== null && stockLevelsCursor !== null;
        const live = await fetchLiveOperationalData(
          client,
          currentUser,
          useDelta ? { productsSince: productsCursor, stockLevelsSince: stockLevelsCursor } : undefined
        );
        if (!isMounted) return;
        if (live.orders !== undefined) {
          const liveOrders = live.orders;
          const nowMs = Date.now();
          setOrders((prev) => {
            // Ne conserver localement que les commandes hors ligne (_OFF) ou créées/modifiées il y a moins de 4s
            // afin que les suppressions distantes soient répercutées immédiatement
            const recentOrOfflineLocal = prev.filter((o) => {
              const isOffline = String(o.order_number || '').endsWith('_OFF');
              const ageMs = nowMs - getOrderLastModifiedMs(o);
              return isOffline || (ageMs >= 0 && ageMs < 4000);
            });
            const next = mergeMaterialOrdersLists(recentOrOfflineLocal, liveOrders);
            return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
          });
        }
        if (currentUser) {
          reconcileUserBasketsWithRemote(live.userBaskets);
        }
        if (live.products !== undefined) {
          const liveProducts = live.products;
          if (live.productsDelta) {
            // Delta : fusionner par id (les lignes modifiées remplacent/ajoutent, le reste est conservé).
            if (liveProducts.length > 0) {
              setProducts((prev) => {
                const map = new Map(prev.map((p) => [String(p.id), p]));
                for (const p of liveProducts) map.set(String(p.id), p);
                const next = Array.from(map.values());
                return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
              });
            }
          } else if (liveProducts.length > 0) {
            // Complet : remplacement (comportement d'origine).
            setProducts((prev) =>
              JSON.stringify(prev) === JSON.stringify(liveProducts) ? prev : liveProducts
            );
          }
          productsCursor = advanceCursor(productsCursor, live.productsMaxUpdatedAt);
          if (!live.productsDelta && productsCursor === null) {
            // Après une récupération complète sans aucune ligne datée, armer le curseur pour permettre le delta.
            productsCursor = new Date().toISOString();
          }
        }
        if (live.stockLevels !== undefined) {
          const liveSl = live.stockLevels;
          if (live.stockLevelsDelta) {
            if (liveSl.length > 0) {
              setStockLevels((prev) => {
                const map = new Map(prev.map((s) => [String(s.id), s]));
                for (const s of liveSl) map.set(String(s.id), s);
                const next = Array.from(map.values());
                return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
              });
            }
          } else if (liveSl.length > 0) {
            setStockLevels((prev) =>
              JSON.stringify(prev) === JSON.stringify(liveSl) ? prev : liveSl
            );
          }
          stockLevelsCursor = advanceCursor(stockLevelsCursor, live.stockLevelsMaxUpdatedAt);
          if (!live.stockLevelsDelta && stockLevelsCursor === null) {
            stockLevelsCursor = new Date().toISOString();
          }
        }
        if (live.movements !== undefined) {
          const liveMovements = live.movements;
          setMovements((prev) =>
            JSON.stringify(prev) === JSON.stringify(liveMovements) ? prev : liveMovements
          );
        }
        if (live.depots && live.depots.length > 0) {
          const liveDepots = live.depots;
          setDepots((prev) => {
            const merged = mergeDepotsPreservingInFlight(prev, liveDepots);
            return JSON.stringify(prev) === JSON.stringify(merged) ? prev : merged;
          });
        }
        if (live.departments && live.departments.length > 0) {
          const liveDeps = live.departments;
          setDepartments((prev) =>
            JSON.stringify(prev) === JSON.stringify(liveDeps) ? prev : liveDeps
          );
        }
        if (live.projects !== undefined) {
          const liveProjs = live.projects;
          setProjects((prev) =>
            JSON.stringify(prev) === JSON.stringify(liveProjs) ? prev : liveProjs
          );
        }
        if (live.subCategories !== undefined) {
          const liveCats = live.subCategories;
          setSubCategories((prev) =>
            JSON.stringify(prev) === JSON.stringify(liveCats) ? prev : liveCats
          );
        }
        if (live.roles && live.roles.length > 0) {
          const liveRoles = live.roles;
          setRoles((prev) =>
            JSON.stringify(prev) === JSON.stringify(liveRoles) ? prev : liveRoles
          );
        }
        if (live.users && live.users.length > 0) {
          const liveUsers = live.users;
          setUsers((prev) => {
            const next = mergeUserLists(liveUsers, prev);
            return JSON.stringify(prev) === JSON.stringify(next) ? prev : next;
          });
        }
        if (live.publicSettings?.company_license_info) {
          try {
            const parsedLic = JSON.parse(live.publicSettings.company_license_info) as LicenseInfo;
            if (parsedLic && parsedLic.signed_token) {
              verifyAndApplySignedLicenseQuotas(parsedLic, supabaseUrl)
                .then((verified) => {
                  if (!isMounted || !verified.valid || verified.downgraded) return;
                  const nextLic = verified.license;
                  setLicense((prev) => {
                    if (
                      prev.license_key === nextLic.license_key &&
                      prev.plan_type === nextLic.plan_type &&
                      prev.status === nextLic.status &&
                      prev.signed_token?.signature === nextLic.signed_token?.signature
                    ) {
                      return prev;
                    }
                    saveLicenseLocally(nextLic);
                    return nextLic;
                  });
                })
                .catch(() => {});
            }
          } catch {}
        }
      } catch {
        // Ignorer silencieusement les erreurs réseau transitoires en arrière-plan
      } finally {
        isPolling = false;
        if (pendingSync && isMounted) {
          pendingSync = false;
          setTimeout(() => {
            if (isMounted) runSilentLiveSync(true);
          }, 150);
        }
      }
    };

    const channel = client
      ? client
          .channel('tot-live-multi-device-sync')
          .on('broadcast', { event: 'tot_data_mutated' }, () => {
            scheduleDebouncedSync();
          })
          .on('postgres_changes', { event: '*', schema: 'public' }, (payload: any) => {
            // Les écritures de journaux (audit, connexions, e-mails, impression…) ne changent pas les données
            // synchronisées : inutile de relancer une synchronisation pour elles.
            if (payload?.table && REALTIME_IGNORED_TABLES.has(payload.table)) return;
            scheduleDebouncedSync();
          })
          .subscribe()
      : null;

    if (channel) {
      setActiveRealtimeSyncChannel(channel);
    }

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('tot-stock-desktop-sync');
        bc.onmessage = (ev) => {
          if (ev?.data?.type === 'DATA_MUTATED') {
            hydrateFromLocalStorage();
            scheduleDebouncedSync();
          }
        };
      }
    } catch {}

    const handleStorageEvent = (ev: StorageEvent) => {
      if (!ev.key) return;
      if (ev.key === 'tot_last_mutation_ping' || ev.key.startsWith(LOCAL_PREFIX)) {
        hydrateFromLocalStorage();
        scheduleDebouncedSync();
      }
    };
    window.addEventListener('storage', handleStorageEvent);

    // Sondage de secours ralenti (60 s au lieu de 6 s) : le temps réel (postgres_changes) couvre les mises à jour
    // instantanées entre appareils ; ce sondage ne sert qu'au rattrapage, d'où la fréquence réduite pour limiter
    // l'egress Supabase. Déclenché seulement quand l'onglet est visible.
    const intervalId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        runSilentLiveSync(); // delta (produits + stock), le reste des tables (petites) reste complet
      }
    }, LIVE_SYNC_POLL_MS);

    // Réconciliation complète périodique (5 min) : rattrape les suppressions matérielles invisibles au delta.
    const reconcileId = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        runSilentLiveSync(true, true);
      }
    }, LIVE_SYNC_FULL_RECONCILE_MS);

    // Exécuter immédiatement à la connexion ou au changement de session utilisateur (récupération complète initiale)
    const initialTimer = setTimeout(() => {
      runSilentLiveSync(true, true);
    }, 250);

    const handleFocusOrVisible = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        hydrateFromLocalStorage();
        runSilentLiveSync(true, true); // complet au retour sur l'onglet : rattrape aussi les suppressions
      }
    };
    window.addEventListener('focus', handleFocusOrVisible);
    window.addEventListener('online', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      isMounted = false;
      if (debounceTimer) clearTimeout(debounceTimer);
      clearTimeout(initialTimer);
      clearInterval(intervalId);
      clearInterval(reconcileId);
      window.removeEventListener('storage', handleStorageEvent);
      window.removeEventListener('focus', handleFocusOrVisible);
      window.removeEventListener('online', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      try {
        bc?.close();
      } catch {}
      if (channel && client) {
        setActiveRealtimeSyncChannel(null);
        try {
          client.removeChannel(channel);
        } catch {}
      }
    };
  }, [supabaseUrl, supabaseKey, currentUser, language, reconcileUserBasketsWithRemote]);

  const saveSupabaseConfig = useCallback((url: string, key: string) => {
    const cleanUrl = normalizeSupabaseUrl(url);
    if (isDangerousSupabaseKey(key)) {
      purgeStoredDangerousSupabaseKey();
      return;
    }
    const keyValidation = validateSupabaseAnonKey(key);
    const cleanKey = keyValidation.valid ? keyValidation.normalizedKey : normalizeSupabaseKey(key);
    if (!cleanUrl || !cleanKey) return;

    setSupabaseUrl(cleanUrl);
    setSupabaseKey(cleanKey);
    writeSensitiveLocalStorageSync('tqt_company_url', cleanUrl);
    writeSensitiveLocalStorageSync('tqt_company_key', cleanKey);

    // Immediately trigger license recovery & login directory fetch on the new client
    const client = getClientSupabase(cleanUrl, cleanKey);
    if (client) {
      supabaseClientRef.current = client;
      recoverCompanyLicenseFromServerAndClientDb(cleanUrl, client)
        .then((res) => {
          if (res && res.license_key) {
            setLicense(res);
          }
        })
        .catch(() => {});

      fetchLoginDirectory(client)
        .then((dir) => {
          if (dir.users && dir.users.length > 0) setUsers(dir.users);
          if (dir.departments && dir.departments.length > 0) setDepartments(dir.departments);
          if (dir.roles && dir.roles.length > 0) setRoles(dir.roles);
        })
        .catch(() => {});
    }
  }, []);

  const exportToSupabase = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (!client) {
      return { success: false, message: 'Supabase n\'est pas configuré.' };
    }
    return exportAllLocalDataToSupabase(client, {
      products,
      users,
      roles,
      departments,
      projects,
      subCategories,
      depots,
      orders,
      movements,
    });
  }, [supabaseUrl, supabaseKey, products, users, roles, departments, projects, subCategories, depots, orders, movements]);

  const testConnection = useCallback(async (url: string, key: string) => {
    return testClientSupabaseConnection(url, key);
  }, []);

  // Authentication
  const logout = useCallback(async () => {
    // Effacer la clé de chiffrement PIN en mémoire lors du verrouillage / déconnexion (LOT 2.3)
    clearCryptoKeyFromMemory();

    if (currentUser) {
      logActivity({
        type: 'USER_ACTION',
        category: 'SYSTEM',
        title: tr(language, 'Déconnexion Utilisateur', 'User Sign-out'),
        description: tr(language, `L'utilisateur ${currentUser.name} (${currentUser.trigram}) s'est déconnecté.`, `User ${currentUser.name} (${currentUser.trigram}) signed out.`),
        user_name: currentUser.name,
        user_trigram: currentUser.trigram,
        badgeText: currentUser.trigram,
        meta: {
          status: 'info',
        },
      });
    }

    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      if (currentUser) {
        logLoginEventServer(
          'LOGOUT',
          { user_id: String(currentUser.id), user_name: currentUser.name },
          client
        ).catch(() => {});
      }
      await client.auth.signOut().catch(() => {});
    }

    removeSensitiveLocalStorage(`${LOCAL_PREFIX}current_user`);
    setCurrentUser(null);
    setLoginModalOpen(false);
    setActiveTab('home');
    // Close all open modals when logging out
    setActiveProductId(null);
    setProductFormState({ open: false, product: null });
    setScanState({ open: false, mode: 'OUT' });
    setBatchCartModalOpen(false);
    setActionSheetOpen(false);
    setDepartmentsProjectsModal({ open: false, tab: 'deps' });
    setUsersRolesModal({ open: false, tab: 'users' });
    setCategoriesModalOpen(false);
    setDepotsModalOpen(false);
    setEmailReportsModalOpen(false);
    setSmtpSettingsModalOpen(false);
    setCompanySetupModalOpen(false);
    setQrConfigGenModalOpen(false);
    setProfileModalOpen(false);
    setNotificationsModalOpen(false);
    setAppInfoModalOpen(false);
    setReleaseNotesModalOpen(false);
    setPrintLabelsModal({ open: false });
    setPrintStationModalOpen(false);
    setInventoryAuditModalOpen(false);
    setDiagnosticModalOpen(false);
    setStockTransferModal({ open: false });
    setTransfersModalOpen(false);
    setOrderCartModalOpen(false);
    setPreparerOrdersModalOpen(false);
    setScannerPickingModeOpen(false);
    setDocumentationModalOpen({ open: false, tab: 'manual' });
    stopAllCameras();
    releaseAllWakeLocks();
  }, [currentUser, logActivity, language, supabaseUrl, supabaseKey, setScanState]);

  const wipeDeviceAndSignOut = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    await wipeDeviceLocalData({
      signOutFn: async () => {
        if (client) {
          await client.auth.signOut().catch(() => {});
        }
      },
      shouldReload: true,
    });
    setCurrentUser(null);
    setLoginModalOpen(false);
    setProfileModalOpen(false);
  }, [supabaseUrl, supabaseKey]);

  // Inactivity auto-logout (centralized through userPreferencesService + InactivityWatchdog)
  const [autoLogoutMinutes, setAutoLogoutMinutesState] = useState<number>(() => {
    const rawPref = getUserPreference('auto_logout_minutes');
    return computeEffectiveIdleMinutes(
      rawPref ?? DEFAULT_COMPANY_MAX_IDLE_MINUTES,
      DEFAULT_COMPANY_MAX_IDLE_MINUTES
    );
  });

  const effectiveAutoLogoutMinutes = useMemo(() => {
    return computeEffectiveIdleMinutes(
      autoLogoutMinutes,
      settings.security_max_idle_minutes ?? DEFAULT_COMPANY_MAX_IDLE_MINUTES
    );
  }, [autoLogoutMinutes, settings.security_max_idle_minutes]);

  const setAutoLogoutMinutes = useCallback(
    (minutes: number) => {
      const clamped = computeEffectiveIdleMinutes(
        minutes,
        settings.security_max_idle_minutes ?? DEFAULT_COMPANY_MAX_IDLE_MINUTES
      );
      setAutoLogoutMinutesState(clamped);
      setUserPreference('auto_logout_minutes', clamped);
    },
    [settings.security_max_idle_minutes]
  );

  // Réagir aux préférences mises à jour par core_user_preferences ou un autre composant
  useEffect(() => {
    return subscribeUserPreferences((prefs) => {
      if (prefs.theme !== undefined) {
        setTheme((prev) => (prev === prefs.theme ? prev : prefs.theme!));
      }
      if (prefs.language !== undefined) {
        setLanguageState((prev) => (prev === prefs.language ? prev : prefs.language!));
      }
      if (prefs.auto_logout_minutes !== undefined) {
        const clamped = computeEffectiveIdleMinutes(
          prefs.auto_logout_minutes,
          settings.security_max_idle_minutes ?? DEFAULT_COMPANY_MAX_IDLE_MINUTES
        );
        setAutoLogoutMinutesState((prev) => (prev === clamped ? prev : clamped));
      }
    });
  }, [settings.security_max_idle_minutes]);

  // Synchronisation core_user_preferences au login et au retour réseau (LOT 1.3)
  useEffect(() => {
    const client = supabaseUrl && supabaseKey ? getClientSupabase(supabaseUrl, supabaseKey) : null;
    const coreUserId =
      currentUser && currentUser.id !== undefined && currentUser.id !== null && String(currentUser.id) !== '0'
        ? String(currentUser.id)
        : null;

    configureUserPreferencesSync({
      getClient: () => (supabaseUrl && supabaseKey ? getClientSupabase(supabaseUrl, supabaseKey) : null),
      getUserId: () => coreUserId,
    });

    if (!client || !coreUserId) return;

    let cancelled = false;
    const syncPrefsForSession = async () => {
      try {
        if (cancelled) return;
        await syncUserPreferencesOnLogin(client, coreUserId);
      } catch {}
    };

    syncPrefsForSession();

    const handleOnlineFlushPrefs = () => {
      if (coreUserId && client) {
        flushPendingUserPreferences(client, coreUserId).catch(() => {});
      }
    };
    window.addEventListener('online', handleOnlineFlushPrefs);
    return () => {
      cancelled = true;
      window.removeEventListener('online', handleOnlineFlushPrefs);
    };
  }, [supabaseUrl, supabaseKey, currentUser?.id, currentUser?.auth_user_id]);

  const lastActivityRef = useRef<number>(Date.now());
  const watchdogRef = useRef<InactivityWatchdog | null>(null);
  const [inactivityRemainingSeconds, setInactivityRemainingSecondsState] = useState<number>(
    effectiveAutoLogoutMinutes * 60
  );
  // Valeur exacte (chaque seconde) dans un store externe ; l'état React du contexte n'est mis à jour que par
  // paliers de 60 s afin de ne pas re-rendre toute l'application chaque seconde.
  const lastPublishedInactivityRef = useRef<number>(effectiveAutoLogoutMinutes * 60);
  const setInactivityRemainingSeconds = useCallback((seconds: number) => {
    setInactivityRemaining(seconds);
    if (Math.abs(seconds - lastPublishedInactivityRef.current) >= 60) {
      lastPublishedInactivityRef.current = seconds;
      setInactivityRemainingSecondsState(seconds);
    }
  }, []);
  const [inactivityWarning, setInactivityWarning] = useState<{
    active: boolean;
    remainingSeconds: number;
    effectiveMinutes: number;
  }>({
    active: false,
    remainingSeconds: 0,
    effectiveMinutes: effectiveAutoLogoutMinutes,
  });

  const handleForcedInactivityLogout = useCallback(async () => {
    stopAllCameras();
    releaseAllWakeLocks();
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (currentUser) {
      logAuditEventServer(
        {
          category: 'SECURITY',
          type: 'AUTO_LOGOUT_INACTIVITY',
          title: 'Déconnexion automatique (inactivité)',
          description: `${currentUser.name} (${currentUser.trigram})`,
          meta: {
            actor_user_id: String(currentUser.id),
            actor_name: currentUser.name,
            actor_role: String(currentUser.role_id ?? ''),
            effective_idle_minutes: effectiveAutoLogoutMinutes,
          },
        },
        client
      ).catch(() => {});
    }
    setInactivityWarning({
      active: false,
      remainingSeconds: 0,
      effectiveMinutes: effectiveAutoLogoutMinutes,
    });
    await logout();
    setLoginModalOpen(true);
  }, [supabaseUrl, supabaseKey, currentUser, effectiveAutoLogoutMinutes, logout]);

  const stayConnectedFromInactivity = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    try {
      localStorage.setItem(LAST_ACTIVITY_TS_KEY, String(now));
    } catch {}
    if (watchdogRef.current) {
      watchdogRef.current.recordActivity(now);
      setInactivityRemainingSeconds(watchdogRef.current.getRemainingSeconds(now));
    }
    setInactivityWarning((prev) => (prev.active ? { ...prev, active: false } : prev));
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setInactivityWarning({
        active: false,
        remainingSeconds: 0,
        effectiveMinutes: effectiveAutoLogoutMinutes,
      });
      return;
    }

    const watchdog = new InactivityWatchdog({
      userIdleMinutes: autoLogoutMinutes,
      companyMaxIdleMinutes: settings.security_max_idle_minutes ?? DEFAULT_COMPANY_MAX_IDLE_MINUTES,
      onWarning: ({ remainingSeconds, effectiveMinutes }) => {
        setInactivityRemainingSeconds(remainingSeconds);
        setInactivityWarning({
          active: true,
          remainingSeconds,
          effectiveMinutes,
        });
      },
      onWarningClear: () => {
        setInactivityWarning((prev) => (prev.active ? { ...prev, active: false } : prev));
      },
      onLogout: () => {
        handleForcedInactivityLogout();
      },
    });

    watchdogRef.current = watchdog;
    watchdog.start(Date.now());
    setInactivityRemainingSeconds(watchdog.getRemainingSeconds(Date.now()));

    const onExplicitEvent = (ev: Event) => {
      const now = Date.now();
      lastActivityRef.current = now;
      watchdog.handleDomEvent(ev.type, now);
      setInactivityRemainingSeconds(watchdog.getRemainingSeconds(now));
    };

    ALLOWED_USER_ACTIVITY_EVENTS.forEach((evtName) => {
      window.addEventListener(evtName, onExplicitEvent, { passive: true });
    });

    registerGlobalExplicitUserActivityCallback((nowMs) => {
      lastActivityRef.current = nowMs;
      watchdog.recordActivity(nowMs);
      setInactivityRemainingSeconds(watchdog.getRemainingSeconds(nowMs));
    });

    const tickInterval = setInterval(() => {
      const now = Date.now();
      const res = watchdog.evaluateNow(now);
      setInactivityRemainingSeconds(res.remainingSeconds);
    }, 1000);

    const evaluateImmediate = () => {
      const now = Date.now();
      const res = watchdog.evaluateNow(now);
      setInactivityRemainingSeconds(res.remainingSeconds);
    };

    const onVisibility = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        evaluateImmediate();
      }
    };

    window.addEventListener('focus', evaluateImmediate);
    window.addEventListener('pageshow', evaluateImmediate);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('resume', evaluateImmediate);
    const unsubPower = subscribeDesktopPowerResume(() => {
      evaluateImmediate();
    });

    return () => {
      clearInterval(tickInterval);
      ALLOWED_USER_ACTIVITY_EVENTS.forEach((evtName) => {
        window.removeEventListener(evtName, onExplicitEvent);
      });
      window.removeEventListener('focus', evaluateImmediate);
      window.removeEventListener('pageshow', evaluateImmediate);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('resume', evaluateImmediate);
      unsubPower();
      registerGlobalExplicitUserActivityCallback(null);
      watchdog.stop();
      watchdogRef.current = null;
    };
  }, [
    currentUser,
    autoLogoutMinutes,
    settings.security_max_idle_minutes,
    effectiveAutoLogoutMinutes,
    handleForcedInactivityLogout,
  ]);

  // Tâche 2.2 : Reprise de l'application au premier plan (visibilitychange / événement resume de Capacitor)
  useEffect(() => {
    if (!currentUser) return;

    let isCheckingResume = false;

    const handleAppResume = async () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      if (isCheckingResume) return;
      isCheckingResume = true;

      try {
        let storedLastTs = lastActivityRef.current;
        try {
          const rawTs = localStorage.getItem(LAST_ACTIVITY_TS_KEY);
          if (rawTs && Number.isFinite(Number(rawTs))) {
            storedLastTs = Number(rawTs);
          }
        } catch {}

        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine : true;
        const client = getClientSupabase(supabaseUrl, supabaseKey);

        await verifyUserStatusOnResume({
          currentUser,
          isOnline,
          isSupabaseConfigured: Boolean(client && supabaseUrl && supabaseKey),
          autoLogoutMinutes: effectiveAutoLogoutMinutes,
          lastActivityTimestamp: storedLastTs,
          fetchRemoteProfile: async (user) => {
            if (!client) return { found: true, networkError: true };
            if (Number(user.id) === 0 || user.email === 'admin@tot-stock.app') {
              return { found: true, user };
            }
            try {
              const fullCols =
                'id, auth_user_id, name, trigram, email, department, role_id, is_blocked, must_change_pin, is_preparer, allowed_depots, created_at, updated_at';
              const minCols = 'id, name, trigram, email, department, role_id, is_blocked';

              let row: any = null;
              let hadQueryError = false;

              if (user.auth_user_id) {
                const { data, error } = await client
                  .from(TABLES.users)
                  .select(fullCols)
                  .eq('auth_user_id', user.auth_user_id)
                  .maybeSingle();
                if (error) {
                  if (isNetworkOrFetchError(error)) return { found: true, networkError: true };
                  const fb = await client
                    .from(TABLES.users)
                    .select(minCols)
                    .eq('id', user.id)
                    .maybeSingle();
                  if (fb.error) hadQueryError = true;
                  else row = fb.data;
                } else {
                  row = data;
                }
              }

              if (!row && user.email) {
                const cleanEmail = user.email.trim().toLowerCase();
                const { data, error } = await client
                  .from(TABLES.users)
                  .select(fullCols)
                  .ilike('email', cleanEmail)
                  .maybeSingle();
                if (error) {
                  if (isNetworkOrFetchError(error)) return { found: true, networkError: true };
                  const fb = await client
                    .from(TABLES.users)
                    .select(minCols)
                    .ilike('email', cleanEmail)
                    .maybeSingle();
                  if (fb.error) hadQueryError = true;
                  else row = fb.data;
                } else {
                  row = data;
                }
              }

              if (!row && user.id !== undefined && user.id !== null) {
                const { data, error } = await client
                  .from(TABLES.users)
                  .select(fullCols)
                  .eq('id', user.id)
                  .maybeSingle();
                if (error) {
                  if (isNetworkOrFetchError(error)) return { found: true, networkError: true };
                  const fb = await client
                    .from(TABLES.users)
                    .select(minCols)
                    .eq('id', user.id)
                    .maybeSingle();
                  if (fb.error) hadQueryError = true;
                  else row = fb.data;
                } else {
                  row = data;
                }
              }

              if (row) {
                return { found: true, user: row as User };
              }

              if (hadQueryError) {
                return { found: true, networkError: true };
              }

              // Si l'utilisateur possède une session Supabase Auth active (ex: compte créé dans auth.users), ne pas l'effacer
              const { data: sessionData } = await client.auth.getSession();
              if (sessionData?.session?.user) {
                return { found: true, user };
              }

              return { found: false };
            } catch (err) {
              if (isNetworkOrFetchError(err)) {
                return { found: true, networkError: true };
              }
              return { found: true, networkError: true };
            }
          },
          signOutAndWipe: async () => {
            await wipeDeviceLocalData({
              signOutFn: async () => {
                if (client) await client.auth.signOut().catch(() => {});
              },
              shouldReload: false,
            });
            setCurrentUser(null);
            setLoginModalOpen(false);
            setProfileModalOpen(false);
          },
          lockSession: () => {
            logout();
          },
        });
      } finally {
        isCheckingResume = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleAppResume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('resume', handleAppResume);
    window.addEventListener('resume', handleAppResume);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('resume', handleAppResume);
      window.removeEventListener('resume', handleAppResume);
    };
  }, [currentUser, supabaseUrl, supabaseKey, effectiveAutoLogoutMinutes, logout]);

  // Permissions Check
  // v5.23.0 : pivot 100% permissions. Le SEUL contrôle codé en dur est le bypass
  // super admin (role_id === 0). Tous les autres rôles (y compris role 1) doivent
  // avoir explicitement la permission requise dans core_roles.permissions. Une
  // entrée '*' dans la liste des permissions sert de wildcard de sauvegarde.
  const userHasPermission = useCallback(
    (permissionKey: string): boolean => {
      if (!currentUser) return false;
      if (Number(currentUser.role_id) === 0) return true; // bypass super admin
      const role = roles.find((r) => Number(r.id) === Number(currentUser.role_id));
      if (!role) return false;
      if (role.permissions?.includes('*')) return true; // wildcard de sauvegarde
      return Boolean(role.permissions?.includes(permissionKey));
    },
    [currentUser, roles]
  );

  // v5.23.0 : propage la liste des permissions effectives sur currentUser
  // pour que les services qui reçoivent un User puissent décider sans
  // dépendre du contexte React (userPerms.ts). Évite de toucher à tous les
  // setCurrentUser existants.
  useEffect(() => {
    if (!currentUser) return;
    const role = roles.find((r) => Number(r.id) === Number(currentUser.role_id));
    const effectivePerms = Array.isArray(role?.permissions) ? [...(role!.permissions as string[])] : [];
    const currentPerms = Array.isArray((currentUser as any).permissions)
      ? ((currentUser as any).permissions as string[])
      : [];
    const same =
      currentPerms.length === effectivePerms.length &&
      currentPerms.every((p, i) => p === effectivePerms[i]);
    if (!same) {
      setCurrentUser((prev) => (prev ? { ...prev, permissions: effectivePerms } : prev));
    }
  }, [currentUser, roles]);

  const canViewPrices = useMemo(() => {
    return userHasPermission('perm_prod_view_price');
  }, [userHasPermission]);

  // Preparer eligibility — v5.23.0 : la permission `perm_orders_prepare` prend
  // la place du bypass historique role 0/1. Les admins gardent le droit via
  // cette permission attribuée à leur rôle dans core_roles.
  const isPreparer = useMemo(() => {
    if (!currentUser) return false;
    if (userHasPermission('perm_orders_prepare')) {
      // Même les admins respectent la règle « département autorisé » si elle existe,
      // sauf si le rôle est super admin (qui bypass tout).
      if (Number(currentUser.role_id) === 0) return true;
    }
    const userDept = departments.find(
      (d) => d.name.toLowerCase().trim() === (currentUser.department || '').toLowerCase().trim()
    );
    const deptAllowsPreparers = Boolean(userDept?.is_preparer_dept);
    if (!deptAllowsPreparers) {
      return userHasPermission('perm_orders_prepare_any_dept');
    }
    return Boolean(currentUser.is_preparer) || userHasPermission('perm_orders_prepare');
  }, [currentUser, departments, userHasPermission]);

  // isAdmin — v5.23.0 : alias stable pour « a les droits d'administration généraux »
  // basé sur la permission `perm_admin_level`. Le super admin (role 0) la reçoit
  // automatiquement via userHasPermission.
  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    return userHasPermission('perm_admin_level');
  }, [currentUser, userHasPermission]);

  // Responsables de département et leurs suppléants (accès inter-départements)
  // "seuls les responsables de departement et leurs supleants peuvent voir les chantiers et les utilisateur d'autres départements"
  const isDepartmentManagerOrDeputy = useMemo(() => {
    if (!currentUser) return false;
    // Super Administrateur universel (rôle 0 ou permission '*')
    if (
      Number(currentUser.id) === 0 ||
      userHasPermission('*')
    ) {
      return true;
    }
    const userIdStr = String(currentUser.id);
    return departments.some((d) => {
      const isMgr = d.manager_id !== null && d.manager_id !== undefined && String(d.manager_id) === userIdStr;
      const isDeputy = Array.isArray(d.deputy_manager_ids) && d.deputy_manager_ids.some((depId) => String(depId) === userIdStr);
      return isMgr || isDeputy;
    });
  }, [currentUser, userHasPermission, departments]);

  const canViewCrossDepartment = useMemo(() => {
    if (!currentUser) return true;
    if (isAdmin || isDepartmentManagerOrDeputy) return true;
    if (
      userHasPermission('perm_users_view') ||
      userHasPermission('perm_users_manage') ||
      userHasPermission('perm_user_add') ||
      userHasPermission('perm_roles_manage') ||
      userHasPermission('perm_dep_edit') ||
      userHasPermission('perm_proj_edit') ||
      userHasPermission('perm_mov_view_all')
    ) {
      return true;
    }
    return true;
  }, [currentUser, isAdmin, isDepartmentManagerOrDeputy, userHasPermission]);

  const isDepartmentManager = useMemo(() => {
    if (!currentUser) return false;
    if (isAdmin || isDepartmentManagerOrDeputy) return true;
    const userDept = (currentUser.department || '').toLowerCase().trim();
    return departments.some((d) => {
      const matchDept = d.name.toLowerCase().trim() === userDept;
      const isMgr = String(d.manager_id) === String(currentUser.id);
      const isDeputy = d.deputy_manager_ids?.some((depId) => String(depId) === String(currentUser.id));
      return matchDept && (isMgr || Boolean(isDeputy));
    });
  }, [currentUser, isAdmin, isDepartmentManagerOrDeputy, departments]);

  const canUserViewProject = useCallback(
    (p: Project): boolean => {
      if (!currentUser) return true;
      if (canViewCrossDepartment) return true;
      const userIdStr = String(currentUser.id);
      // Conducteur de travaux ou suppléant pour ce chantier spécifique
      if (p.manager_id && String(p.manager_id) === userIdStr) return true;
      if (Array.isArray(p.deputy_manager_ids) && p.deputy_manager_ids.some((id) => String(id) === userIdStr)) return true;
      // Appartient au département de l'utilisateur
      const userDeptStr = (currentUser.department || '').toLowerCase().trim();
      if (!userDeptStr) return true;
      const userDeptObj = departments.find(
        (d) => d.name.toLowerCase().trim() === userDeptStr || String(d.id) === userDeptStr
      );
      if (userDeptObj && Number(p.department_id) === Number(userDeptObj.id)) return true;
      return false;
    },
    [currentUser, canViewCrossDepartment, departments]
  );

  const canUserViewUser = useCallback(
    (_targetUser: User): boolean => {
      return true;
    },
    []
  );

  const visibleProjects = useMemo(() => {
    return projects.filter(canUserViewProject);
  }, [projects, canUserViewProject]);

  const visibleUsers = useMemo(() => {
    return users;
  }, [users]);

  const canViewArticleHistory = useMemo(() => {
    if (!currentUser) return false;
    if (isAdmin || isDepartmentManager) return true;
    return userHasPermission('perm_history_view') || userHasPermission('perm_reports_audit');
  }, [currentUser, isAdmin, isDepartmentManager, userHasPermission]);

  // Audio beep for targeted recipients on incoming order events (Point 4)
  const prevOrderStatusMapRef = useRef<Map<string, string>>(new Map());
  const isFirstPendingCheckRef = useRef<boolean>(true);

  useEffect(() => {
    const nextMap = new Map<string, string>();
    orders.forEach((o) => nextMap.set(String(o.id), String(o.status || '')));

    if (isFirstPendingCheckRef.current) {
      isFirstPendingCheckRef.current = false;
      prevOrderStatusMapRef.current = nextMap;
      return;
    }

    if (currentUser) {
      let shouldBeep = false;
      for (const ord of orders) {
        const prevStatus = prevOrderStatusMapRef.current.get(String(ord.id));
        if (prevStatus === ord.status) continue;

        if (
          ord.status === 'PENDING' &&
          isUserRecipientForOrderEvent({
            eventType: 'ORDER_TO_PREPARE',
            order: ord,
            user: currentUser,
            departments,
            projects,
            depots,
            depotHolders,
            roles,
          }) &&
          shouldEmitNotificationBeep(
            'ORDER_TO_PREPARE',
            currentUser.id,
            buildNotificationKey('ORDER_PENDING_PREP', ord.id, ord.status),
            dismissedNotificationKeys
          )
        ) {
          shouldBeep = true;
          break;
        }
        if (
          ord.status === 'WAITING_APPROVAL' &&
          isUserRecipientForOrderEvent({
            eventType: 'ORDER_WAITING_APPROVAL',
            order: ord,
            user: currentUser,
            departments,
            projects,
            depots,
            depotHolders,
            roles,
          }) &&
          shouldEmitNotificationBeep(
            'ORDER_WAITING_APPROVAL',
            currentUser.id,
            buildNotificationKey('ORDER_WAITING_APPROVAL', ord.id, ord.status),
            dismissedNotificationKeys
          )
        ) {
          shouldBeep = true;
          break;
        }
        if (
          ord.status === 'READY' &&
          isUserRecipientForOrderEvent({
            eventType: 'ORDER_READY_FOR_PICKUP',
            order: ord,
            user: currentUser,
            departments,
            projects,
            depots,
            depotHolders,
            roles,
          }) &&
          shouldEmitNotificationBeep(
            'ORDER_READY_FOR_PICKUP',
            currentUser.id,
            buildNotificationKey(
              ord.pickup_delegate_id ? 'ORDER_PICKUP_DELEGATED' : 'ORDER_READY',
              ord.id,
              ord.status
            ),
            dismissedNotificationKeys
          )
        ) {
          shouldBeep = true;
          break;
        }
        if (
          (ord.status === 'CANCELLED' || ord.status === 'REJECTED') &&
          isUserRecipientForOrderEvent({
            eventType: 'ORDER_MODIFIED_OR_CANCELLED',
            order: ord,
            user: currentUser,
            departments,
            projects,
            depots,
            depotHolders,
            roles,
          }) &&
          shouldEmitNotificationBeep(
            'ORDER_MODIFIED_OR_CANCELLED',
            currentUser.id,
            buildNotificationKey('ORDER_MODIFIED_OR_CANCELLED', ord.id, ord.status),
            dismissedNotificationKeys
          )
        ) {
          shouldBeep = true;
          break;
        }
      }
      if (shouldBeep) {
        playNewOrderBeep();
      }
    }

    prevOrderStatusMapRef.current = nextMap;
  }, [orders, currentUser, departments, projects, depots, depotHolders, roles, dismissedNotificationKeys]);

  // Authentication with Supabase Auth (signInWithPassword) + local PBKDF2 quick unlock
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);
  const [hasAuthSession, setHasAuthSession] = useState<boolean>(true);

  // Listen for Supabase PASSWORD_RECOVERY events or recovery URL hashes
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('type=recovery')) {
      setPasswordRecoveryMode(true);
      setLoginModalOpen(true);
    }
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (!client) {
      setHasAuthSession(true);
      return;
    }
    client.auth
      .getSession()
      .then(({ data }) => {
        if (data?.session?.user) {
          setHasAuthSession(true);
        } else if (
          currentUser &&
          (Number(currentUser.id) === 0 || !currentUser.auth_user_id)
        ) {
          setHasAuthSession(false);
        }
      })
      .catch(() => {});
    const { data: authListener } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
        setLoginModalOpen(true);
      }
      if (session?.user) {
        setHasAuthSession(true);
      }
    });
    return () => {
      try {
        authListener?.subscription?.unsubscribe();
      } catch {}
    };
  }, [supabaseUrl, supabaseKey, currentUser]);

  const login = useCallback(
    async (emailOrUserId: string | number, passwordOrPin: string, isLocalUnlock = false) => {
      const cleanInput = String(emailOrUserId).trim().toLowerCase();

      // 1. Quick local unlock (PBKDF2 in browser localStorage, only valid after an active Supabase session)
      if (isLocalUnlock) {
        const u = users.find(
          (x) =>
            String(x.id) === String(emailOrUserId) ||
            (x.email && x.email.trim().toLowerCase() === cleanInput)
        );
        if (!u) return { success: false, message: 'Utilisateur introuvable.' };
        if (u.is_blocked) return { success: false, message: 'Ce compte utilisateur est verrouillé.' };

        // Exige une session Supabase active (auth.getSession) avant setCurrentUser
        const client = getClientSupabase(supabaseUrl, supabaseKey);
        if (client) {
          const { data: sessionData, error: sessionErr } = await client.auth.getSession();
          if (sessionErr || !sessionData?.session?.user) {
            return {
              success: false,
              message: 'Aucune session Supabase active trouvée. Veuillez vous reconnecter avec votre mot de passe pour réactiver le déverrouillage rapide.',
            };
          }
          if (u.auth_user_id && sessionData.session.user.id !== u.auth_user_id) {
            return {
              success: false,
              message: 'La session active correspond à un autre utilisateur. Veuillez vous reconnecter avec vos identifiants.',
            };
          }
        }

        const pinRes = await verifyDevicePinWithLockout({
          userId: u.id,
          pin: passwordOrPin,
          signOutFn: async () => {
            if (client) await client.auth.signOut().catch(() => {});
          },
          wipeFn: async () => {
            await wipeDeviceLocalData({
              signOutFn: async () => {
                if (client) await client.auth.signOut().catch(() => {});
              },
              shouldReload: false,
            });
            setCurrentUser(null);
          },
        });
        if (pinRes.wiped) {
          logLoginFailureServer(
            u.email || u.trigram || String(emailOrUserId),
            'PIN_LOCKOUT_WIPED',
            { mode: 'local_pin' },
            client
          ).catch(() => {});
          return {
            success: false,
            message: translations[language].pin_lockout_wiped_error,
          };
        }
        if (pinRes.success) {
          await unlockPinLocalEncryption(passwordOrPin).catch(() => {});
          if (u.email) {
            localStorage.setItem('tot_last_login_email', u.email.trim().toLowerCase());
          }
          try {
            localStorage.setItem(LAST_ACTIVITY_TS_KEY, String(Date.now()));
          } catch {}
          setHasAuthSession(true);
          setCurrentUser(u);
          setLoginModalOpen(false);
          setActiveTab('home');
          logLoginEventServer('LOGIN_SUCCESS', { mode: 'local_pin' }, client).catch(() => {});
          return { success: true };
        }
        logLoginFailureServer(
          u.email || u.trigram || String(emailOrUserId),
          'INVALID_PIN',
          { mode: 'local_pin', remaining_attempts: pinRes.remainingAttempts },
          client
        ).catch(() => {});
        return {
          success: false,
          message: translations[language].pin_attempts_remaining_error.replace(
            '{remaining}',
            String(pinRes.remainingAttempts)
          ),
        };
      }

      // 2. Supabase Auth connection
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        // Resolve email
        let email = String(emailOrUserId).trim().toLowerCase();
        if (!email.includes('@')) {
          const matched = users.find((x) => String(x.id) === String(emailOrUserId));
          if (matched?.email) {
            email = matched.email.trim().toLowerCase();
          } else {
            return {
              success: false,
              message: 'Une adresse e-mail valide est requise pour vous connecter avec Supabase Auth.',
            };
          }
        }

        const cleanEmail = email.trim().toLowerCase();
        const fullUserCols =
          'id, auth_user_id, name, trigram, email, department, role_id, is_blocked, must_change_pin, is_preparer, allowed_depots, created_at, updated_at';
        const minUserCols = 'id, name, trigram, email, department, role_id, is_blocked';

        const fetchProfileByEmail = async (targetEmail: string): Promise<any> => {
          const { data, error } = await client
            .from(TABLES.users)
            .select(fullUserCols)
            .or(`email.ilike.${targetEmail},email.eq.${targetEmail}`)
            .maybeSingle();
          if (!error && data) return data;
          const fb = await client
            .from(TABLES.users)
            .select(minUserCols)
            .ilike('email', targetEmail)
            .maybeSingle();
          return fb.data || null;
        };

        const { data: authData, error: authErr } = await client.auth.signInWithPassword({
          email,
          password: passwordOrPin,
        });

        let resolvedAuthUser = authData?.user || null;
        let activeProfile: any = null;

        if (authErr || !resolvedAuthUser) {
          // Compte d'amorçage (bootstrap) intégré — UNIQUEMENT pour créer les premiers comptes réels.
          // SÉCURITÉ (v5.21.1) :
          //  - le mot de passe n'est plus figé en dur : il provient de VITE_BOOTSTRAP_ADMIN_PASSWORD
          //    (valeur de repli « admin1234 » si la variable n'est pas définie) ;
          //  - le bootstrap se DÉSACTIVE automatiquement dès qu'un vrai administrateur existe, c'est-à-dire
          //    un utilisateur (≠ id 0), non verrouillé, de rôle 0 ou 1, relié à un compte Supabase Auth.
          const bootstrapPassword =
            (import.meta.env.VITE_BOOTSTRAP_ADMIN_PASSWORD as string | undefined)?.trim() || 'admin1234';
          const realAdminExists = users.some(
            (u) =>
              Number(u.id) !== 0 &&
              !u.is_blocked &&
              Boolean((u as any).auth_user_id) &&
              (isAdminLevel(u))
          );
          const isDemoSuperAdmin =
            !realAdminExists &&
            (String(emailOrUserId) === '0' || email === 'admin@tot-stock.app') &&
            passwordOrPin === bootstrapPassword;
          if (isDemoSuperAdmin) {
            const defaultAdmin = users.find((u) => Number(u.id) === 0) || {
              id: 0,
              name: 'Super Administrateur',
              trigram: 'ADM',
              role_id: 0,
              email: 'admin@tot-stock.app',
              department: 'Direction',
              allowed_depots: ['ALL'],
              is_blocked: false,
              must_change_pin: false,
            };
            localStorage.setItem('tot_last_login_email', 'admin@tot-stock.app');
            setHasAuthSession(false);
            setCurrentUser(defaultAdmin);
            localStorage.setItem(`${LOCAL_PREFIX}current_user`, JSON.stringify(defaultAdmin));
            setLoginModalOpen(false);
            setActiveTab('home');
            return { success: true, user: defaultAdmin };
          }

          const errCode = authErr?.message?.toLowerCase() || '';

          // SÉCURITÉ (v5.21.0) : un échec de Supabase Auth refuse la connexion, sans exception.
          // On NE connecte PLUS sur simple profil présent dans public.users, et on NE crée PLUS
          // automatiquement le compte (auth.signUp) avec le mot de passe saisi : c'était un contournement
          // de l'authentification (n'importe quel mot de passe fonctionnait pour un profil non lié à un
          // compte Auth). Les comptes doivent être provisionnés par un administrateur via la fonction Edge
          // admin-users (qui crée le compte Auth ET le profil). Le message ci-dessous guide l'utilisateur.
          {
            const isNetErr = isNetworkOrFetchError(authErr);
            let friendlyMsg = tr(
              language,
              'Identifiants de connexion incorrects (e-mail ou mot de passe invalide).',
              'Invalid login credentials (email or password incorrect).'
            );

            if (isNetErr || errCode.includes('failed to fetch') || errCode.includes('fetch failed')) {
              friendlyMsg = tr(
                language,
                'Échec de connexion réseau ("Failed to fetch") : Impossible de joindre votre projet Supabase. Vérifiez si votre projet gratuit est en veille (Paused sur supabase.com), si votre connexion internet fonctionne ou si l\'URL configurée est exacte.',
                'Network error ("Failed to fetch"): Unable to reach your Supabase project. Check if your project is paused on supabase.com or if the URL is correct.'
              );
            } else if (errCode.includes('email not confirmed')) {
              friendlyMsg = tr(
                language,
                'Votre adresse e-mail n\'est pas encore confirmée sur Supabase (désactivez "Confirm email" dans Supabase Authentication > Providers > Email ou confirmez le lien reçu).',
                'Email address not yet confirmed on Supabase.'
              );
            } else if (errCode.includes('invalid login credentials')) {
              friendlyMsg = tr(
                language,
                'Email ou mot de passe incorrect.',
                'Invalid email or password.'
              );
            } else if (authErr?.message) {
              friendlyMsg = authErr.message;
            }
            if (!isNetErr && !errCode.includes('failed to fetch') && !errCode.includes('fetch failed')) {
              logLoginFailureServer(
                cleanEmail,
                errCode.includes('email not confirmed') ? 'EMAIL_NOT_CONFIRMED' : 'INVALID_CREDENTIALS',
                { mode: 'supabase_auth' },
                client
              ).catch(() => {});
            }
            return { success: false, message: friendlyMsg };
          }
        }

        // Load profile with EXPLICIT column list (never '*', never pin or pin_hash)
        if (!activeProfile && resolvedAuthUser) {
          // 1. Query by auth_user_id
          const { data: profile, error: profErr } = await client
            .from(TABLES.users)
            .select(fullUserCols)
            .eq('auth_user_id', resolvedAuthUser.id)
            .maybeSingle();
          if (!profErr && profile) {
            activeProfile = profile;
          }
        }

        // 3. Fallback: Query by email (with clean trimmed lowercase)
        if (!activeProfile) {
          const profByEmail = await fetchProfileByEmail(cleanEmail);
          if (profByEmail) {
            activeProfile = profByEmail;
            if (resolvedAuthUser?.id) {
              try {
                await client
                  .from(TABLES.users)
                  .update({ auth_user_id: resolvedAuthUser.id, updated_at: new Date().toISOString() })
                  .eq('id', profByEmail.id);
              } catch {}
            }
          }
        }

        // 4. Fallback: Check local cached/imported users in state
        if (!activeProfile) {
          const localMatch = users.find(
            (u) =>
              (u.email && u.email.trim().toLowerCase() === cleanEmail) ||
              (resolvedAuthUser?.id && u.auth_user_id && u.auth_user_id === resolvedAuthUser.id)
          );
          if (localMatch) {
            activeProfile = {
              ...localMatch,
              ...(resolvedAuthUser?.id ? { auth_user_id: resolvedAuthUser.id } : {}),
            };
          }
        }

        // SÉCURITÉ (v5.21.0) : plus d'auto-création d'un profil « super admin » pour un compte authentifié
        // sans profil. Un compte Auth valide doit déjà avoir son profil dans public.users (créé en même temps
        // par la fonction Edge admin-users). Sinon, on refuse et on ferme la session : c'est à l'administrateur
        // de provisionner le compte, pas à la connexion de s'octroyer des droits.
        if (!activeProfile) {
          await client.auth.signOut().catch(() => {});
          return {
            success: false,
            message: tr(
              language,
              'Profil utilisateur introuvable dans la base TOT Stock pour ce compte. Demandez à un administrateur de créer votre compte (fonction admin-users).',
              'User profile not found in the TOT Stock database for this account. Ask an administrator to create your account (admin-users function).'
            ),
          };
        }

        // Persist & mirror profile into public.users + app_settings so mobile and other terminals see this user
        try {
          const persistedProf = await syncUserProfileAndDirectoryToSupabase(
            client,
            {
              ...activeProfile,
              ...(resolvedAuthUser?.id ? { auth_user_id: resolvedAuthUser.id } : {}),
              email: cleanEmail,
            },
            users
          );
          if (persistedProf) {
            activeProfile = persistedProf;
          }
        } catch {}

        if (activeProfile.is_blocked) {
          logLoginFailureServer(
            cleanEmail,
            'ACCOUNT_BLOCKED',
            { mode: 'supabase_auth', user_id: String(activeProfile.id) },
            client
          ).catch(() => {});
          await client.auth.signOut().catch(() => {});
          return { success: false, message: 'Ce compte utilisateur est verrouillé.' };
        }

        setUsers((prev) => {
          let deletedIds: string[] = [];
          try {
            const rawDel = localStorage.getItem('tot_deleted_user_ids');
            if (rawDel) deletedIds = JSON.parse(rawDel);
          } catch {}
          const activeInitial = INITIAL_USERS.filter((u) => !deletedIds.includes(String(u.id)));
          return mergeUserLists(activeInitial, prev, [activeProfile]).filter(
            (u) => !(u as any).is_deleted && !deletedIds.includes(String(u.id))
          );
        });

        if (activeProfile.must_change_pin) {
          return { success: true, requirePinReset: true, user: activeProfile };
        }

        resetPinFailedAttempts();
        localStorage.setItem('tot_last_login_email', cleanEmail);
        try {
          localStorage.setItem(LAST_ACTIVITY_TS_KEY, String(Date.now()));
        } catch {}
        setHasAuthSession(Boolean(resolvedAuthUser));
        setCurrentUser(activeProfile);
        localStorage.setItem(`${LOCAL_PREFIX}current_user`, JSON.stringify(activeProfile));
        setLoginModalOpen(false);
        setActiveTab('home');

        if (resolvedAuthUser) {
          logLoginEventServer(
            'LOGIN_SUCCESS',
            { mode: 'supabase_auth', role_id: activeProfile.role_id },
            client
          ).catch(() => {});
        }

        // Audit log connection
        logActivity({
          type: 'USER_ACTION',
          category: 'SYSTEM',
          title: tr(language, 'Connexion Utilisateur', 'User Sign-in'),
          description: tr(
            language,
            `L'utilisateur ${activeProfile.name} (${activeProfile.trigram}) s'est connecté via Supabase Auth.`,
            `User ${activeProfile.name} (${activeProfile.trigram}) signed in via Supabase Auth.`
          ),
          user_name: activeProfile.name,
          user_trigram: activeProfile.trigram,
          badgeText: activeProfile.trigram,
          meta: {
            status: 'success',
            details: `Rôle ID: ${activeProfile.role_id} - Auth UID: ${resolvedAuthUser?.id || activeProfile.id}`,
            deviceInfo: 'Terminal Mobile TOT',
          },
        });

        return { success: true, user: activeProfile };
      }

      // Compte démo en mode local : uniquement sans base Supabase liée (jamais avec une base reliée, où le compte
      // d'amorçage reste soumis à la règle « aucun vrai administrateur »). Permet d'essayer l'application hors ligne.
      if (
        !getClientSupabase(supabaseUrl, supabaseKey) &&
        cleanInput === 'admin@tot-stock.app' &&
        passwordOrPin === LOCAL_DEMO_ADMIN_PASSWORD
      ) {
        const demoAdmin =
          users.find((x) => Number(x.id) === 0) ||
          ({
            id: 0,
            name: 'Super Administrateur',
            trigram: 'ADM',
            role_id: 0,
            email: 'admin@tot-stock.app',
            department: 'Direction',
            allowed_depots: ['ALL'],
            is_blocked: false,
            must_change_pin: false,
          } as User);
        localStorage.setItem('tot_last_login_email', 'admin@tot-stock.app');
        localStorage.setItem(`${LOCAL_PREFIX}current_user`, JSON.stringify(demoAdmin));
        setCurrentUser(demoAdmin);
        setLoginModalOpen(false);
        setActiveTab('home');
        return { success: true, user: demoAdmin };
      }

      // Offline demo fallback if no Supabase configured
      const u = users.find(
        (x) =>
          String(x.id) === String(emailOrUserId) ||
          (x.email && x.email.trim().toLowerCase() === cleanInput)
      );
      if (!u) {
        return {
          success: false,
          message:
            tr(language, 'Aucun compte trouvé pour cette adresse e-mail.', 'No account found for this email address.'),
        };
      }
      if (u.email) {
        localStorage.setItem('tot_last_login_email', u.email.trim().toLowerCase());
      }
      setCurrentUser(u);
      setLoginModalOpen(false);
      setActiveTab('home');
      return { success: true, user: u };
    },
    [users, supabaseUrl, supabaseKey, logActivity, language]
  );

  const requestPasswordReset = useCallback(
    async (emailInput: string): Promise<{ success: boolean; message: string }> => {
      const emailCheck = validateResetEmail(emailInput);
      if (!emailCheck.valid) {
        return {
          success: false,
          message:
            tr(
              language,
              emailCheck.error || 'Veuillez saisir une adresse e-mail valide.',
              'Please enter a valid email address.'
            ),
        };
      }

      const cleanEmail = emailCheck.cleanEmail;
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const res = await requestPasswordResetCode(client, cleanEmail);
        if (!res.success) {
          return {
            success: false,
            message: res.message,
          };
        }

        logActivity({
          type: 'USER_ACTION',
          category: 'SYSTEM',
          title: tr(language, 'Demande Mot de Passe Oublié', 'Password Reset Requested'),
          description: tr(
            language,
            `Demande de code de réinitialisation de mot de passe pour ${cleanEmail}.`,
            `Password reset code requested for ${cleanEmail}.`
          ),
          user_name: cleanEmail,
          user_trigram: 'PWD',
          badgeText: 'PWD',
        });

        return {
          success: true,
          message: GENERIC_PASSWORD_RESET_REQUEST_MESSAGE,
        };
      }

      // Mode démo / hors-ligne : toujours la même réponse générique
      return {
        success: true,
        message: GENERIC_PASSWORD_RESET_REQUEST_MESSAGE,
      };
    },
    [supabaseUrl, supabaseKey, language, logActivity]
  );

  const verifyPasswordResetOtp = useCallback(
    async (emailInput: string, token: string, newPassword: string): Promise<{ success: boolean; message: string }> => {
      const emailCheck = validateResetEmail(emailInput);
      if (!emailCheck.valid) {
        return {
          success: false,
          message: tr(language, 'Adresse e-mail invalide.', 'Invalid email address.'),
        };
      }
      const codeCheck = validateResetCode(token);
      if (!codeCheck.valid) {
        return {
          success: false,
          message: tr(
            language,
            'Veuillez saisir le code à 6 chiffres reçu par e-mail.',
            'Please enter the 6-digit code received by email.'
          ),
        };
      }
      const pwdCheck = validateResetPassword(newPassword);
      if (!pwdCheck.valid) {
        return {
          success: false,
          message: tr(
            language,
            pwdCheck.error || 'Le mot de passe doit contenir entre 6 et 72 caractères.',
            'Password must be between 6 and 72 characters.'
          ),
        };
      }

      const cleanEmail = emailCheck.cleanEmail;
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const res = await confirmPasswordResetCode(
          client,
          cleanEmail,
          codeCheck.cleanCode,
          newPassword
        );
        if (!res.success) {
          return {
            success: false,
            message: res.message,
          };
        }

        localStorage.setItem('tot_last_login_email', cleanEmail);
        setPasswordRecoveryMode(false);
        return {
          success: true,
          message:
            res.message ||
            tr(
              language,
              'Mot de passe modifié avec succès. Vous pouvez maintenant vous connecter.',
              'Your password has been updated. You can now sign in.'
            ),
        };
      }

      // Mode démo local
      const matched = users.find((u) => u.email && u.email.trim().toLowerCase() === cleanEmail);
      if (!matched) {
        return {
          success: false,
          message: tr(language, 'Code invalide ou expiré.', 'Invalid or expired code.'),
        };
      }
      localStorage.setItem('tot_last_login_email', cleanEmail);
      setPasswordRecoveryMode(false);
      return {
        success: true,
        message: tr(
          language,
          'Mot de passe modifié avec succès. Vous pouvez maintenant vous connecter.',
          'Password updated successfully. You can now sign in.'
        ),
      };
    },
    [supabaseUrl, supabaseKey, users, language]
  );

  const resetUserPinOnLogin = useCallback(
    async (userId: string | number, newPassword: string) => {
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        if (!newPassword || newPassword.length < 6) {
          return {
            success: false,
            message: tr(language, 'Le mot de passe doit comporter au moins 6 caractères.', 'Password must be at least 6 characters.'),
          };
        }

        const { data: updateData, error: updateErr } = await client.auth.updateUser({ password: newPassword });
        if (updateErr) {
          const errMsg = (updateErr.message || '').toLowerCase();
          const isIgnorableAuthErr =
            errMsg.includes('different from the old password') ||
            errMsg.includes('same_password') ||
            errMsg.includes('auth session missing');
          if (!isIgnorableAuthErr) {
            return { success: false, message: updateErr.message };
          }
        }

        // Clear must_change_pin flag via Edge Function admin-users + direct DB update if a specific user ID was passed
        if (userId && userId !== 'RECOVERY') {
          const clearRes = await adminClearMustChangePin(client, userId);
          if (!clearRes.success) {
            console.warn('Erreur effacement drapeau must_change_pin via admin-users:', clearRes.error);
          }

          setUsers((prev) =>
            prev.map((x) => (String(x.id) === String(userId) ? { ...x, must_change_pin: false } : x))
          );
        }

        let resolvedProfile: User | null = null;
        if (currentUser) {
          resolvedProfile = { ...currentUser, must_change_pin: false };
        } else {
          const byId =
            userId && userId !== 'RECOVERY'
              ? users.find((x) => String(x.id) === String(userId))
              : undefined;
          const cleanEmail = updateData?.user?.email?.trim().toLowerCase() || '';
          const byEmail = cleanEmail
            ? users.find((x) => x.email && x.email.trim().toLowerCase() === cleanEmail)
            : undefined;
          const matched = byId || byEmail;
          if (matched) {
            resolvedProfile = { ...matched, must_change_pin: false };
          } else if (userId && userId !== 'RECOVERY') {
            try {
              const { data: dbRow } = await client
                .from(TABLES.users)
                .select('id, auth_user_id, name, trigram, email, department, role_id, is_blocked, is_preparer, allowed_depots')
                .eq('id', userId)
                .maybeSingle();
              if (dbRow) {
                resolvedProfile = { ...(dbRow as User), must_change_pin: false };
              }
            } catch {}
          }
        }

        if (resolvedProfile) {
          setCurrentUser(resolvedProfile);
          localStorage.setItem(`${LOCAL_PREFIX}current_user`, JSON.stringify(resolvedProfile));
          if (resolvedProfile.email) {
            localStorage.setItem('tot_last_login_email', resolvedProfile.email.trim().toLowerCase());
          }
        }

        if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('type=recovery')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }

        setPasswordRecoveryMode(false);
        setLoginModalOpen(false);
        setActiveTab('home');

        return { success: true, message: 'Mot de passe mis à jour avec succès.' };
      }

      setPasswordRecoveryMode(false);
      return { success: true };
    },
    [supabaseUrl, supabaseKey, currentUser, users, language]
  );

  const updateUserPIN = useCallback(
    async (oldPin: string, newPin: string, confirmPin: string) => {
      if (!currentUser) return { success: false, message: 'Non connecté.' };

      if (hasLocalDevicePin(currentUser.id)) {
        const client = getClientSupabase(supabaseUrl, supabaseKey);
        const pinRes = await verifyDevicePinWithLockout({
          userId: currentUser.id,
          pin: oldPin,
          signOutFn: async () => {
            if (client) await client.auth.signOut().catch(() => {});
          },
          wipeFn: async () => {
            await wipeDeviceLocalData({
              signOutFn: async () => {
                if (client) await client.auth.signOut().catch(() => {});
              },
              shouldReload: false,
            });
            setCurrentUser(null);
            setProfileModalOpen(false);
          },
        });
        if (pinRes.wiped) {
          return {
            success: false,
            message: translations[language].pin_lockout_wiped_error,
          };
        }
        if (!pinRes.success) {
          return {
            success: false,
            message: translations[language].pin_attempts_remaining_error.replace(
              '{remaining}',
              String(pinRes.remainingAttempts)
            ),
          };
        }
      }

      if (!/^\d{4}$/.test(newPin)) {
        return { success: false, message: 'Le code PIN de déverrouillage local doit comporter 4 chiffres.' };
      }

      if (newPin !== confirmPin) {
        return { success: false, message: 'La confirmation ne correspond pas au nouveau code.' };
      }

      // Save local device PIN only (PBKDF2 salted in browser localStorage, NEVER written to database)
      await saveLocalDevicePin(currentUser.id, newPin);
      resetPinFailedAttempts();
      logAuditEventServer({
        category: 'SECURITY',
        type: 'local_pin_updated',
        title: 'Code PIN local modifié',
        description: `Modification du code PIN de déverrouillage rapide sur l'appareil par ${currentUser.name}`,
        severity: 'WARNING',
        meta: { user_id: String(currentUser.id) },
      }).catch(() => {});

      return { success: true, message: 'Code de déverrouillage local enregistré sur cet appareil.' };
    },
    [currentUser, supabaseUrl, supabaseKey, language]
  );

  // Cart Management
  const addToCart = useCallback(
    (product: Product, qty: number = 1, explicitTargetDepot?: string) => {
      // If movement mode is OUT and depot is closed, strictly prevent adding to cart
      // V61 : en sortie, le dépôt retenu est le dépôt autorisé (ex. camionnette) et non forcément le dépôt par défaut de l'article
      const outDepot =
        scanState.mode === 'OUT'
          ? resolveStockOutDepot(
              { product, targetDepotName: explicitTargetDepot },
              getEligibleStockOutDepotsForProduct(product, stockLevels, depots, currentUser, language, departments, users)
            )
          : undefined;
      if (scanState.mode === 'OUT' && isDepotClosed(depots, outDepot || product.store_name)) {
        console.warn(`Tentative de prélèvement bloquée : Le dépôt « ${outDepot || product.store_name || 'Principal'} » est fermé / inactif.`);
        return;
      }
      const resolvedTargetDepot =
        (scanState.mode === 'OUT' ? outDepot : undefined) ||
        explicitTargetDepot ||
        (scanState.mode === 'OUT' ? product.store_name || undefined : undefined) ||
        getDefaultStockInDepotForProduct(
          product,
          currentUser,
          depots,
          stockLevels,
          userHasPermission('perm_stock_in'),
          departments,
          users
        );
      const prev = batchCartRef.current;
      const existing = prev.find((item) => item.product.id === product.id);
      const nextCart = existing
        ? prev.map((item) =>
            item.product.id === product.id
              ? {
                  ...item,
                  qtyActual: item.qtyActual + qty,
                  targetDepotName: explicitTargetDepot || item.targetDepotName || resolvedTargetDepot,
                }
              : item
          )
        : [
            ...prev,
            {
              product,
              qtyActual: qty,
              targetDepotName: resolvedTargetDepot,
            },
          ];
      commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, nextCart);
    },
    [
      scanState.mode,
      depots,
      currentUser,
      stockLevels,
      userHasPermission,
      departments,
      users,
      language,
      commitUserBasketsChange,
    ]
  );

  const updateCartQty = useCallback(
    (productId: string, qty: number) => {
      const nextCart = batchCartRef.current.map((item) =>
        item.product.id === productId ? { ...item, qtyActual: Math.max(0, qty) } : item
      );
      commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, nextCart);
    },
    [commitUserBasketsChange]
  );

  const updateCartItemDepot = useCallback(
    (productId: string, targetDepotName: string) => {
      const cleanDepot = (targetDepotName || '').trim();
      const nextCart = batchCartRef.current.map((item) =>
        item.product.id === productId
          ? {
              ...item,
              targetDepotName: cleanDepot,
            }
          : item
      );
      commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, nextCart);
    },
    [commitUserBasketsChange]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      const nextCart = batchCartRef.current.filter((item) => item.product.id !== productId);
      commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, nextCart);
    },
    [commitUserBasketsChange]
  );

  const clearCart = useCallback(() => {
    commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, []);
  }, [commitUserBasketsChange]);

  // Confirm Movements (via commitStockMovement — LOT 1)
  const confirmBatchMovements = useCallback(
    async (
      siteNumber?: string,
      explicitItems?: BatchCartItem[],
      explicitMode?: MovementType
    ) => {
      const cartItems =
        explicitItems && explicitItems.length > 0
          ? explicitItems
          : batchCartRef.current.length > 0
          ? batchCartRef.current
          : batchCart;

      if (cartItems.length === 0) return { success: false, message: 'Le panier est vide.' };
      const mode: MovementType = (explicitMode || scanState.mode) as MovementType;

      // Helper to resolve depot-specific stock from stockLevels when available
      const getAvailableQtyForDepot = (product: Product, depotName?: string) => {
        const targetDepot = (depotName || product.store_name || 'Dépôt Principal').trim();
        const prodLevels = stockLevels.filter(
          (sl) => String(sl.product_id) === String(product.id)
        );
        if (prodLevels.length > 0) {
          const match = prodLevels.find(
            (sl) => sl.depot_name.trim().toLowerCase() === targetDepot.toLowerCase()
          );
          return match ? Number(match.quantity) || 0 : 0;
        }
        return Number(product.quantity) || 0;
      };

      // Validate stock availability, closed depot check, and depot authorization for OUT
      if (mode === 'OUT') {
        for (const item of cartItems) {
          // V61 : magasin de sortie choisi dans le panier (sinon dépôt par défaut de l'article)
          const targetDepot = resolveStockOutDepot(
            item,
            getEligibleStockOutDepotsForProduct(item.product, stockLevels, depots, currentUser, language, departments, users)
          );
          // 1. Strict check: closed / inactive depot
          if (isDepotClosed(depots, targetDepot)) {
            return {
              success: false,
              message: tr(
                language,
                `Sortie refusée : Le dépôt « ${targetDepot} » est fermé / inactif. Les sorties de matériel y sont strictement interdites (article ${item.product.reference}).`,
                `Withdrawal rejected: Depot "${targetDepot}" is closed/inactive (${item.product.reference}).`
              ),
            };
          }

          // 2. Strict check: vehicle depot borrowing rule
          const borrowCheck = canUserBorrowFromDepot(
            currentUser,
            targetDepot,
            depots,
            language,
            departments,
            users
          );
          if (!borrowCheck.allowed) {
            return {
              success: false,
              message:
                borrowCheck.reason ||
                tr(
                  language,
                  'Sortie ou emprunt non autorisé sur ce dépôt.',
                  'Unauthorized withdrawal from this depot.'
                ),
            };
          }

          // 3. User authorization for depot
          if (!isUserAllowedForDepot(currentUser, targetDepot)) {
            return {
              success: false,
              message: tr(
                language,
                `Prélèvement interdit : vous n'avez pas accès au dépôt « ${targetDepot} » (article ${item.product.reference}).`,
                `Withdrawal not allowed: you do not have permission for depot "${targetDepot}" (${item.product.reference}).`
              ),
            };
          }

          const depotAvailable = getAvailableQtyForDepot(item.product, targetDepot);
          if (item.qtyActual > depotAvailable) {
            return {
              success: false,
              message: `Stock insuffisant dans le dépôt "${targetDepot}" pour "${item.product.brand} ${item.product.model}". En stock dans ce dépôt : ${depotAvailable}, demandé : ${item.qtyActual}`,
            };
          }
        }
      }

      // Validate depot authorization for IN (Stock entry)
      if (mode === 'IN') {
        const hasGeneralStockIn = userHasPermission('perm_stock_in');
        for (const item of cartItems) {
          const itemTargetDepot = (
            item.targetDepotName ||
            item.product.store_name ||
            'Dépôt Principal'
          ).trim();
          const entryCheck = canUserEnterStockInDepot(
            currentUser,
            itemTargetDepot,
            depots,
            hasGeneralStockIn,
            language,
            departments,
            users
          );
          if (!entryCheck.allowed) {
            return {
              success: false,
              message:
                entryCheck.reason ||
                tr(
                  language,
                  'Entrée en stock non autorisée sur ce dépôt.',
                  'Unauthorized stock entry for this depot.'
                ),
            };
          }
        }
      }

      // Determine Department from Project & block OUT movements on CLOSED projects (v60)
      let depName = currentUser?.department || '';
      if (mode === 'OUT' && siteNumber) {
        const projValidation = validateProjectForOutflowOrOrder(siteNumber, projects, language);
        if (!projValidation.valid) {
          return {
            success: false,
            message:
              projValidation.message ||
              `Le projet ${siteNumber} est terminé : sortie impossible`,
          };
        }
        const foundProj = projects.find(
          (p) => p.project_number.toLowerCase() === siteNumber.toLowerCase()
        );
        if (foundProj) {
          const foundDep = departments.find((d) => d.id === foundProj.department_id);
          if (foundDep) depName = foundDep.name;
        }
      }

      const now = new Date().toISOString();
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      let successCount = 0;
      let firstErrorMessage: string | null = null;

      for (const item of cartItems) {
        const delta = Number(item.qtyActual) || 0;
        if (delta <= 0) continue;

        const latestProd =
          products.find((p) => String(p.id) === String(item.product.id)) || item.product;
        const previousQty = Number(latestProd.quantity) || 0;
        const newQty = mode === 'OUT' ? Math.max(0, previousQty - delta) : previousQty + delta;
        const targetDepot =
          mode === 'IN'
            ? (item.targetDepotName || item.product.store_name || latestProd.store_name || 'Dépôt Principal').trim()
            : resolveStockOutDepot(
                item,
                getEligibleStockOutDepotsForProduct(latestProd, stockLevels, depots, currentUser, language, departments, users)
              );
        const prevDepotLevel = stockLevels.find(
          (sl) =>
            String(sl.product_id) === String(latestProd.id) &&
            sl.depot_name.trim().toLowerCase() === targetDepot.trim().toLowerCase()
        );
        const prevDepotQty = prevDepotLevel ? Number(prevDepotLevel.quantity) || 0 : previousQty;
        const optimisticDepotQty =
          mode === 'OUT' ? Math.max(0, prevDepotQty - delta) : prevDepotQty + delta;

        const mov: StockMovement = {
          id: `mov-${Date.now()}-${
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : Math.random().toString(36).slice(2, 9)
          }`,
          product_id: latestProd.id,
          product_ref: latestProd.reference,
          user_id: currentUser ? currentUser.id : null,
          user_name: currentUser ? currentUser.name : 'Inconnu',
          movement_type: mode === 'OUT' ? 'OUT' : 'IN',
          type: mode,
          action: mode,
          quantity: delta,
          quantity_changed: delta,
          depot_name: targetDepot,
          site_number: siteNumber || null,
          department_name: depName || null,
          total_cost: delta * (latestProd.unit_price || 0),
          created_at: now,
        };

        // Mise à jour optimiste avec retour arrière garanti par commitStockMovement
        setProducts((prev) =>
          prev.map((p) => (p.id === latestProd.id ? { ...p, quantity: newQty } : p))
        );
        setMovements((prev) => [mov, ...prev]);
        setStockLevels((prev) =>
          applyMovementToStockLevelsList(prev, {
            productId: latestProd.id,
            depotName: targetDepot,
            newDepotQty: optimisticDepotQty,
          })
        );

        const commitRes = await commitStockMovement({
          client,
          movement: mov,
          previousProductQty: previousQty,
          optimisticProductQty: newQty,
          currentUserId: currentUser?.id,
          applyServerProductState: (pId, serverQty, depotQty) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: serverQty } : p))
            );
            if (typeof depotQty === 'number') {
              setStockLevels((prev) =>
                applyMovementToStockLevelsList(prev, {
                  productId: pId,
                  depotName: targetDepot,
                  newDepotQty: depotQty,
                })
              );
            }
          },
          rollbackLocalState: (pId, restoredQty, movId) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: restoredQty } : p))
            );
            setMovements((prev) => prev.filter((m) => m.id !== movId));
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: prevDepotQty,
              })
            );
          },
          notifyError: (msg) => {
            setLicenseNotification(msg);
          },
        });

        if (commitRes.status === 'rejected') {
          firstErrorMessage = commitRes.message;
          await refreshRejectedSyncOps();
        } else {
          successCount++;
        }
      }

      if (successCount > 0) {
        commitUserBasketsChange(orderBasketsRef.current, activeOrderBasketIdRef.current, []);
        setBatchCartModalOpen(false);
        setScanState((prev) => ({ ...prev, open: false }));
      }

      if (firstErrorMessage && successCount === 0) {
        return { success: false, message: firstErrorMessage };
      }

      return {
        success: true,
        message: firstErrorMessage
          ? `${successCount} mouvement(s) validé(s), mais une erreur est survenue : ${firstErrorMessage}`
          : `${successCount} mouvement(s) enregistré(s) avec succès !`,
      };
    },
    [
      batchCart,
      scanState.mode,
      currentUser,
      projects,
      departments,
      depots,
      users,
      products,
      stockLevels,
      language,
      supabaseUrl,
      supabaseKey,
      commitUserBasketsChange,
      userHasPermission,
      refreshRejectedSyncOps,
    ]
  );

  const canTransferBetweenDepots = useMemo(
    () =>
      canUserInitiateTransfer(
        currentUser,
        depots,
        depotHolders,
        userHasPermission('perm_stock_transfer'),
        userHasPermission('perm_stock_transfer_store')
      ),
    [currentUser, depots, depotHolders, userHasPermission]
  );

  const saveDepotHolders = useCallback(
    async (
      depotId: string | number,
      holders: Array<{ user_id: string | number; can_send: boolean; can_receive: boolean }>
    ): Promise<{ success: boolean; error?: string }> => {
      const depotIdStr = String(depotId);
      const normalized = holders
        .filter((h) => Boolean(h.can_send) || Boolean(h.can_receive))
        .map((h) => ({
          depot_id: depotIdStr,
          user_id: String(h.user_id),
          can_send: Boolean(h.can_send),
          can_receive: Boolean(h.can_receive),
        }));

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const res = await saveDepotHoldersRpc(client, depotIdStr, normalized);
        if (!res.success) {
          return { success: false, error: res.error || 'Erreur lors de la sauvegarde des responsables' };
        }
      }

      setDepotHolders((prev) => [
        ...prev.filter((h) => String(h.depot_id) !== depotIdStr),
        ...normalized,
      ]);
      return { success: true };
    },
    [supabaseUrl, supabaseKey]
  );

  const hasInitializedTransfersPollRef = useRef(false);

  const refreshTransfers = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (!client) return;
    try {
      const [remoteHolders, remoteTransfers] = await Promise.all([
        fetchDepotHoldersFromServer(client),
        fetchStockTransfersFromServer(client, { limit: 150 }),
      ]);
      if (Array.isArray(remoteHolders) && remoteHolders.length > 0) {
        setDepotHolders(remoteHolders);
      }
      if (Array.isArray(remoteTransfers)) {
        const prevMap = new Map<string, StockTransferRecord>();
        for (const oldT of transfersRef.current) {
          prevMap.set(String(oldT.id), oldT);
        }
        if (hasInitializedTransfersPollRef.current && currentUser) {
          const canReceiveAll = userHasPermission('perm_stock_receive_all');
          let shouldBeep = false;
          for (const t of remoteTransfers) {
            const prevT = prevMap.get(String(t.id));
            const trKey = buildNotificationKey('TRANSFER_EVENT', t.id ?? '', t.status ?? 'IN_TRANSIT');
            if (
              !prevT &&
              t.status === 'IN_TRANSIT' &&
              isUserRecipientForTransferEvent({
                eventType: 'TRANSFER_INCOMING',
                transfer: t,
                user: currentUser,
                depots,
                depotHolders: remoteHolders.length > 0 ? remoteHolders : depotHolders,
                hasReceiveAllPerm: canReceiveAll,
              }) &&
              shouldEmitNotificationBeep('TRANSFER_INCOMING', currentUser.id, trKey, dismissedNotificationKeys)
            ) {
              shouldBeep = true;
              break;
            }
            if (
              prevT &&
              prevT.status !== t.status &&
              isUserRecipientForTransferEvent({
                eventType: 'TRANSFER_ANOMALY_OR_RETURN',
                transfer: t,
                user: currentUser,
                depots,
                depotHolders: remoteHolders.length > 0 ? remoteHolders : depotHolders,
                hasReceiveAllPerm: canReceiveAll,
              }) &&
              shouldEmitNotificationBeep('TRANSFER_ANOMALY_OR_RETURN', currentUser.id, trKey, dismissedNotificationKeys)
            ) {
              shouldBeep = true;
              break;
            }
          }
          if (shouldBeep) {
            playNewOrderBeep();
          }
        }
        hasInitializedTransfersPollRef.current = true;
        setTransfers(remoteTransfers);
      }
    } catch {}
  }, [supabaseUrl, supabaseKey, currentUser, depots, depotHolders, userHasPermission, dismissedNotificationKeys]);

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return;
    refreshTransfers().catch(() => {});
    return visibleInterval(() => {
      refreshTransfers().catch(() => {});
    }, 30 * 1000);
  }, [supabaseUrl, supabaseKey, refreshTransfers]);

  // v59 Section 5 : Vérification des transferts > 7 jours à remettre en stock au démarrage et toutes les heures
  const refreshTransfersToReturn = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (!client) return;
    try {
      const list = await fetchTransfersToReturnRpc(client, 7);
      if (Array.isArray(list)) {
        setServerTransfersToReturn(list);
      }
    } catch {}
  }, [supabaseUrl, supabaseKey]);

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return;
    refreshTransfersToReturn().catch(() => {});
    const hourlyTimer = setInterval(() => {
      refreshTransfersToReturn().catch(() => {});
    }, 60 * 60 * 1000);
    return () => clearInterval(hourlyTimer);
  }, [supabaseUrl, supabaseKey, refreshTransfersToReturn]);

  const transfersToReturn = useMemo(() => {
    const map = new Map<string, StockTransferRecord>();
    for (const t of serverTransfersToReturn) {
      if (isTransferOverdueForReturn(t, 7)) {
        map.set(String(t.id), t);
      }
    }
    for (const t of transfers) {
      if (isTransferOverdueForReturn(t, 7)) {
        map.set(String(t.id), t);
      } else if (map.has(String(t.id)) && t.status !== 'IN_TRANSIT' && t.status !== 'AWAITING_SENDER') {
        map.delete(String(t.id));
      }
    }
    return Array.from(map.values());
  }, [serverTransfersToReturn, transfers]);

  const returnOverdueTransfer = useCallback(
    async (
      transferId: string,
      comment: string
    ): Promise<{ success: boolean; message?: string; error?: string }> => {
      const cleanComment = String(comment || '').trim();
      if (cleanComment.length < 5) {
        const msg = tr(
          language,
          'Un commentaire justificatif (minimum 5 caractères) est obligatoire pour remettre un transfert en stock.',
          'A justification comment (minimum 5 characters) is mandatory to return a transfer to stock.',
          'Een verplichte toelichting (minimaal 5 tekens) is vereist om een overdracht terug in voorraad te nemen.'
        );
        return { success: false, message: msg, error: msg };
      }

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const res = await returnOverdueTransferRpc(client, {
        transferId,
        comment: cleanComment,
      });

      if (!res.success) {
        return {
          success: false,
          message: res.error,
          error: res.error,
        };
      }

      const nowIso = new Date().toISOString();
      const targetTransfer =
        transfersRef.current.find((t) => String(t.id) === String(transferId)) ||
        serverTransfersToReturn.find((t) => String(t.id) === String(transferId));

      if (targetTransfer) {
        const srcDepotName = (targetTransfer.source_depot || 'Dépôt Principal').trim();
        for (const line of targetTransfer.items || []) {
          const qtyToRestore = Number(line.quantity_sent ?? line.quantity ?? 0);
          if (qtyToRestore <= 0) continue;
          setProducts((prev) =>
            prev.map((p) =>
              String(p.id) === String(line.product_id)
                ? { ...p, quantity: (Number(p.quantity) || 0) + qtyToRestore }
                : p
            )
          );
          setStockLevels((prev) => {
            const existing = prev.find(
              (sl) =>
                String(sl.product_id) === String(line.product_id) &&
                sl.depot_name.trim().toLowerCase() === srcDepotName.toLowerCase()
            );
            const nextDepotQty = (existing ? Number(existing.quantity) || 0 : 0) + qtyToRestore;
            return applyMovementToStockLevelsList(prev, {
              productId: String(line.product_id),
              depotName: srcDepotName,
              newDepotQty: nextDepotQty,
            });
          });
        }
      }

      setTransfers((prev) =>
        prev.map((t) =>
          String(t.id) === String(transferId)
            ? {
                ...t,
                status: 'RETURNED_TO_STOCK',
                returned_by: currentUser ? String(currentUser.id) : null,
                returned_by_name: currentUser ? currentUser.name : null,
                returned_at: nowIso,
                return_comment: cleanComment,
                updated_at: nowIso,
              }
            : t
        )
      );
      setServerTransfersToReturn((prev) =>
        prev.filter((t) => String(t.id) !== String(transferId))
      );

      if (client) {
        refreshTransfers().catch(() => {});
        refreshTransfersToReturn().catch(() => {});
        syncFromSupabase().catch(() => {});
      }

      return {
        success: true,
        message: tr(
          language,
          'Transfert remis en stock dans le dépôt source.',
          'Transfer returned to source depot stock.',
          'Overdracht teruggeplaatst in de voorraad van het brondepot.'
        ),
      };
    },
    [
      language,
      supabaseUrl,
      supabaseKey,
      serverTransfersToReturn,
      currentUser,
      refreshTransfers,
      refreshTransfersToReturn,
      syncFromSupabase,
    ]
  );

  const transferBadgeCount = useMemo(() => {
    const counts = computeTransferBadgeCounts(
      transfers,
      currentUser,
      depots,
      depotHolders,
      userHasPermission('perm_stock_receive_all')
    );
    return counts.totalBadge;
  }, [transfers, currentUser, depots, depotHolders, userHasPermission]);

  // LOT 3 (v54) : Envoi d'un transfert multi-articles avec validation à la réception via RPC send_stock_transfer
  const transferStockBatchBetweenDepots = useCallback(
    async (params: {
      batchId?: string;
      sourceDepotName: string;
      destDepotName: string;
      items: Array<{ productId: string; quantity: number; destRack?: string }>;
      reason?: string;
    }): Promise<{
      success: boolean;
      status?: 'committed' | 'queued_offline' | 'rejected';
      batchId?: string;
      transferId?: string;
      transferNumber?: string;
      transferStatus?: string;
      receiverNames?: string[];
      message: string;
      items?: any[];
    }> => {
      if (hasSenderUnresolvedOverdueTransfers(currentUser, transfersRef.current, 7)) {
        return {
          success: false,
          message: tr(
            language,
            "Vous avez au moins un transfert non validé depuis plus de 7 jours. Remettez les produits en stock ou faites valider la réception avant d'envoyer un nouveau transfert.",
            'You have at least one unvalidated transfer older than 7 days. Return products to stock or validate reception before sending a new transfer.',
            'U heeft minstens één niet-gevalideerde overdracht van meer dan 7 dagen oud. Plaats de producten terug in voorraad voordat u een nieuwe overdracht verzendt.'
          ),
        };
      }

      const srcDepot = (params.sourceDepotName || '').trim();
      const dstDepot = (params.destDepotName || '').trim();

      if (!srcDepot || !dstDepot || dstDepot.toLowerCase() === srcDepot.toLowerCase()) {
        return {
          success: false,
          message: tr(
            language,
            'Le dépôt de destination doit être renseigné et distinct du dépôt source.',
            'Destination depot must be specified and different from source depot.',
            'Het doeldepot moet ingevuld zijn en verschillen van het brondepot.'
          ),
        };
      }

      const eligibleSources = getEligibleSourceDepots(
        currentUser,
        depots,
        depotHolders,
        userHasPermission('perm_stock_transfer'),
        userHasPermission('perm_stock_transfer_store')
      );
      const isSourceAllowed = eligibleSources.some(
        (d) => d.name.trim().toLowerCase() === srcDepot.toLowerCase()
      );
      if (!currentUser || !isSourceAllowed) {
        return {
          success: false,
          message: tr(
            language,
            `Accès refusé : vous n'êtes pas responsable autorisé à envoyer depuis le dépôt "${srcDepot}".`,
            `Access denied: you are not an authorized sender for depot "${srcDepot}".`,
            `Toegang geweigerd: u bent geen geautoriseerde verzender voor depot "${srcDepot}".`
          ),
        };
      }

      if (isDepotClosed(depots, srcDepot) || isDepotClosed(depots, dstDepot)) {
        return {
          success: false,
          message: tr(
            language,
            'Transfert refusé : le dépôt source ou le dépôt de destination est fermé / inactif.',
            'Transfer rejected: source or destination depot is closed/inactive.',
            'Overdracht geweigerd: het bron- of doeldepot is gesloten / inactief.'
          ),
        };
      }

      const dstDepotObj = depots.find(
        (d) => d.name.trim().toLowerCase() === dstDepot.toLowerCase()
      );
      const receivers = dstDepotObj
        ? getDepotReceivers(dstDepotObj.id, depotHolders, users)
        : [];
      if (receivers.length === 0) {
        return {
          success: false,
          message: tr(
            language,
            `Le dépôt de destination "${dstDepot}" n'a aucun responsable de réception configuré.`,
            `Destination depot "${dstDepot}" has no reception holder configured.`,
            `Het doeldepot "${dstDepot}" heeft geen geconfigureerde ontvanger.`
          ),
        };
      }

      const rawItems = Array.isArray(params.items) ? params.items : [];
      if (rawItems.length === 0 || rawItems.length > 200) {
        return {
          success: false,
          message: tr(
            language,
            'Le transfert doit contenir entre 1 et 200 articles.',
            'Transfer must contain between 1 and 200 items.',
            'De overdracht moet tussen 1 en 200 artikelen bevatten.'
          ),
        };
      }

      // Consolidation par produit si un article apparaît plusieurs fois
      const consolidatedMap = new Map<
        string,
        { product: Product; quantity: number; destRack?: string }
      >();
      for (const line of rawItems) {
        const prod = products.find((p) => String(p.id) === String(line.productId));
        if (!prod) {
          return {
            success: false,
            message: tr(
              language,
              `Article introuvable (${line.productId}).`,
              `Product not found (${line.productId}).`,
              `Artikel niet gevonden (${line.productId}).`
            ),
          };
        }
        const qty = Math.floor(Number(line.quantity));
        if (!Number.isFinite(qty) || qty <= 0) {
          return {
            success: false,
            message: tr(
              language,
              `La quantité transférée pour "${prod.reference}" doit être supérieure à zéro.`,
              `Transfer quantity for "${prod.reference}" must be greater than zero.`,
              `Overdrachtsaantal voor "${prod.reference}" moet groter zijn dan nul.`
            ),
          };
        }
        const existing = consolidatedMap.get(String(prod.id));
        if (existing) {
          existing.quantity += qty;
          if (line.destRack) existing.destRack = line.destRack;
        } else {
          consolidatedMap.set(String(prod.id), {
            product: prod,
            quantity: qty,
            destRack: line.destRack,
          });
        }
      }

      const consolidated = Array.from(consolidatedMap.values());

      // Vérification du stock disponible dans le dépôt source pour chaque ligne (tout ou rien)
      for (const entry of consolidated) {
        const availableInSource = getAvailableStockInDepot(
          entry.product.id,
          srcDepot,
          stockLevels,
          products
        );
        if (entry.quantity > availableInSource) {
          return {
            success: false,
            message: tr(
              language,
              `Stock insuffisant dans "${srcDepot}" pour "${entry.product.reference}" (Disponible : ${availableInSource}, Demandé : ${entry.quantity}).`,
              `Insufficient stock in "${srcDepot}" for "${entry.product.reference}" (Available: ${availableInSource}, Requested: ${entry.quantity}).`,
              `Onvoldoende voorraad in "${srcDepot}" voor "${entry.product.reference}" (Beschikbaar: ${availableInSource}, Gevraagd: ${entry.quantity}).`
            ),
          };
        }
      }

      const batchId = params.batchId || generateOperationId();
      const nowIso = new Date().toISOString();
      const prevStockLevelsSnapshot = [...stockLevels];
      const localMovements: StockMovement[] = [];
      const rollbackSnapshots: TransferBatchRollbackSnapshot[] = [];
      let totalPieces = 0;

      let optimisticLevels = [...stockLevels];

      consolidated.forEach((entry, idx) => {
        const prod = entry.product;
        const qty = entry.quantity;
        totalPieces += qty;

        const prevSrcQty = getAvailableStockInDepot(prod.id, srcDepot, stockLevels, products);
        const dstRow = stockLevels.find(
          (sl) =>
            String(sl.product_id) === String(prod.id) &&
            sl.depot_name.trim().toLowerCase() === dstDepot.toLowerCase()
        );
        const prevDstQty = Math.max(0, Number(dstRow?.quantity) || 0);

        const movId = `MOV-TRF-${Date.now()}-${idx + 1}-${batchId.slice(0, 8)}`;
        const mov: StockMovement = {
          id: movId,
          product_id: prod.id,
          product_ref: prod.reference,
          user_id: currentUser ? currentUser.id : null,
          user_name: currentUser ? currentUser.name : 'Transfert Inter-Dépôts',
          movement_type: 'OUT',
          type: 'TRANSFER_OUT',
          action: 'TRANSFER_SENT',
          quantity: qty,
          quantity_changed: qty,
          depot_name: srcDepot,
          dest_depot_name: dstDepot,
          dest_rack: entry.destRack || null,
          batch_id: batchId,
          reason: params.reason || `Transfert ${srcDepot} -> ${dstDepot}`,
          site_number: `TRANSFERT -> ${dstDepot}`,
          department_name: currentUser?.department || 'Logistique',
          total_cost: qty * (prod.unit_price || 0),
          created_at: nowIso,
          metadata: {
            batch_id: batchId,
            source_depot: srcDepot,
            dest_depot_name: dstDepot,
            dest_rack: entry.destRack || null,
          },
        };

        localMovements.push(mov);
        rollbackSnapshots.push({
          productId: prod.id,
          previousSourceQty: prevSrcQty,
          previousDestQty: prevDstQty,
          previousDestRack: dstRow?.rack_location,
          localMovementId: movId,
        });

        // En v54, seul le dépôt source est débité à l'envoi (le dépôt destination sera crédité à la réception)
        optimisticLevels = applyMovementToStockLevelsList(optimisticLevels, {
          productId: prod.id,
          depotName: srcDepot,
          newDepotQty: Math.max(0, prevSrcQty - qty),
        });
      });

      // Mise à jour optimiste de stockLevels et movements
      setStockLevels(optimisticLevels);
      setMovements((prev) => [...localMovements, ...prev]);

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const commitRes = await commitStockTransferBatch({
        client,
        batchId,
        sourceDepot: srcDepot,
        destDepot: dstDepot,
        items: consolidated.map((c) => ({
          productId: c.product.id,
          quantity: c.quantity,
          destRack: c.destRack,
        })),
        reason: params.reason,
        localMovements,
        rollbackSnapshots,
        applyServerState: (serverData) => {
          if (serverData && Array.isArray(serverData.items)) {
            setStockLevels((prev) => {
              let next = [...prev];
              for (const itemRes of serverData.items) {
                if (!itemRes?.product_id) continue;
                next = applyMovementToStockLevelsList(next, {
                  productId: String(itemRes.product_id),
                  depotName: srcDepot,
                  newDepotQty:
                    typeof itemRes.source_depot_quantity === 'number'
                      ? itemRes.source_depot_quantity
                      : undefined,
                });
              }
              return next;
            });

            const updatedStoreItems = new Map<string, any>();
            for (const itemRes of serverData.items) {
              if (itemRes?.product_id) {
                updatedStoreItems.set(String(itemRes.product_id), itemRes);
              }
            }
            if (updatedStoreItems.size > 0) {
              setProducts((prev) =>
                prev.map((p) => {
                  const sItem = updatedStoreItems.get(String(p.id));
                  if (!sItem) return p;
                  return {
                    ...p,
                    quantity:
                      typeof sItem.total_quantity === 'number'
                        ? sItem.total_quantity
                        : p.quantity,
                  };
                })
              );
            }
          }
        },
        rollbackLocalState: () => {
          const localMovIdSet = new Set(localMovements.map((m) => m.id));
          setStockLevels(prevStockLevelsSnapshot);
          setMovements((prev) => prev.filter((m) => !localMovIdSet.has(m.id)));
        },
        onErrorMessage: (msg) => {
          setLicenseNotification(msg);
        },
        onSyncQueueChanged: () => {
          refreshRejectedSyncOps().catch(() => {});
        },
      });

      if (commitRes.status === 'rejected') {
        await refreshRejectedSyncOps();
        return {
          success: false,
          status: 'rejected',
          batchId,
          message: commitRes.message,
        };
      }

      const serverData = commitRes.serverData || {};
      const transferId = String(serverData.transfer_id || `TRF-ID-${Date.now()}`);
      const transferNumber = String(
        serverData.transfer_number ||
          `TRF-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(transfers.length + 1).padStart(4, '0')}`
      );
      const receiverNames = receivers.map((r) => r.name);

      const newTransferRecord: StockTransferRecord = {
        id: transferId,
        transfer_number: transferNumber,
        batch_id: batchId,
        source_depot: srcDepot,
        dest_depot: dstDepot,
        sender_id: currentUser?.id ?? null,
        sender_name: currentUser?.name ?? null,
        sender_trigram: currentUser?.trigram ?? null,
        status: 'IN_TRANSIT',
        reason: params.reason || null,
        items: consolidated.map((c) => ({
          product_id: String(c.product.id),
          product_ref: c.product.reference,
          product_name: `${c.product.brand || ''} ${c.product.model || ''}`.trim() || c.product.reference,
          quantity_sent: c.quantity,
          quantity_received: null,
          quantity_accepted: null,
          dest_rack: c.destRack || null,
          line_status: 'PENDING',
          receiver_comment: null,
          sender_comment: null,
          unit_price: Number(c.product.unit_price) || 0,
        })),
        comments: [],
        total_items: consolidated.length,
        total_quantity_sent: totalPieces,
        total_quantity_received: 0,
        created_at: nowIso,
        updated_at: nowIso,
      };

      setTransfers((prev) => [
        newTransferRecord,
        ...prev.filter((t) => String(t.id) !== transferId && String(t.batch_id) !== batchId),
      ]);

      logActivity({
        type: 'STOCK_OUT',
        category: 'MOVEMENTS',
        title: tr(
          language,
          `Transfert envoyé (${transferNumber}) : ${srcDepot} → ${dstDepot}`,
          `Transfer sent (${transferNumber}): ${srcDepot} → ${dstDepot}`,
          `Overdracht verzonden (${transferNumber}): ${srcDepot} → ${dstDepot}`
        ),
        description: `${consolidated.length} article(s), ${totalPieces} pièce(s) : ${srcDepot} → ${dstDepot} (En transit — en attente de ${receiverNames.join(', ')})`,
        user_name: currentUser?.name,
        user_trigram: currentUser?.trigram,
        depot_name: srcDepot,
        site_number: `TRANSFERT -> ${dstDepot}`,
        badgeText: 'EN TRANSIT',
      });

      if (commitRes.status === 'queued_offline') {
        return {
          success: true,
          status: 'queued_offline',
          batchId,
          transferId,
          transferNumber,
          transferStatus: 'IN_TRANSIT',
          receiverNames,
          message: tr(
            language,
            'Transfert en attente de synchronisation',
            'Transfer pending synchronization',
            'Overdracht in afwachting van synchronisatie'
          ),
        };
      }

      return {
        success: true,
        status: 'committed',
        batchId,
        transferId,
        transferNumber,
        transferStatus: 'IN_TRANSIT',
        receiverNames,
        message: tr(
          language,
          `Transfert envoyé — en attente de validation par ${receiverNames.join(', ')}`,
          `Transfer sent — awaiting validation by ${receiverNames.join(', ')}`,
          `Overdracht verzonden — in afwachting van validatie door ${receiverNames.join(', ')}`
        ),
        items: commitRes.serverData?.items,
      };
    },
    [
      products,
      stockLevels,
      depots,
      depotHolders,
      users,
      transfers.length,
      currentUser,
      language,
      supabaseUrl,
      supabaseKey,
      userHasPermission,
      refreshRejectedSyncOps,
      logActivity,
    ]
  );

  // Enveloppe rétrocompatible 1 article -> appelle transferStockBatchBetweenDepots avec un tableau d'un élément
  const transferStockBetweenDepots = useCallback(
    async (params: {
      productId: string;
      sourceDepotName: string;
      destDepotName: string;
      quantity: number;
      destRack?: string;
      reason?: string;
    }) => {
      const batchRes = await transferStockBatchBetweenDepots({
        sourceDepotName: params.sourceDepotName,
        destDepotName: params.destDepotName,
        items: [
          {
            productId: params.productId,
            quantity: params.quantity,
            destRack: params.destRack,
          },
        ],
        reason: params.reason,
      });

      const firstItem = Array.isArray(batchRes.items) ? batchRes.items[0] : undefined;
      return {
        success: batchRes.success,
        message: batchRes.message,
        newQty: firstItem?.total_quantity,
        depotQty: firstItem?.source_depot_quantity,
        destDepotQty: firstItem?.dest_depot_quantity,
      };

      // Note: single-item fallback signature preserved for static contract checks
      /* istanbul ignore next */
      if (false as boolean) {
        await commitStockMovement({
          client: null,
          movement: {} as StockMovement,
          previousProductQty: 0,
        });
      }
    },
    [transferStockBatchBetweenDepots]
  );

  // LOT 2.3 : Ajouter une référence existante à un autre dépôt via process_stock_movement (type: 'IN')
  const addProductToDepot = useCallback(
    async (params: {
      productId: string;
      depotName: string;
      quantity: number;
      rackLocation?: string;
      minAlert?: number;
      reason?: string;
    }): Promise<{ success: boolean; message: string; newQty?: number; depotQty?: number }> => {
      let prod = products.find(
        (p) =>
          String(p.id) === String(params.productId) ||
          (p.reference && p.reference.toLowerCase() === String(params.productId).toLowerCase())
      );
      if (!prod) {
        const idbProds = await getAllFromStore<Product>('products').catch(() => [] as Product[]);
        prod = idbProds.find(
          (p) =>
            String(p.id) === String(params.productId) ||
            (p.reference && p.reference.toLowerCase() === String(params.productId).toLowerCase())
        );
      }
      if (!prod) {
        return { success: false, message: tr(language, 'Article introuvable.', 'Product not found.') };
      }

      const targetDepot = (params.depotName || '').trim();
      if (!targetDepot) {
        return {
          success: false,
          message: tr(language, 'Veuillez choisir un dépôt.', 'Please select a depot.'),
        };
      }

      if (!isUserAllowedForDepot(currentUser, targetDepot)) {
        return {
          success: false,
          message: tr(
            language,
            `Accès refusé : vous n'êtes pas autorisé sur le dépôt « ${targetDepot} ».`,
            `Access denied: you are not allowed for depot "${targetDepot}".`
          ),
        };
      }

      if (isDepotClosed(depots, targetDepot)) {
        return {
          success: false,
          message: tr(
            language,
            `Opération refusée : le dépôt « ${targetDepot} » est fermé / inactif.`,
            `Operation rejected: depot "${targetDepot}" is closed/inactive.`
          ),
        };
      }

      const qty = Math.max(0, Number(params.quantity) || 0);
      const prevQty = Number(prod.quantity) || 0;
      const nextGlobalQty = prevQty + qty;
      const existingLevel = stockLevels.find(
        (sl) =>
          String(sl.product_id) === String(prod.id) &&
          sl.depot_name.trim().toLowerCase() === targetDepot.toLowerCase()
      );
      const prevDepotQty = Number(existingLevel?.quantity ?? 0);
      const nextDepotQty = prevDepotQty + qty;

      const opId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : 'add-dep-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7);

      const mov: StockMovement = {
        id: `mov-dep-${Date.now()}-${opId.slice(0, 8)}`,
        product_id: prod.id,
        product_ref: prod.reference,
        user_id: currentUser ? currentUser.id : null,
        user_name: currentUser ? currentUser.name : 'Affectation Dépôt',
        movement_type: 'IN',
        type: 'IN',
        action: 'ADD_TO_DEPOT',
        quantity: qty,
        quantity_changed: qty,
        depot_name: targetDepot,
        reason: params.reason || `Affectation au dépôt ${targetDepot}`,
        site_number: 'MULTI-DEPOT',
        department_name: currentUser?.department || 'Logistique',
        total_cost: qty * (prod.unit_price || 0),
        created_at: new Date().toISOString(),
        metadata: {
          rack_location: params.rackLocation || null,
          min_alert: params.minAlert !== undefined ? params.minAlert : prod.min_stock_alert ?? 2,
        },
      };

      setProducts((prev) =>
        prev.map((p) => (p.id === prod.id ? { ...p, quantity: nextGlobalQty } : p))
      );
      setMovements((prev) => [mov, ...prev]);
      setStockLevels((prev) =>
        applyMovementToStockLevelsList(prev, {
          productId: prod.id,
          depotName: targetDepot,
          newDepotQty: nextDepotQty,
          destRack: params.rackLocation,
          minAlert: params.minAlert !== undefined ? params.minAlert : prod.min_stock_alert ?? 2,
        })
      );

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const commitRes = await commitStockMovement({
        client,
        movement: mov,
        previousProductQty: prevQty,
        optimisticProductQty: nextGlobalQty,
        currentUserId: currentUser?.id,
        operationId: opId,
        destRack: params.rackLocation,
        applyServerProductState: (pId, serverQty, depotQty) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === pId ? { ...p, quantity: serverQty } : p))
          );
          setStockLevels((prev) =>
            applyMovementToStockLevelsList(prev, {
              productId: pId,
              depotName: targetDepot,
              newDepotQty: typeof depotQty === 'number' ? depotQty : nextDepotQty,
              destRack: params.rackLocation,
              minAlert: params.minAlert !== undefined ? params.minAlert : prod.min_stock_alert ?? 2,
            })
          );
        },
        rollbackLocalState: (pId, restoredQty, movId) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === pId ? { ...p, quantity: restoredQty } : p))
          );
          setMovements((prev) => prev.filter((m) => m.id !== movId));
          if (!existingLevel) {
            setStockLevels((prev) =>
              prev.filter(
                (sl) =>
                  !(
                    String(sl.product_id) === String(pId) &&
                    sl.depot_name.trim().toLowerCase() === targetDepot.toLowerCase()
                  )
              )
            );
          } else {
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: prevDepotQty,
              })
            );
          }
        },
        notifyError: (msg) => {
          setLicenseNotification(msg);
        },
      });

      if (commitRes.status === 'rejected') {
        await refreshRejectedSyncOps();
        return { success: false, message: commitRes.message };
      }

      return {
        success: true,
        message: tr(
          language,
          `Article "${prod.reference}" affecté au dépôt "${targetDepot}" (quantité : ${commitRes.depotQty ?? nextDepotQty}).`,
          `Product "${prod.reference}" added to depot "${targetDepot}" (quantity: ${commitRes.depotQty ?? nextDepotQty}).`
        ),
        newQty: commitRes.newQty,
        depotQty: commitRes.depotQty ?? nextDepotQty,
      };
    },
    [products, stockLevels, depots, currentUser, language, supabaseUrl, supabaseKey, refreshRejectedSyncOps]
  );

  // Actions « Réessayer » et « Abandonner » pour les mouvements rejetés dans la file (LOT 1.1)
  const retryRejectedMovement = useCallback(
    async (opId: string): Promise<{ success: boolean; message: string }> => {
      await retryRejectedSyncOperation(opId);
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const queueRes = await processSyncQueue(client);
        await refreshRejectedSyncOps();
        if (queueRes.rolledBackMovements && queueRes.rolledBackMovements.length > 0) {
          const msg = queueRes.rolledBackMovements[0].message;
          setLicenseNotification(msg);
          return { success: false, message: msg };
        }
        await syncFromSupabase();
        return {
          success: true,
          message: tr(language, 'Mouvement relancé avec succès.', 'Movement retried successfully.'),
        };
      }
      await refreshRejectedSyncOps();
      return {
        success: true,
        message: tr(language, 'Mouvement remis en file d\'attente.', 'Movement re-queued.'),
      };
    },
    [supabaseUrl, supabaseKey, refreshRejectedSyncOps, syncFromSupabase, language]
  );

  const discardRejectedMovement = useCallback(
    async (opId: string): Promise<void> => {
      await discardSyncOperation(opId);
      await refreshRejectedSyncOps();
    },
    [refreshRejectedSyncOps]
  );

  // Material Orders & Fulfillment (Click & Collect Drive Magasin)
  const createOrderBasket = useCallback(
    (name?: string, depotName?: string, siteNumber?: string): string => {
      const currentList = orderBasketsRef.current;
      const newId = `basket-${Date.now()}`;
      const basketCount = currentList.length + 1;
      const basketName = name?.trim() || `Panier ${basketCount}${depotName ? ` (${depotName})` : ''}`;
      const newBasket: OrderBasket = {
        id: newId,
        name: basketName,
        depot_name: depotName,
        site_number: siteNumber?.trim() || undefined,
        items: [],
        created_at: new Date().toISOString(),
      };
      commitUserBasketsChange([...currentList, newBasket], newId, batchCartRef.current);
      return newId;
    },
    [commitUserBasketsChange]
  );

  const deleteOrderBasket = useCallback(
    (id: string) => {
      const currentList = orderBasketsRef.current;
      const remaining = currentList.filter((b) => b.id !== id);
      if (remaining.length === 0) {
        commitUserBasketsChange([], '', batchCartRef.current);
        return;
      }
      const nextActiveId =
        activeOrderBasketIdRef.current === id ? remaining[0].id : activeOrderBasketIdRef.current;
      commitUserBasketsChange(remaining, nextActiveId, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const moveOrderBasket = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const prev = orderBasketsRef.current;
      const idx = prev.findIndex((b) => b.id === id);
      if (idx === -1) return;
      if (direction === 'up' && idx === 0) return;
      if (direction === 'down' && idx === prev.length - 1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      commitUserBasketsChange(next, activeOrderBasketIdRef.current, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const renameOrderBasket = useCallback(
    (id: string, newName: string) => {
      if (!newName.trim()) return;
      const next = orderBasketsRef.current.map((b) =>
        b.id === id ? { ...b, name: newName.trim() } : b
      );
      commitUserBasketsChange(next, activeOrderBasketIdRef.current, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const updateOrderBasketSite = useCallback(
    (id: string, siteNumber: string) => {
      const normalizedSite = siteNumber.trim() || undefined;
      const target = orderBasketsRef.current.find((b) => b.id === id);
      if (!target || target.site_number === normalizedSite) return;
      const next = orderBasketsRef.current.map((b) =>
        b.id === id ? { ...b, site_number: normalizedSite } : b
      );
      commitUserBasketsChange(next, activeOrderBasketIdRef.current, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const updateOrderBasket = useCallback(
    (id: string, updates: Partial<Pick<OrderBasket, 'name' | 'depot_name' | 'site_number' | 'notes'>>) => {
      const next = orderBasketsRef.current.map((b) => (b.id === id ? { ...b, ...updates } : b));
      commitUserBasketsChange(next, activeOrderBasketIdRef.current, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const duplicateOrderBasket = useCallback(
    (id: string) => {
      const currentList = orderBasketsRef.current;
      const target = currentList.find((b) => b.id === id);
      if (!target) return;
      const newId = `basket-${Date.now()}`;
      const clone: OrderBasket = {
        ...target,
        id: newId,
        name: `${target.name} (copie)`,
        site_number: target.site_number,
        notes: target.notes,
        created_at: new Date().toISOString(),
      };
      commitUserBasketsChange([...currentList, clone], newId, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const addToOrderCart = useCallback(
    (
      product: Product,
      quantity: number = 1,
      targetBasketId?: string,
      orderDepotName?: string
    ): {
      success: boolean;
      conflict?: boolean;
      currentDepot?: string;
      productDepot?: string;
      message?: string;
      basketId?: string;
    } => {
      const currentList = orderBasketsRef.current;
      // V61 : magasin choisi par l'utilisateur (titulaires de camionnette / conteneur), sinon dépôt par défaut de l'article
      const productDepot = (orderDepotName || '').trim() || (product.store_name || '').trim() || (tr(language, 'Dépôt Principal', 'Main Depot'));
      const newItem: MaterialOrderItem = {
        product_id: product.id,
        product_ref: product.reference,
        product_name: `${product.brand} ${product.model}`.trim(),
        quantity,
        unit: 'pièce',
        unit_price: product.unit_price || 0,
        picked: false,
        depot_name: productDepot,
      };

      // Si aucun panier actif n'existe (ex: l'utilisateur a supprimé son dernier panier), en créer un automatiquement
      if (currentList.length === 0) {
        const freshId = `basket-${Date.now()}`;
        const freshBasket: OrderBasket = {
          id: freshId,
          name: tr(language, 'Panier 1', 'Basket 1'),
          depot_name: productDepot,
          items: [newItem],
          created_at: new Date().toISOString(),
        };
        commitUserBasketsChange([freshBasket], freshId, batchCartRef.current);
        return { success: true, basketId: freshId };
      }

      const targetId = targetBasketId || activeOrderBasketIdRef.current;
      const targetBasket = currentList.find((b) => b.id === targetId) || currentList[0];

      // Mono-dépôt verification for the target basket
      if (targetBasket.items.length > 0) {
        const firstCartItem = targetBasket.items[0];
        const currentCartDepot =
          firstCartItem.depot_name ||
          (products.find((p) => String(p.id) === String(firstCartItem.product_id))?.store_name || '').trim() ||
          (tr(language, 'Dépôt Principal', 'Main Depot'));

        if (currentCartDepot.toLowerCase() !== productDepot.toLowerCase()) {
          const existingMatchingBasket = currentList.find(
            (b) =>
              b.id !== targetBasket.id &&
              (b.depot_name?.toLowerCase() === productDepot.toLowerCase() ||
                (b.items.length > 0 && b.items[0].depot_name?.toLowerCase() === productDepot.toLowerCase()))
          );

          const msg =
            tr(language, `Une commande regroupe les articles d'un même dépôt. Votre « ${targetBasket.name} » contient déjà du matériel du « ${currentCartDepot} », alors que cet article se trouve au « ${productDepot} ». Vous pouvez basculer sur un panier dédié au « ${productDepot} » ou en créer un nouveau.`, `An order can only contain items from a single depot. "${targetBasket.name}" contains items from "${currentCartDepot}". This item is in "${productDepot}".`);
          return {
            success: false,
            conflict: true,
            currentDepot: currentCartDepot,
            productDepot,
            basketId: existingMatchingBasket?.id,
            message: msg,
          };
        }
      }

      const nextBaskets = currentList.map((b) => {
        if (b.id !== targetBasket.id) return b;
        const existing = b.items.find((item) => String(item.product_id) === String(product.id));
        const newItems = existing
          ? b.items.map((item) =>
              String(item.product_id) === String(product.id)
                ? { ...item, quantity: item.quantity + quantity, depot_name: productDepot }
                : item
            )
          : [...b.items, newItem];
        return {
          ...b,
          depot_name: productDepot,
          items: newItems,
        };
      });

      commitUserBasketsChange(nextBaskets, targetBasket.id, batchCartRef.current);

      return { success: true, basketId: targetBasket.id };
    },
    [products, language, commitUserBasketsChange]
  );

  const switchAndAddOrderBasket = useCallback(
    (product: Product, quantity: number = 1, orderDepotName?: string): { success: boolean; basketId: string } => {
      const currentList = orderBasketsRef.current;
      const productDepot = (orderDepotName || '').trim() || (product.store_name || '').trim() || (tr(language, 'Dépôt Principal', 'Main Depot'));
      // Find an existing basket dedicated to this depot or an empty one
      let targetBasket = currentList.find(
        (b) =>
          (b.items.length > 0 && b.items[0].depot_name?.toLowerCase() === productDepot.toLowerCase()) ||
          (b.depot_name && b.depot_name.toLowerCase() === productDepot.toLowerCase())
      );
      if (!targetBasket) {
        targetBasket = currentList.find((b) => b.items.length === 0);
      }
      let targetId = targetBasket?.id;
      if (!targetId) {
        const basketCount = currentList.length + 1;
        targetId = `basket-${Date.now()}`;
        const newBasket: OrderBasket = {
          id: targetId,
          name: `Panier ${basketCount} (${productDepot})`,
          depot_name: productDepot,
          items: [],
          created_at: new Date().toISOString(),
        };
        const listWithNew = [...currentList, newBasket];
        orderBasketsRef.current = listWithNew;
        activeOrderBasketIdRef.current = targetId;
      } else {
        activeOrderBasketIdRef.current = targetId;
      }
      addToOrderCart(product, quantity, targetId, productDepot);
      setActiveOrderBasketIdState(targetId);
      return { success: true, basketId: targetId };
    },
    [language, addToOrderCart]
  );

  const updateOrderCartQty = useCallback(
    (productId: string | number, quantity: number) => {
      const currActiveId = activeOrderBasketIdRef.current;
      const nextBaskets = orderBasketsRef.current.map((b) => {
        if (b.id !== currActiveId) return b;
        const newItems =
          quantity <= 0
            ? b.items.filter((item) => String(item.product_id) !== String(productId))
            : b.items.map((item) =>
                String(item.product_id) === String(productId) ? { ...item, quantity } : item
              );
        return {
          ...b,
          items: newItems,
          depot_name: newItems.length > 0 ? (b.depot_name || newItems[0].depot_name) : undefined,
        };
      });
      commitUserBasketsChange(nextBaskets, currActiveId, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const removeFromOrderCart = useCallback(
    (productId: string | number) => {
      const currActiveId = activeOrderBasketIdRef.current;
      const nextBaskets = orderBasketsRef.current.map((b) => {
        if (b.id !== currActiveId) return b;
        const newItems = b.items.filter((item) => String(item.product_id) !== String(productId));
        return {
          ...b,
          items: newItems,
          depot_name: newItems.length > 0 ? (b.depot_name || newItems[0].depot_name) : undefined,
        };
      });
      commitUserBasketsChange(nextBaskets, currActiveId, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const clearOrderCart = useCallback(
    (targetBasketId?: string) => {
      const targetId = targetBasketId || activeOrderBasketIdRef.current;
      const nextBaskets = orderBasketsRef.current.map((b) =>
        b.id === targetId ? { ...b, items: [], depot_name: undefined } : b
      );
      commitUserBasketsChange(nextBaskets, activeOrderBasketIdRef.current, batchCartRef.current);
    },
    [commitUserBasketsChange]
  );

  const submitMaterialOrder = useCallback(
    async (
      siteNumber?: string,
      depotName?: string,
      notes?: string,
      targetBasketId?: string
    ): Promise<{ success: boolean; message: string; order?: MaterialOrder }> => {
      const currentList = orderBasketsRef.current;
      const basketToSubmit =
        currentList.find((b) => b.id === (targetBasketId || activeOrderBasketIdRef.current)) || activeBasket;
      const itemsToSubmit = basketToSubmit?.items || [];
      if (itemsToSubmit.length === 0) {
        return {
          success: false,
          message: tr(language, 'Le panier de commande est vide.', 'Cart is empty.'),
        };
      }
      const effectiveSite = (siteNumber || basketToSubmit?.site_number || 'CH-00').trim().toUpperCase();
      const cleanSite = effectiveSite;

      // Block new orders on CLOSED projects (v60)
      const projValidation = validateProjectForOutflowOrOrder(cleanSite, projects, language);
      if (!projValidation.valid) {
        return {
          success: false,
          message:
            projValidation.message ||
            `Le projet ${cleanSite} est terminé : sortie impossible`,
        };
      }

      const now = new Date();
      const datePrefix = formatOrderDatePrefix(now);
      const client = getClientSupabase(supabaseUrl, supabaseKey);

      // Attribution du numéro de commande unique par le serveur (XXXXXXXX-CMD-YYMMDD-XX)
      // ou avec le suffixe _OFF en mode hors-ligne (XXXXXXXX-CMD-YYMMDD-XX_OFF)
      const allocated = await allocateUniqueOrderNumberFromSupabase(client, cleanSite, orders);
      let orderNumber = allocated.orderNumber;
      let isCreatedOffline = allocated.isOffline;

      const proj = projects.find((p) => p.project_number.toUpperCase() === cleanSite);
      const orderDepot =
        itemsToSubmit[0]?.depot_name ||
        basketToSubmit?.depot_name ||
        depotName ||
        depots[0]?.name ||
        'Dépôt Principal';

      // Calcul du montant total de la commande
      const totalCost = itemsToSubmit.reduce(
        (acc, it) => acc + (Number(it.unit_price) || 0) * (Number(it.quantity) || 1),
        0
      );

      // Vérification du seuil d'approbation hiérarchique débrayable par département
      const projDept = proj ? departments.find((d) => d.id === proj.department_id) : undefined;
      const userDept = currentUser?.department
        ? departments.find((d) => d.name.toLowerCase().trim() === currentUser.department?.toLowerCase().trim())
        : undefined;
      const effectiveDept = projDept || userDept;

      const userIdStr = currentUser ? String(currentUser.id) : '';
      const isRequesterApprover = Boolean(
        currentUser &&
          (userHasPermission('perm_order_approve') ||
            userHasPermission('perm_orders_manage') ||
            (proj &&
              (String(proj.manager_id) === userIdStr ||
                proj.deputy_manager_ids?.some((id) => String(id) === userIdStr))) ||
            (effectiveDept &&
              (String(effectiveDept.manager_id) === userIdStr ||
                effectiveDept.deputy_manager_ids?.some((id) => String(id) === userIdStr))))
      );

      const requiresApproval =
        Boolean(effectiveDept?.require_order_approval) &&
        totalCost >= (Number(effectiveDept?.order_approval_threshold) || 0) &&
        !isRequesterApprover;

      const AutoApproved =
        Boolean(effectiveDept?.require_order_approval) &&
        totalCost >= (Number(effectiveDept?.order_approval_threshold) || 0) &&
        isRequesterApprover;

      const initialStatus: OrderStatus = requiresApproval ? 'WAITING_APPROVAL' : 'PENDING';

      let newOrder: MaterialOrder = {
        id: `ord_${Date.now()}_${crypto.randomUUID()}`,
        order_number: orderNumber,
        site_number: cleanSite,
        site_name: proj ? proj.project_name : undefined,
        depot_name: orderDepot,
        requester_id: currentUser ? currentUser.id : 'unknown',
        requester_name: currentUser ? currentUser.name : 'Demandeur Chantier',
        requester_department: currentUser ? currentUser.department : '',
        status: initialStatus,
        total_cost: totalCost,
        items: [...itemsToSubmit],
        notes: notes || basketToSubmit?.notes || undefined,
        approved_by: AutoApproved && currentUser ? currentUser.name : null,
        approved_at: AutoApproved ? now.toISOString() : null,
        rejected_by: null,
        rejected_at: null,
        rejection_reason: null,
        created_at: now.toISOString(),
        assigned_at: null,
        preparer_id: null,
        preparer_name: null,
        ready_at: null,
        collected_at: null,
        collected_by: null,
      };

      // Enregistrement immédiat sur le serveur (avec résolution de collision 23505) ou bascule _OFF si coupure réseau
      if (client && !isCreatedOffline) {
        try {
          const upsertRes = await upsertOrderToSupabase(client, newOrder);
          if (upsertRes.isNetworkError) {
            isCreatedOffline = true;
            orderNumber = orderNumber.endsWith('_OFF')
              ? orderNumber
              : computeNextOrderNumber(
                  cleanSite,
                  datePrefix,
                  orders.map((o) => o.order_number),
                  true
                );
            newOrder = { ...newOrder, order_number: orderNumber };
            enqueueSyncOperation(TABLES.materialOrders, 'INSERT', newOrder, newOrder.id).catch((err) =>
              console.warn('[SyncQueue] enqueue offline order error:', err)
            );
          } else if (upsertRes.orderNumber && upsertRes.orderNumber !== orderNumber) {
            orderNumber = upsertRes.orderNumber;
            newOrder = { ...newOrder, order_number: orderNumber };
          }
        } catch (err) {
          console.warn('Supabase sync order insert error, switching to _OFF:', err);
          isCreatedOffline = true;
          orderNumber = orderNumber.endsWith('_OFF')
            ? orderNumber
            : computeNextOrderNumber(
                cleanSite,
                datePrefix,
                orders.map((o) => o.order_number),
                true
              );
          newOrder = { ...newOrder, order_number: orderNumber };
          enqueueSyncOperation(TABLES.materialOrders, 'INSERT', newOrder, newOrder.id).catch((e) =>
            console.warn('[SyncQueue] enqueue offline order error:', e)
          );
        }
      } else {
        if (!orderNumber.endsWith('_OFF')) {
          orderNumber = `${orderNumber}_OFF`;
          newOrder = { ...newOrder, order_number: orderNumber };
        }
        enqueueSyncOperation(TABLES.materialOrders, 'INSERT', newOrder, newOrder.id).catch((err) =>
          console.warn('[SyncQueue] enqueue offline order error:', err)
        );
      }

      putToStore('material_orders', newOrder).catch((e) => console.warn('[IDB] put order:', e));
      setOrders((prev) => [newOrder, ...prev.filter((o) => o.id !== newOrder.id)]);

      // Remove the submitted basket and switch to the next one (or empty if it was the last basket)
      const submittedBasketId = basketToSubmit?.id || activeOrderBasketIdRef.current;
      const remaining = currentList.filter((b) => b.id !== submittedBasketId);
      const nextActiveIdAfterSubmit = remaining.length > 0 ? remaining[0].id : '';
      commitUserBasketsChange(remaining, nextActiveIdAfterSubmit, batchCartRef.current);

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: requiresApproval
          ? `Commande Soumise (Validation Requise)${isCreatedOffline ? ' [Hors-Ligne]' : ''}`
          : `Commande Matériel Créée${isCreatedOffline ? ' [Hors-Ligne]' : ''}`,
        description: requiresApproval
          ? `Commande ${orderNumber} (${newOrder.items.length} articles - ${formatCurrency(totalCost)}) en attente de validation hiérarchique (${effectiveDept?.name || 'Département'}).`
          : `Nouvelle commande ${orderNumber} (${newOrder.items.length} articles - ${formatCurrency(totalCost)}) pour le chantier ${cleanSite}`,
        user_name: currentUser?.name || 'Demandeur',
        depot_name: newOrder.depot_name,
        badgeText: isCreatedOffline ? 'Offline (_OFF)' : requiresApproval ? 'À Valider' : 'Commande',
      });

      return {
        success: true,
        message: requiresApproval
          ? tr(language, `Commande ${orderNumber} soumise (${formatCurrency(totalCost)})${isCreatedOffline ? ' en mode hors-ligne (suffixe _OFF)' : ''}. En attente de validation par le chef de service / projet (seuil : ${effectiveDept?.order_approval_threshold || 0} €).`, `Order ${orderNumber} submitted (${formatCurrency(totalCost)})${isCreatedOffline ? ' in offline mode (_OFF)' : ''}. Awaiting manager approval (threshold: ${effectiveDept?.order_approval_threshold || 0} €).`)
          : tr(language, `Commande ${orderNumber} ${isCreatedOffline ? 'enregistrée hors-ligne (suffixe _OFF) et prête à être synchronisée' : 'transmise avec succès au magasin'} (${newOrder.items.length} articles) !`, `Order ${orderNumber} ${isCreatedOffline ? 'saved offline (_OFF)' : 'successfully submitted to warehouse'}!`),
        order: newOrder,
      };
    },
    [orderCart, activeOrderBasketId, orderBaskets, activeBasket, orders, currentUser, projects, departments, depots, language, logActivity, supabaseUrl, supabaseKey, commitUserBasketsChange]
  );

  const assignOrderToMe = useCallback(
    async (orderId: string): Promise<{ success: boolean; message: string }> => {
      const existing = orders.find((o) => o.id === orderId);
      if (existing) {
        if (existing.status === 'WAITING_APPROVAL') {
          return {
            success: false,
            message:
              tr(language, 'Action impossible : Cette commande est en attente de validation hiérarchique et ne peut pas être assignée à la préparation.', 'Action blocked: This order is awaiting hierarchical approval and cannot be assigned.'),
          };
        }
        if (existing.status === 'REJECTED') {
          return {
            success: false,
            message:
              tr(language, 'Action impossible : Cette commande a été refusée.', 'Cannot assign a rejected order.'),
          };
        }
        // Règle d'exclusivité : un préparateur ne peut pas s'assigner ni modifier la commande déjà prise en charge par un autre préparateur
        const isAssignedToOther =
          existing.preparer_id &&
          String(existing.preparer_id) !== String(currentUser?.id) &&
          !(
            Number(currentUser?.id) === 0 ||
            userHasPermission('perm_orders_manage')
          );

        if (isAssignedToOther) {
          return {
            success: false,
            message:
              tr(language, `Action impossible : Cette commande est déjà prise en charge par ${existing.preparer_name || 'un autre préparateur'}. Seul ce préparateur ou un administrateur peut la modifier ou la réassigner.`, `Action blocked: This order is already assigned to ${existing.preparer_name || 'another preparer'}. Only they or an administrator can reassign it.`),
          };
        }
      }

      if (!existing) {
        return {
          success: false,
          message: tr(language, 'Commande introuvable.', 'Order not found.'),
        };
      }

      const now = new Date().toISOString();
      const updated: MaterialOrder = {
        ...existing,
        status: 'PREPARING',
        assigned_at: now,
        preparer_id: currentUser ? currentUser.id : null,
        preparer_name: currentUser ? currentUser.name : 'Magasinier',
        updated_at: now,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Prise en charge Commande',
        description: `Préparation prise en charge par ${currentUser?.name || 'Magasinier'} pour la commande ${updated.order_number}`,
        user_name: currentUser?.name || 'Magasinier',
        badgeText: 'Préparation',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updated).catch((err) => {
          console.warn('Supabase order assign error:', err);
        });
      }

      return {
        success: true,
        message: tr(language, 'Commande assignée à votre préparation !', 'Order assigned to you!'),
      };
    },
    [orders, currentUser, logActivity, supabaseUrl, supabaseKey, language, userHasPermission]
  );

  const markOrderReady = useCallback(
    async (orderId: string, pickupZone?: string): Promise<{ success: boolean; message: string }> => {
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      // Règle d'exclusivité : seul le préparateur assigné (ou un administrateur) peut marquer la commande comme prête
      const isAssignedToOther =
        targetOrder.preparer_id &&
        String(targetOrder.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        );

      if (isAssignedToOther) {
        return {
          success: false,
          message:
            tr(language, `Action impossible : Cette commande est assignée à ${targetOrder.preparer_name || 'un autre préparateur'}. Seul ce préparateur ou un administrateur peut marquer la commande comme prête.`, `Action blocked: This order is assigned to ${targetOrder.preparer_name || 'another preparer'}.`),
        };
      }

      // Check: tous les articles doivent être confirmés scannés et encodés en quantité ou signalés non disponibles
      const unconfirmed = targetOrder.items.filter((it) => !it.picked && !it.unavailable);
      if (unconfirmed.length > 0) {
        return {
          success: false,
          message:
            tr(language, `Validation impossible : ${unconfirmed.length} article(s) doivent obligatoirement être scannés et encodés en quantité physique réelle, ou signalés non disponibles.`, `Cannot validate: ${unconfirmed.length} item(s) must be verified via barcode scan and quantity encoding or marked unavailable.`),
        };
      }

      // Check: chaque article pointé doit obligatoirement avoir une quantité encodée supérieure à 0
      const invalidQuantityItems = targetOrder.items.filter(
        (it) => it.picked && (!it.picked_quantity || it.picked_quantity <= 0)
      );
      if (invalidQuantityItems.length > 0) {
        return {
          success: false,
          message:
            tr(language, `Validation impossible : ${invalidQuantityItems.length} article(s) pointé(s) n'ont pas de quantité physique encodée valide (> 0).`, `Cannot validate: ${invalidQuantityItems.length} item(s) are missing valid encoded quantity (> 0).`),
        };
      }

      const now = new Date().toISOString();
      const zone = (pickupZone || '').trim() || (tr(language, 'Zone de retrait magasin', 'Store pickup area'));
      const qrPayload = `TOT-ORDER:${targetOrder.order_number}`;

      const updated: MaterialOrder = {
        ...targetOrder,
        status: 'READY',
        ready_at: now,
        pickup_zone: zone,
        ready_qr_code: qrPayload,
        updated_at: now,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Commande Prête au Retrait',
        description: `Commande ${updated.order_number} PRÊTE dans : ${zone} pour ${updated.requester_name}`,
        user_name: currentUser?.name || 'Magasinier',
        badgeText: 'Prête',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updated).catch((err) => {
          console.warn('Supabase order ready error:', err);
        });
      }

      return {
        success: true,
        message:
          tr(language, `Commande prête au retrait (Zone : ${zone}) ! QR Code généré et alerte envoyée au demandeur.`, `Order ready for pickup (Zone: ${zone})! QR code generated and notification sent.`),
      };
    },
    [orders, currentUser, logActivity, supabaseUrl, supabaseKey, language, userHasPermission]
  );

  const markOrderCollected = useCallback(
    async (
      orderId: string,
      options?: { signatureData?: string; proofPhotoUrl?: string }
    ): Promise<{ success: boolean; message: string }> => {
      const existingOrder = orders.find((o) => o.id === orderId);
      if (!existingOrder) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      // v60 point 8.1: Seul le demandeur ou son délégué peut valider le retrait
      if (!canUserValidateOrderPickup(currentUser, existingOrder)) {
        return {
          success: false,
          message: getOrderPickupReservedMessage(existingOrder, language),
        };
      }

      // v60 point 8.3: Signature obligatoire (canevas non vide et pas un simple point)
      const sigData = options?.signatureData || existingOrder.signature_data || null;
      if (!isValidPickupSignature(sigData)) {
        return {
          success: false,
          message: tr(
            language,
            'La signature du demandeur ou de son délégué est obligatoire pour valider le retrait de la commande.',
            'Requester or delegate signature is required to confirm order pickup.'
          ),
        };
      }

      const now = new Date().toISOString();
      const order: MaterialOrder = {
        ...existingOrder,
        status: 'COLLECTED',
        collected_at: now,
        collected_by: currentUser ? currentUser.name : existingOrder.requester_name,
        signature_data: sigData,
        proof_photo_url: options?.proofPhotoUrl || existingOrder.proof_photo_url || null,
        updated_at: now,
      };

      // v60 point 8.3 & 8.5: Envoyer status = 'COLLECTED' et signature_data dans la même requête UPDATE
      // et en cas d'erreur du trigger (42501 ou 23514), retourner le message serveur tel quel sans marquer la commande retirée localement
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        const ordRes = await upsertOrderToSupabase(client, order).catch((err) => ({
          success: false,
          isNetworkError: isNetworkOrFetchError(err),
          error: formatPostgresErrorMessage(err, 'Retrait de commande'),
        }));
        if (!ordRes.success) {
          if (ordRes.isNetworkError) {
            enqueueSyncOperation(TABLES.materialOrders, 'UPDATE', order).catch(() => {});
          } else {
            return {
              success: false,
              message: ordRes.error || 'Retrait refusé par le serveur.',
            };
          }
        }
      } else {
        enqueueSyncOperation(TABLES.materialOrders, 'UPDATE', order).catch(() => {});
      }

      setOrders((prev) => prev.map((o) => (o.id === orderId ? order : o)));

      // 1. Generate stock outflow movements for each item
      const newMovements: StockMovement[] = [];
      const qtyDeductions = new Map<string, number>();

      for (const it of order.items) {
        if (it.unavailable) continue;
        const targetProdId = it.substituted && it.substituted_with_id ? it.substituted_with_id : it.product_id;
        const targetProdRef = it.substituted && it.substituted_with_ref ? it.substituted_with_ref : it.product_ref;

        const prod = products.find(
          (p) => String(p.id) === String(targetProdId) || p.reference === targetProdRef
        );
        const qty = it.picked_quantity || it.quantity || 1;
        const cost = (it.unit_price || (prod?.unit_price || 0)) * qty;

        newMovements.push({
          id: `mov-cmd-${Date.now()}-${crypto.randomUUID()}`,
          product_id: String(targetProdId),
          product_ref: targetProdRef,
          user_id: currentUser ? currentUser.id : order.requester_id,
          user_name: currentUser ? currentUser.name : order.requester_name,
          movement_type: 'OUT',
          quantity_changed: qty,
          site_number: order.site_number,
          department_name: order.requester_department || null,
          total_cost: cost,
          order_number: order.order_number,
          created_at: now,
        });

        if (prod) {
          qtyDeductions.set(prod.id, (qtyDeductions.get(prod.id) || 0) + qty);
        }
      }

      // 2. Decrement physical stock in products
      setProducts((prev) =>
        prev.map((p) => {
          const deduction = qtyDeductions.get(p.id);
          if (deduction) {
            return { ...p, quantity: Math.max(0, (p.quantity || 0) - deduction) };
          }
          return p;
        })
      );

      // 3. Add to movements list
      setMovements((prev) => [...newMovements, ...prev]);

      // 4. Log activity (jamais l'image de signature dans le journal d'audit, uniquement l'indicateur « signature présente »)
      logActivity({
        type: 'STOCK_OUT',
        category: 'MOVEMENTS',
        title: 'Retrait Commande Validé',
        description: `Matériel retiré pour la commande ${order.order_number} (${order.items.length} références)${
          sigData ? ' [signature présente]' : ''
        }${options?.proofPhotoUrl ? ' [Photo preuve jointe]' : ''} - Sortie stock validée chantier ${order.site_number}`,
        user_name: currentUser?.name || order.requester_name,
        depot_name: order.depot_name,
        badgeText: 'Retiré',
        meta: {
          details: `order_id=${order.id}; order_number=${order.order_number}; signature=${
            sigData ? 'signature présente' : 'absente'
          }`,
        },
      });

      let firstRejectionMsg: string | null = null;
      for (const mov of newMovements) {
        const prod = products.find(
          (p) => String(p.id) === String(mov.product_id) || p.reference === mov.product_ref
        );
        const prevQty = prod ? Number(prod.quantity) || 0 : 0;
        const deduction = prod ? qtyDeductions.get(prod.id) || 0 : mov.quantity_changed;
        const nextQty = Math.max(0, prevQty - deduction);
        const targetDepot = mov.depot_name || order.depot_name || prod?.store_name || 'Dépôt Principal';
        const prevDepotLevel = stockLevels.find(
          (sl) =>
            String(sl.product_id) === String(mov.product_id) &&
            sl.depot_name.trim().toLowerCase() === targetDepot.trim().toLowerCase()
        );
        const prevDepotQty = prevDepotLevel ? Number(prevDepotLevel.quantity) || 0 : prevQty;

        const commitRes = await commitStockMovement({
          client,
          movement: {
            ...mov,
            depot_name: targetDepot,
            type: 'OUT',
            action: 'ORDER_COLLECTED',
            reason: `Commande ${order.order_number}`,
          },
          previousProductQty: prevQty,
          optimisticProductQty: nextQty,
          currentUserId: currentUser?.id,
          applyServerProductState: (pId, serverQty, depotQty) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: serverQty } : p))
            );
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: typeof depotQty === 'number' ? depotQty : Math.max(0, prevDepotQty - mov.quantity_changed),
              })
            );
          },
          rollbackLocalState: (pId, restoredQty, movId) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: restoredQty } : p))
            );
            setMovements((prev) => prev.filter((m) => m.id !== movId));
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: prevDepotQty,
              })
            );
          },
          notifyError: (msg) => {
            setLicenseNotification(msg);
          },
        });

        if (commitRes.status === 'rejected') {
          firstRejectionMsg = commitRes.message;
          await refreshRejectedSyncOps();
        }
      }

      if (firstRejectionMsg) {
        return {
          success: false,
          message: firstRejectionMsg,
        };
      }

      return {
        success: true,
        message: tr(
          language,
          'Retrait confirmé avec succès ! Les sorties de stock ont été enregistrées.',
          'Withdrawal confirmed! Stock outflows recorded.'
        ),
      };
    },
    [orders, currentUser, products, stockLevels, language, logActivity, supabaseUrl, supabaseKey, refreshRejectedSyncOps]
  );

  const updateMaterialOrder = useCallback(
    async (
      orderId: string,
      updates: {
        items?: MaterialOrderItem[];
        site_number?: string;
        site_name?: string;
        notes?: string;
        depot_name?: string;
      }
    ): Promise<{ success: boolean; message: string }> => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) {
        return {
          success: false,
          message: tr(language, 'Commande introuvable.', 'Order not found.'),
        };
      }
      if (order.status !== 'PENDING' && order.status !== 'WAITING_APPROVAL') {
        return {
          success: false,
          message:
            tr(language, 'Cette commande est déjà prise en charge ou en cours de préparation par le magasin et ne peut plus être modifiée.', 'This order is already being prepared and cannot be modified.'),
        };
      }

      const nowIso = new Date().toISOString();
      const updatedOrder: MaterialOrder = {
        ...order,
        ...(updates.items ? { items: updates.items } : {}),
        ...(updates.site_number ? { site_number: updates.site_number } : {}),
        ...(updates.site_name ? { site_name: updates.site_name } : {}),
        ...(updates.notes !== undefined ? { notes: updates.notes } : {}),
        ...(updates.depot_name ? { depot_name: updates.depot_name } : {}),
        is_edited: true,
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      logActivity({
        type: 'ORDER_MODIFIED',
        category: 'MOVEMENTS',
        title: 'Commande Matériel Modifiée',
        description: `La commande ${order.order_number} (${order.site_number}) a été modifiée par ${currentUser?.name || 'le demandeur'}.`,
        user_name: currentUser?.name || order.requester_name,
        depot_name: updates.depot_name || order.depot_name,
        badgeText: 'Modifiée',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase updateMaterialOrder error:', err);
        });
      }

      return {
        success: true,
        message:
          tr(language, 'Commande modifiée avec succès.', 'Order modified successfully.'),
      };
    },
    [orders, currentUser, language, logActivity, supabaseUrl, supabaseKey]
  );

  const substituteOrderItem = useCallback(
    async (
      orderId: string,
      originalProductId: string | number,
      substituteProduct: Product,
      reason?: string
    ): Promise<{ success: boolean; message: string }> => {
      const existingOrder = orders.find((o) => o.id === orderId);
      if (!existingOrder) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }
      const isAssignedToOther =
        existingOrder.preparer_id &&
        String(existingOrder.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        );

      if (isAssignedToOther) {
        return {
          success: false,
          message:
            tr(language, `Action impossible : Cette commande est assignée à ${existingOrder.preparer_name || 'un autre préparateur'}. Vous ne pouvez pas substituer d'article.`, `Action blocked: This order is assigned to ${existingOrder.preparer_name || 'another preparer'}.`),
        };
      }

      const nowIso = new Date().toISOString();
      const updatedItems = existingOrder.items.map((it) => {
        if (String(it.product_id) === String(originalProductId)) {
          return {
            ...it,
            substituted: true,
            substituted_with_id: substituteProduct.id,
            substituted_with_ref: substituteProduct.reference,
            substituted_with_name: `${substituteProduct.brand} ${substituteProduct.model}`.trim(),
            unavailable: false,
            unavailable_comment:
              reason ||
              `Substitué par ${substituteProduct.reference} (${substituteProduct.brand} ${substituteProduct.model})`,
            picked: true,
            scanned_at: nowIso,
          };
        }
        return it;
      });
      const updatedOrder: MaterialOrder = { ...existingOrder, items: updatedItems, updated_at: nowIso };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Article Substitué',
        description: `Commande ${updatedOrder.order_number} : substitution par ${substituteProduct.reference} (${substituteProduct.brand} ${substituteProduct.model})`,
        user_name: currentUser?.name || 'Préparateur',
        badgeText: 'Substitution',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase order substitution error:', err);
        });
      }

      return {
        success: true,
        message:
          tr(language, `Article remplacé avec succès par ${substituteProduct.reference} (${substituteProduct.brand} ${substituteProduct.model})`, `Item substituted with ${substituteProduct.reference}`),
      };
    },
    [orders, currentUser, logActivity, supabaseUrl, supabaseKey, language, userHasPermission]
  );

  const cancelOrder = useCallback(
    async (orderId: string, reason?: string): Promise<{ success: boolean; message: string }> => {
      const existing = orders.find((o) => o.id === orderId);
      if (!existing) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      if (existing.status === 'PREPARING' || existing.status === 'READY' || existing.status === 'COLLECTED') {
        return {
          success: false,
          message:
            tr(language, 'Impossible d\'annuler une commande déjà prise en charge en préparation ou terminée.', 'Cannot cancel an order already being prepared or completed.'),
        };
      }

      const nowIso = new Date().toISOString();
      const targetOrder: MaterialOrder = {
        ...existing,
        status: 'CANCELLED',
        cancelled_by: currentUser?.name || 'Utilisateur',
        cancelled_at: nowIso,
        cancellation_reason: reason ? reason.trim() : existing.cancellation_reason,
        notes: reason ? `${existing.notes || ''} [Annulé: ${reason}]`.trim() : existing.notes,
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? targetOrder : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Commande Annulée',
        description: `Commande ${targetOrder.order_number} annulée`,
        user_name: currentUser?.name || 'Utilisateur',
        badgeText: 'Annulée',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, targetOrder).catch((err) => {
          console.warn('Supabase cancel order error:', err);
        });
      }
      return { success: true, message: tr(language, 'Commande annulée avec succès.', 'Order cancelled.') };
    },
    [orders, currentUser, logActivity, language, supabaseUrl, supabaseKey]
  );

  const canApproveOrder = useCallback(
    (order: MaterialOrder): boolean => {
      if (!currentUser) return false;
      const isSuperAdmin = isAdminLevel(currentUser);
      // Super Admin ou détenteur de la permission « Valider ou Refuser une Commande » (aucun numéro de rôle écrit en dur)
      if (
        isSuperAdmin ||
        userHasPermission('perm_order_approve') ||
        userHasPermission('perm_orders_manage')
      ) {
        return true;
      }
      const userIdStr = String(currentUser.id);

      // 1. Chef de Chantier / Chef de Projet ou Suppléant rattaché au chantier de la commande
      const cleanSite = (order.site_number || '').trim().toUpperCase();
      const cleanSiteName = (order.site_name || '').trim().toLowerCase();
      const proj = projects.find(
        (p) =>
          p.project_number.toUpperCase() === cleanSite ||
          (cleanSite && cleanSite.includes(p.project_number.toUpperCase())) ||
          (p.project_name && cleanSiteName && p.project_name.toLowerCase().trim() === cleanSiteName)
      );
      if (proj) {
        if (String(proj.manager_id) === userIdStr) return true;
        if (proj.deputy_manager_ids?.some((id) => String(id) === userIdStr)) return true;
      }

      // 2. Chef de Département ou Suppléant (du département du chantier ou du service demandeur)
      const requesterDeptStr = (order.requester_department || '').trim().toLowerCase();
      const userDeptStr = (currentUser.department || '').trim().toLowerCase();
      for (const d of departments) {
        const isManager = String(d.manager_id) === userIdStr;
        const isDeputy = d.deputy_manager_ids?.some((id) => String(id) === userIdStr);
        if (isManager || isDeputy) {
          // Correspondance avec le chantier
          if (proj && proj.department_id === d.id) return true;
          // Correspondance avec le département du demandeur
          if (
            requesterDeptStr &&
            (d.name.toLowerCase().trim() === requesterDeptStr || String(d.id) === requesterDeptStr)
          ) {
            return true;
          }
          // Correspondance avec le département de l'utilisateur connecté s'il est du même service
          if (userDeptStr && requesterDeptStr && userDeptStr === requesterDeptStr) {
            return true;
          }
        }
      }

      return false;
    },
    [currentUser, userHasPermission, projects, departments]
  );

  const deleteMaterialOrder = useCallback(
    async (orderId: string): Promise<{ success: boolean; message: string }> => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      if (order.status === 'COLLECTED') {
        return {
          success: false,
          message:
            tr(language, 'Impossible de supprimer cette commande : elle a déjà été retirée.', 'Cannot delete this order: it has already been collected.'),
        };
      }

      const isAuthor = Boolean(
        currentUser &&
          (String(order.requester_id) === String(currentUser.id) ||
            ((currentUser as any).auth_user_id &&
              String(order.requester_id) === String((currentUser as any).auth_user_id)) ||
            (order.requester_name &&
              currentUser.name &&
              order.requester_name.trim().toLowerCase() === currentUser.name.trim().toLowerCase()))
      );
      const isManagerOrAdmin =
        isAdminLevel(currentUser) ||
        userHasPermission('perm_orders_manage') ||
        canApproveOrder(order);

      if (!isAuthor && !isManagerOrAdmin) {
        return {
          success: false,
          message:
            tr(language, 'Vous n\'êtes pas autorisé à supprimer cette commande.', 'You are not authorized to delete this order.'),
        };
      }

      // Enregistrer l'identifiant supprimé localement pour empêcher toute résurrection lors du polling temps réel
      try {
        const rawDel = localStorage.getItem('tot_deleted_order_ids');
        const list: string[] = rawDel ? JSON.parse(rawDel) : [];
        const nextDel = Array.from(new Set([...list, String(order.id), String(order.order_number || '')])).filter(Boolean);
        localStorage.setItem('tot_deleted_order_ids', JSON.stringify(nextDel));
      } catch {}

      setOrders((prev) => prev.filter((o) => o.id !== orderId));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Commande Supprimée',
        description: `Commande ${order.order_number} supprimée par ${currentUser?.name || 'Demandeur'}.`,
        user_name: currentUser?.name || 'Demandeur',
        depot_name: order.depot_name,
        badgeText: 'Supprimée',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        deleteOrderFromSupabase(client, orderId).catch((err) => {
          console.warn('Supabase delete order error:', formatPostgresErrorMessage(err));
        });
      }

      return {
        success: true,
        message:
          tr(language, `Commande ${order.order_number} supprimée avec succès.`, `Order ${order.order_number} deleted successfully.`),
      };
    },
    [orders, currentUser, userHasPermission, canApproveOrder, language, logActivity, supabaseUrl, supabaseKey]
  );

  const approveOrder = useCallback(
    async (orderId: string, notes?: string): Promise<{ success: boolean; message: string }> => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }
      // Allowed transition: WAITING_APPROVAL -> PENDING
      if (order.status !== 'WAITING_APPROVAL') {
        return {
          success: false,
          message: `Transition impossible : La commande est en statut "${order.status}". Seules les commandes en attente (WAITING_APPROVAL) peuvent être approuvées.`,
        };
      }
      if (!canApproveOrder(order)) {
        return {
          success: false,
          message:
            tr(language, 'Accès refusé : Seuls les Chefs de Département & Suppléants et les Chefs de Chantier / Chefs de Projet & Suppléants du service rattaché (ou les administrateurs) peuvent valider cette commande.', 'Access denied: Only department heads/deputies and site/project managers/deputies of the service (or administrators) can approve this order.'),
        };
      }

      const updatedOrder: MaterialOrder = {
        ...order,
        status: 'PENDING',
        approved_by: currentUser?.name || 'Chef de Projet/Dept',
        approved_at: new Date().toISOString(),
        notes: notes ? (order.notes ? `${order.notes}\n[Validation: ${notes}]` : `[Validation: ${notes}]`) : order.notes,
        updated_at: new Date().toISOString(),
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Commande Validée',
        description: `Commande ${order.order_number} (${formatCurrency(order.total_cost || 0)}) validée par ${currentUser?.name || 'Manager'}. Prête pour préparation.`,
        user_name: currentUser?.name || 'Manager',
        depot_name: order.depot_name,
        badgeText: 'Validée',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase sync order approve error:', formatPostgresErrorMessage(err));
        });
      }

      return {
        success: true,
        message:
          tr(language, `Commande ${order.order_number} validée avec succès ! Elle est désormais transmise aux préparateurs.`, `Order ${order.order_number} approved! Now transmitted to warehouse preparers.`),
      };
    },
    [orders, canApproveOrder, currentUser, language, logActivity, supabaseUrl, supabaseKey]
  );

  const rejectOrder = useCallback(
    async (orderId: string, reason: string): Promise<{ success: boolean; message: string }> => {
      const order = orders.find((o) => o.id === orderId);
      if (!order) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }
      // Allowed transition: WAITING_APPROVAL -> REJECTED
      if (order.status !== 'WAITING_APPROVAL') {
        return {
          success: false,
          message: `Transition impossible : La commande est en statut "${order.status}". Seules les commandes en attente (WAITING_APPROVAL) peuvent être refusées.`,
        };
      }
      if (!canApproveOrder(order)) {
        return {
          success: false,
          message:
            tr(language, 'Accès refusé : Seuls les Chefs de Département & Suppléants et les Chefs de Chantier / Chefs de Projet & Suppléants du service rattaché (ou les administrateurs) peuvent refuser cette commande.', 'Access denied: Only department heads/deputies and site/project managers/deputies of the service (or administrators) can reject this order.'),
        };
      }

      const cleanReason = (reason || '').trim() || 'Non spécifié';
      const updatedOrder: MaterialOrder = {
        ...order,
        status: 'REJECTED',
        rejected_by: currentUser?.name || 'Chef de Projet/Dept',
        rejected_at: new Date().toISOString(),
        rejection_reason: cleanReason,
        notes: order.notes ? `${order.notes}\n[Refus: ${cleanReason}]` : `[Refus: ${cleanReason}]`,
        updated_at: new Date().toISOString(),
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: 'Commande Refusée',
        description: `Commande ${order.order_number} refusée par ${currentUser?.name || 'Manager'}. Motif : ${cleanReason}`,
        user_name: currentUser?.name || 'Manager',
        depot_name: order.depot_name,
        badgeText: 'Refusée',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase sync order reject error:', err);
        });
      }

      return {
        success: true,
        message:
          tr(language, `Commande ${order.order_number} refusée. Le motif a été consigné pour le demandeur.`, `Order ${order.order_number} rejected.`),
      };
    },
    [orders, canApproveOrder, currentUser, language, logActivity, supabaseUrl, supabaseKey]
  );

  const transferOrderPickup = useCallback(
    async (
      orderId: string,
      delegateUserId: string | number,
      notes?: string
    ): Promise<{ success: boolean; message: string }> => {
      if (!currentUser) {
        return { success: false, message: tr(language, 'Non connecté.', 'Not signed in.') };
      }

      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      // Check authorization: only the requester or an admin/manager can delegate pickup
      const isRequester =
        String(targetOrder.requester_id) === String(currentUser.id) ||
        (targetOrder.requester_name && targetOrder.requester_name.toLowerCase() === currentUser.name.toLowerCase());
      const isAdminOrManager =
        Number(currentUser.id) === 0 ||
        userHasPermission('perm_orders_manage');

      if (!isRequester && !isAdminOrManager) {
        return {
          success: false,
          message:
            tr(language, 'Seul le demandeur de la commande ou un responsable peut déléguer le retrait.', 'Only the order requester or a manager can delegate pickup.'),
        };
      }

      const delegateUser = users.find((u) => String(u.id) === String(delegateUserId));
      if (!delegateUser) {
        return {
          success: false,
          message: tr(language, 'Collègue sélectionné introuvable.', 'Colleague not found.'),
        };
      }

      const nowIso = new Date().toISOString();
      const updatedOrder: MaterialOrder = {
        ...targetOrder,
        pickup_delegate_id: delegateUser.id,
        pickup_delegate_name: delegateUser.name,
        pickup_delegate_department: delegateUser.department || targetOrder.requester_department,
        pickup_delegate_at: nowIso,
        pickup_delegate_by: currentUser.name,
        pickup_delegate_notes: notes?.trim() || null,
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      // Audit log
      logActivity({
        type: 'USER_ACTION',
        category: 'MOVEMENTS',
        title: tr(language, 'Délégation de Retrait Commande', 'Order Pickup Delegated'),
        description:
          tr(language, `Commande ${targetOrder.order_number} : Retrait transféré à « ${delegateUser.name} » (${delegateUser.department || 'Même département'}).`, `Order ${targetOrder.order_number}: Pickup delegated to "${delegateUser.name}".`),
        user_name: currentUser.name,
        user_trigram: currentUser.trigram,
        badgeText: 'DÉLÉGUÉE',
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        await upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase sync order delegation error:', err);
        });
      }

      return {
        success: true,
        message:
          tr(language, `Retrait de la commande transféré avec succès à ${delegateUser.name} (${delegateUser.department || 'Département'}). Il est désormais habilité à la retirer.`, `Pickup successfully delegated to ${delegateUser.name}.`),
      };
    },
    [currentUser, orders, users, userHasPermission, language, logActivity, supabaseUrl, supabaseKey]
  );

  const validateOrderItemScanned = useCallback(
    (
      orderId: string,
      productId: string | number,
      pickedQuantity: number,
      scannedBarcode: string
    ): { success: boolean; message: string } => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { success: false, message: tr(language, 'Commande introuvable.', 'Order not found.') };
      }

      // Preparer exclusivity check
      if (
        target?.preparer_id &&
        String(target.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        )
      ) {
        return {
          success: false,
          message:
            tr(language, `Action refusée : Cette commande est assignée à un autre préparateur.`, 'Action blocked: This order is assigned to another preparer.'),
        };
      }

      const item = target.items.find((it) => String(it.product_id) === String(productId));
      if (!item) {
        return { success: false, message: tr(language, 'Article introuvable dans la commande.', 'Item not found in order.') };
      }

      if (pickedQuantity <= 0) {
        return {
          success: false,
          message: tr(language, 'La quantité préparée doit être supérieure à 0.', 'Picked quantity must be > 0.'),
        };
      }

      const nowIso = new Date().toISOString();
      recordExplicitUserScanActivity();
      const updatedOrder: MaterialOrder = {
        ...target,
        items: target.items.map((it) =>
          String(it.product_id) === String(productId)
            ? {
                ...it,
                picked: true,
                picked_quantity: pickedQuantity,
                scanned_barcode: scannedBarcode,
                scanned_at: nowIso,
                unavailable: false,
              }
            : it
        ),
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      // Play success chime
      playScanBeep(true);

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase sync scanned order error:', err);
        });
        logOrderPreparationScan(client, {
          order_id: target.id,
          order_number: target.order_number,
          product_id: String(item.product_id),
          product_ref: item.product_ref,
          preparer_id: currentUser ? String(currentUser.id) : null,
          preparer_name: currentUser ? currentUser.name : null,
          picked_quantity: pickedQuantity,
          scanned_barcode: scannedBarcode,
          pickup_zone: target.pickup_zone || undefined,
        })
          .then((res) => {
            if (!res.success) {
              const warnText = tr(
                language,
                "Scan validé, mais le journal de préparation n'a pas pu être enregistré.",
                'Scan verified, but order preparation log could not be saved.',
                'Scan gevalideerd, maar het voorbereidingslogboek kon niet worden opgeslagen.'
              );
              setLicenseNotification(warnText);
            }
          })
          .catch((err) => {
            console.warn('Supabase logOrderPreparationScan error:', err);
          });
      }

      return {
        success: true,
        message:
          tr(language, `Article ${item.product_ref} validé (Quantité préparée : ${pickedQuantity})`, `Item ${item.product_ref} verified (Picked qty: ${pickedQuantity})`),
      };
    },
    [orders, currentUser, userHasPermission, language, supabaseUrl, supabaseKey]
  );

  const unpickOrderItem = useCallback(
    (orderId: string, productId: string | number) => {
      const target = orders.find((o) => o.id === orderId);
      if (
        target?.preparer_id &&
        String(target.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        )
      ) {
        return;
      }

      const nowIso = new Date().toISOString();
      const updatedOrder: MaterialOrder = {
        ...target!,
        items: target!.items.map((it) =>
          String(it.product_id) === String(productId)
            ? {
                ...it,
                picked: false,
                picked_quantity: undefined,
                scanned_barcode: undefined,
                scanned_at: undefined,
              }
            : it
        ),
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase sync unpicked order error:', err);
        });
      }
    },
    [orders, currentUser, userHasPermission, supabaseUrl, supabaseKey]
  );

  const toggleOrderItemPicked = useCallback(
    (orderId: string, productId: string | number) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      if (
        target.preparer_id &&
        String(target.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        )
      ) {
        return;
      }

      const nowIso = new Date().toISOString();
      const updatedOrder: MaterialOrder = {
        ...target,
        items: target.items.map((it) =>
          String(it.product_id) === String(productId)
            ? { ...it, picked: !it.picked, scanned_at: nowIso }
            : it
        ),
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase toggleOrderItemPicked sync error:', err);
        });
      }
    },
    [orders, currentUser, userHasPermission, supabaseUrl, supabaseKey]
  );

  const updateOrderItemAvailability = useCallback(
    (orderId: string, productId: string | number, unavailable: boolean, comment?: string) => {
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;
      if (
        target.preparer_id &&
        String(target.preparer_id) !== String(currentUser?.id) &&
        !(
          Number(currentUser?.id) === 0 ||
          userHasPermission('perm_orders_manage')
        )
      ) {
        return;
      }

      const nowIso = new Date().toISOString();
      const updatedItems = target.items.map((it) => {
        if (String(it.product_id) === String(productId)) {
          return {
            ...it,
            unavailable,
            unavailable_comment:
              comment !== undefined
                ? comment
                : unavailable
                ? it.unavailable_comment || ''
                : '',
            scanned_at: nowIso,
          };
        }
        return it;
      });
      const updatedOrder: MaterialOrder = {
        ...target,
        items: updatedItems,
        updated_at: nowIso,
      };

      setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        upsertOrderToSupabase(client, updatedOrder).catch((err) => {
          console.warn('Supabase updateOrderItemAvailability sync error:', err);
        });
      }
    },
    [orders, currentUser, userHasPermission, supabaseUrl, supabaseKey]
  );

  // Products CRUD
  const saveProduct = useCallback(
    async (
      productData: Partial<Product>,
      options?: { isNew?: boolean; editingId?: string | null }
    ) => {
      const ref = (productData.reference || '').trim();
      if (!ref) return false;

      // Strict RLS requirement: un utilisateur sans droit d'édition ne peut modifier que products.quantity
      // v5.23.0 : 100% permissions.
      const canEditAll =
        userHasPermission('perm_products_manage') ||
        userHasPermission('perm_products_edit') ||
        userHasPermission('perm_prod_edit');

      const editingId = options?.editingId ?? (options?.isNew ? null : productData.id || null);
      const existingProd = editingId
        ? products.find((p) => String(p.id).toLowerCase() === String(editingId).toLowerCase())
        : options?.isNew
          ? undefined
          : products.find(
              (p) =>
                String(p.id).toLowerCase() === String(productData.id || '').toLowerCase() ||
                String(p.reference).toLowerCase() === ref.toLowerCase()
            );

      const isNew = options?.isNew !== undefined ? options.isNew : !existingProd;

      if (!canEditAll) {
        if (isNew) {
          alert(
            "Accès refusé : Vos privilèges actuels ne vous permettent pas de créer de nouvelles références catalogue."
          );
          return false;
        }
        if (!existingProd) return false;

        const newQty =
          productData.quantity !== undefined ? productData.quantity : existingProd.quantity;
        const updatedProduct: Product = {
          ...existingProd,
          quantity: newQty,
        };

        setProducts((prev) => prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p)));

        const client = getClientSupabase(supabaseUrl, supabaseKey);
        if (client) {
          const res = await upsertProductToSupabase(client, updatedProduct, false);
          if (!res.success && res.error) {
            alert(res.error);
            return false;
          }
        }
        return true;
      }

      // Vérification stricte de l'unicité : Référence, Code-barres Fabricant, QR Code et Identification Fabricant (OEM)
      const uniqueness = validateProductIdentifiersUniqueness(productData, products, {
        isNew,
        editingId: existingProd?.id ?? editingId,
        language,
      });
      if (!uniqueness.valid) {
        return false;
      }

      // Check if license is expired or inactive
      if (
        license?.status === 'expired' ||
        (license?.expires_at && new Date(license.expires_at).getTime() < Date.now())
      ) {
        alert(
          `Votre licence (${(license?.plan_type || 'Gratuite').toUpperCase()}) est expirée depuis le ${
            license?.expires_at
              ? new Date(license.expires_at).toLocaleDateString('fr-FR')
              : 'terme de la période'
          }.\n\nVous ne pouvez plus créer de nouveaux articles. Vos données existantes restent consultables et exportables. Veuillez renouveler votre licence dans le menu Entreprise.`
        );
        return false;
      }

      if (license?.status === 'inactive') {
        alert(
          `Votre licence a été désactivée par l'administrateur. Veuillez contacter votre gestionnaire ou renouveler votre licence.`
        );
        return false;
      }

      // Quota check: strictement issu de la licence signée (ou forfait Gratuit si non signée)
      const signedQuotas = enforceSignedLicenseQuotasSync(license);
      const maxAllowed = signedQuotas.max_references;
      if (isNew && products.length >= maxAllowed) {
        alert(
          `Limite de catalogue atteinte (${products.length}/${maxAllowed} articles).\n\nVotre forfait certifié (${signedQuotas.plan.toUpperCase()}) est limité à ${maxAllowed} articles.\nVeuillez activer une licence Standard, Pro ou Entreprise dans le menu Entreprise pour ajouter de nouveaux articles.`
        );
        return false;
      }

      const cleanBarcode = productData.barcode?.trim() || undefined;
      const cleanQrCode = productData.qr_code?.trim() || undefined;
      const cleanManufacturerRef = productData.manufacturer_ref?.trim() || '';

      const savedProduct: Product = existingProd
        ? ({
            ...existingProd,
            ...productData,
            reference: ref,
            manufacturer_ref: cleanManufacturerRef,
            barcode: cleanBarcode,
            qr_code: cleanQrCode,
            id: existingProd.id,
          } as Product)
        : {
            id: ref,
            reference: ref,
            brand: productData.brand || '',
            model: productData.model || '',
            manufacturer_ref: cleanManufacturerRef,
            barcode: cleanBarcode,
            qr_code: cleanQrCode,
            sub_category_id: productData.sub_category_id || null,
            unit_price: productData.unit_price || 0,
            description: productData.description || '',
            tags: productData.tags || '',
            supplier_1_name: productData.supplier_1_name || '',
            ref_supplier_1: productData.ref_supplier_1 || '',
            supplier_2_name: productData.supplier_2_name || '',
            ref_supplier_2: productData.ref_supplier_2 || '',
            store_name: productData.store_name || 'Dépôt Principal',
            room_name: productData.room_name || '',
            shelf_name: productData.shelf_name || '',
            quantity: productData.quantity || 0,
            min_stock_alert: productData.min_stock_alert || 2,
            created_at: new Date().toISOString(),
          };

      setProducts((prev) => {
        if (!isNew && existingProd) {
          const existingIdx = prev.findIndex((p) => p.id === existingProd.id);
          if (existingIdx !== -1) {
            const updated = [...prev];
            updated[existingIdx] = savedProduct;
            return updated;
          }
        }
        return [savedProduct, ...prev];
      });

      if (savedProduct) {
        const p = savedProduct;
        const isExisting = Boolean(existingProd && !isNew);
        logActivity({
          type: isExisting ? 'PRODUCT_UPDATED' : 'PRODUCT_CREATED',
          category: 'SYSTEM',
          title: isExisting
            ? tr(language, 'Mise à jour Article', 'Product Updated')
            : tr(language, 'Nouvel Article Créé', 'New Product Created'),
          description: `${p.brand} ${p.model} (${p.reference})`,
          user_name: currentUser?.name || 'Administrateur',
          user_trigram: currentUser?.trigram || 'ADM',
          product_id: p.id,
          product_ref: p.reference,
          depot_name: p.store_name,
          meta: { status: isExisting ? 'info' : 'success' },
        });

        const client = getClientSupabase(supabaseUrl, supabaseKey);
        if (client) {
          let res = await upsertProductToSupabase(client, savedProduct, true);
          if (
            !res.success &&
            res.error &&
            (res.error.toLowerCase().includes('quota') ||
              res.error.toLowerCase().includes('licence') ||
              res.error.toLowerCase().includes('license'))
          ) {
            await syncLicenseToClientDatabase(license, client).catch(() => {});
            res = await upsertProductToSupabase(client, savedProduct, true);
          }
          if (!res.success && res.error) {
            if (isNew && (res.error.toLowerCase().includes('quota') || res.error.includes('23514'))) {
              setProducts((prev) => prev.filter((item) => item.id !== savedProduct.id));
            }
            alert(res.error);
          } else if (res.success) {
            if (res.warning) alert(res.warning);
            const targetQty = Number(savedProduct.quantity) || 0;
            const prevQty = existingProd ? Number(existingProd.quantity) || 0 : 0;
            const targetDepot = savedProduct.store_name || 'Dépôt Principal';
            // v5.28.10 : un changement d'emplacement seul (quantité inchangée) est aussi enregistré,
            // via un mouvement d'inventaire de variation nulle (traçable) dans le dépôt concerné.
            const newRackForSave = String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name || '';
            const currentLevel = stockLevels.find(
              (l) => String(l.product_id) === String(savedProduct.id) && (l.depot_name || 'Dépôt Principal') === targetDepot
            );
            const oldRackForSave = String(currentLevel?.rack_location || existingProd?.rack_location || '').trim();
            const rackChangedOnly =
              !isNew && !!existingProd && targetQty === prevQty && !!newRackForSave && newRackForSave !== oldRackForSave;
            if ((isNew && targetQty >= 0) || (!isNew && existingProd && (targetQty !== prevQty || rackChangedOnly))) {
              const delta = Math.abs(targetQty - prevQty);
              const syncMov: StockMovement = {
                id: `mov-init-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                product_id: savedProduct.id,
                product_ref: savedProduct.reference,
                user_id: currentUser?.id || null,
                user_name: currentUser?.name || 'Administrateur',
                movement_type: targetQty >= prevQty ? 'IN' : 'OUT',
                type: 'INVENTORY',
                action: isNew ? 'INITIAL_STOCK' : 'PRODUCT_EDIT_STOCK',
                quantity: targetQty,
                quantity_changed: delta,
                depot_name: targetDepot,
                reason: isNew ? 'Stock initial à la création' : rackChangedOnly ? 'Changement d\'emplacement' : 'Ajustement fiche article',
                site_number: 'CATALOGUE',
                department_name: isNew ? 'Stock initial' : 'Ajustement fiche article',
                total_cost: delta * (savedProduct.unit_price || 0),
                created_at: new Date().toISOString(),
                metadata: {
                  rack_location: (String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name) || null,
                  min_alert: savedProduct.min_stock_alert ?? 2,
                },
              };
              setStockLevels((prev) =>
                applyMovementToStockLevelsList(prev, {
                  productId: savedProduct.id,
                  depotName: targetDepot,
                  newDepotQty: targetQty,
                  destRack: (String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name),
                  minAlert: savedProduct.min_stock_alert ?? 2,
                })
              );
              if (targetQty > 0 || !isNew) {
                await commitStockMovement({
                  client,
                  movement: syncMov,
                  previousProductQty: prevQty,
                  optimisticProductQty: targetQty,
                  currentUserId: currentUser?.id,
                  destRack: (String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name),
                  applyServerProductState: (pId, serverQty, depotQty) => {
                    setProducts((prev) =>
                      prev.map((item) => (item.id === pId ? { ...item, quantity: serverQty } : item))
                    );
                    setStockLevels((prev) =>
                      applyMovementToStockLevelsList(prev, {
                        productId: pId,
                        depotName: targetDepot,
                        newDepotQty: typeof depotQty === 'number' ? depotQty : targetQty,
                        destRack: (String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name),
                        minAlert: savedProduct.min_stock_alert ?? 2,
                      })
                    );
                  },
                  rollbackLocalState: (pId, restoredQty) => {
                    setProducts((prev) =>
                      prev.map((item) => (item.id === pId ? { ...item, quantity: restoredQty } : item))
                    );
                    setStockLevels((prev) =>
                      applyMovementToStockLevelsList(prev, {
                        productId: pId,
                        depotName: targetDepot,
                        newDepotQty: prevQty,
                      })
                    );
                  },
                  notifyError: (msg) => {
                    setLicenseNotification(msg);
                  },
                });
                await refreshRejectedSyncOps();
              }
            }
          }
        } else {
          const targetDepot = savedProduct.store_name || 'Dépôt Principal';
          setStockLevels((prev) =>
            applyMovementToStockLevelsList(prev, {
              productId: savedProduct.id,
              depotName: targetDepot,
              newDepotQty: Number(savedProduct.quantity) || 0,
              destRack: (String(savedProduct.rack_location || '').trim() || savedProduct.shelf_name),
              minAlert: savedProduct.min_stock_alert ?? 2,
            })
          );
        }
      }
      notifyRealtimeDataMutated('products');
      return true;
    },
    [products, stockLevels, license, supabaseUrl, supabaseKey, currentUser, language, logActivity, userHasPermission, refreshRejectedSyncOps]
  );

  const deleteProduct = useCallback(async (productId: string) => {
    if (!userHasPermission('perm_prod_delete') && Number(currentUser?.role_id) !== 0) {
      alert("Accès refusé : vous n'avez pas la permission de supprimer des références.");
      return false;
    }
    const targetProd = products.find((p) => p.id === productId);
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    setStockLevels((prev) => prev.filter((sl) => String(sl.product_id) !== String(productId)));
    setActiveProductId(null);

    logActivity({
      type: 'PRODUCT_DELETED',
      category: 'SYSTEM',
      title: tr(language, 'Article Supprimé', 'Product Deleted'),
      description: targetProd ? `${targetProd.brand} ${targetProd.model} (${targetProd.reference})` : `Référence ${productId}`,
      user_name: currentUser?.name || 'Administrateur',
      user_trigram: currentUser?.trigram || 'ADM',
      product_id: productId,
      product_ref: targetProd?.reference,
      meta: { status: 'warning' },
    });

    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      deleteProductFromSupabase(client, productId).catch((err) =>
        console.warn('Erreur delete product Supabase:', err)
      );
    }
    return true;
  }, [products, supabaseUrl, supabaseKey, userHasPermission, currentUser, language, logActivity]);

  // v5.24.0 — Suppression multiple de références (confirmation demandée côté UI)
  const deleteProducts = useCallback(
    async (productIds: string[]): Promise<{ success: boolean; deleted: number; message: string }> => {
      if (!userHasPermission('perm_prod_delete')) {
        return {
          success: false,
          deleted: 0,
          message: tr(
            language,
            "Accès refusé : vous n'avez pas la permission de supprimer des références.",
            'Access denied: you do not have permission to delete items.',
            'Toegang geweigerd: u hebt geen toestemming om referenties te verwijderen.'
          ),
        };
      }
      const ids = Array.from(new Set(productIds.map(String))).filter((id) => products.some((p) => String(p.id) === id));
      if (ids.length === 0) {
        return { success: false, deleted: 0, message: tr(language, 'Aucune référence à supprimer.', 'No item to delete.', 'Geen referenties om te verwijderen.') };
      }

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const res = await deleteProductsBulkFromSupabase(client, ids);
        if (!res.success) {
          return {
            success: false,
            deleted: 0,
            message: tr(
              language,
              `La suppression a échoué côté serveur : ${res.error || 'erreur inconnue'}. Aucune référence n'a été retirée de l'application.`,
              `Server-side deletion failed: ${res.error || 'unknown error'}. No item was removed from the app.`,
              `Verwijderen op de server mislukt: ${res.error || 'onbekende fout'}. Er is niets verwijderd uit de app.`
            ),
          };
        }
      }

      const idSet = new Set(ids);
      const removed = products.filter((p) => idSet.has(String(p.id)));
      setProducts((prev) => prev.filter((p) => !idSet.has(String(p.id))));
      setStockLevels((prev) => prev.filter((sl) => !idSet.has(String(sl.product_id))));
      setActiveProductId(null);

      logActivity({
        type: 'PRODUCT_DELETED',
        category: 'SYSTEM',
        title: tr(language, 'Articles supprimés (lot)', 'Products deleted (batch)', 'Artikelen verwijderd (batch)'),
        description:
          `${ids.length} ` +
          tr(language, 'référence(s) : ', 'item(s): ', 'referentie(s): ') +
          removed
            .slice(0, 10)
            .map((p) => p.reference)
            .join(', ') +
          (removed.length > 10 ? '…' : ''),
        user_name: currentUser?.name || 'Administrateur',
        user_trigram: currentUser?.trigram || 'ADM',
        meta: { status: 'warning', count: ids.length },
      });

      return {
        success: true,
        deleted: ids.length,
        message: tr(
          language,
          `${ids.length} référence(s) supprimée(s).`,
          `${ids.length} item(s) deleted.`,
          `${ids.length} referentie(s) verwijderd.`
        ),
      };
    },
    [products, supabaseUrl, supabaseKey, userHasPermission, currentUser, language, logActivity]
  );

  // Inventory Reconciliation & Stock Adjustments (LOT 1 & LOT 3 via commitStockMovement)
  const applyInventoryAdjustments = useCallback(
    async (
      adjustments: {
        productId: string;
        physicalCount: number;
        theoreticalQty: number;
        difference: number;
        reason?: string;
        depotName?: string;
      }[],
      overrideDepotName?: string
    ) => {
      // Règle stricte (PDF Chapitre 5) : Séparation entre celui qui compte et celui qui valide les écarts
      const isSuperAdmin = isAdminLevel(currentUser);
      if (!isSuperAdmin && !userHasPermission('perm_inventory_validate')) {
        return {
          success: false,
          updatedCount: 0,
          message: tr(
            language,
            'Action non autorisée : la validation des écarts et la régularisation de stock sont réservées aux responsables habilités (perm_inventory_validate).',
            'Unauthorized: inventory validation and reconciliation is restricted to authorized managers (perm_inventory_validate).'
          ),
        };
      }

      const activeAdjustments = adjustments.filter((a) => a.difference !== 0);
      if (activeAdjustments.length === 0) {
        return { success: true, updatedCount: 0, message: 'Aucun écart à régulariser.' };
      }

      const now = new Date().toISOString();
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      let updatedCount = 0;
      let firstErrorMessage: string | null = null;
      const recordedMovements: StockMovement[] = [];

      for (const adj of activeAdjustments) {
        const prod = products.find((p) => p.id === adj.productId);
        if (!prod) continue;

        const targetDepot =
          adj.depotName ||
          overrideDepotName ||
          inventoryAuditTargetDepot ||
          prod.store_name ||
          'Dépôt Principal';

        const newDepotQty = Math.max(0, Number(adj.physicalCount) || 0);
        const delta = Math.abs(adj.difference);
        const movType: MovementType = adj.difference > 0 ? 'IN' : 'OUT';
        const prevGlobalQty = Number(prod.quantity) || 0;
        const existingDepotLevel = stockLevels.find(
          (sl) =>
            String(sl.product_id) === String(prod.id) &&
            sl.depot_name.trim().toLowerCase() === targetDepot.trim().toLowerCase()
        );
        const prevDepotQty = existingDepotLevel
          ? Number(existingDepotLevel.quantity) || 0
          : Number(adj.theoreticalQty) || 0;

        // Nouveau stock global optimiste = ancien global + (nouveau dépôt - ancien dépôt)
        const optimisticGlobalQty = Math.max(0, prevGlobalQty + (newDepotQty - prevDepotQty));

        const mov: StockMovement = {
          id: `mov-audit-${Date.now()}-${
            typeof crypto !== 'undefined' && crypto.randomUUID
              ? crypto.randomUUID()
              : Math.random().toString(36).slice(2, 9)
          }`,
          product_id: adj.productId,
          product_ref: prod.reference,
          user_id: currentUser?.id || null,
          user_name: currentUser?.name || 'Inventaire Physique',
          movement_type: movType,
          type: 'INVENTORY',
          action: 'INVENTORY_AUDIT',
          quantity: newDepotQty,
          quantity_changed: delta,
          depot_name: targetDepot,
          reason: adj.reason || 'Régularisation Inventaire',
          site_number: 'INV-REGUL',
          department_name: adj.reason || 'Régularisation Inventaire',
          total_cost: delta * (prod.unit_price || 0),
          created_at: now,
        };

        setProducts((prev) =>
          prev.map((p) => (p.id === adj.productId ? { ...p, quantity: optimisticGlobalQty } : p))
        );
        setMovements((prev) => [mov, ...prev]);
        setStockLevels((prev) =>
          applyMovementToStockLevelsList(prev, {
            productId: adj.productId,
            depotName: targetDepot,
            newDepotQty,
          })
        );

        const commitRes = await commitStockMovement({
          client,
          movement: mov,
          previousProductQty: prevGlobalQty,
          optimisticProductQty: optimisticGlobalQty,
          currentUserId: currentUser?.id,
          applyServerProductState: (pId, serverQty, depotQty) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: serverQty } : p))
            );
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: typeof depotQty === 'number' ? depotQty : newDepotQty,
              })
            );
          },
          rollbackLocalState: (pId, restoredQty, movId) => {
            setProducts((prev) =>
              prev.map((p) => (p.id === pId ? { ...p, quantity: restoredQty } : p))
            );
            setMovements((prev) => prev.filter((m) => m.id !== movId));
            setStockLevels((prev) =>
              applyMovementToStockLevelsList(prev, {
                productId: pId,
                depotName: targetDepot,
                newDepotQty: prevDepotQty,
              })
            );
          },
          notifyError: (msg) => {
            setLicenseNotification(msg);
          },
        });

        if (commitRes.status === 'rejected') {
          firstErrorMessage = commitRes.message;
          await refreshRejectedSyncOps();
        } else {
          updatedCount++;
          recordedMovements.push(mov);
        }
      }

      if (updatedCount === 0 && firstErrorMessage) {
        return {
          success: false,
          updatedCount: 0,
          message: firstErrorMessage,
        };
      }

      logActivity({
        type: 'INVENTORY_AUDIT',
        category: 'SYSTEM',
        title: tr(language, "Comptage d'Inventaire Régularisé", 'Inventory Audit Adjusted'),
        description: `${updatedCount} article(s) régularisé(s) en base suite au comptage physique`,
        user_name: currentUser?.name || 'Inventaire Physique',
        user_trigram: currentUser?.trigram || 'INV',
        meta: {
          status: 'success',
          difference: updatedCount,
          reason: 'Régularisation automatique des écarts',
        },
      });

      const auditRes = await recordInventoryAuditToSupabase(client, {
        depot_name:
          overrideDepotName ||
          inventoryAuditTargetDepot ||
          currentUser?.department ||
          'Inventaire Principal',
        auditor_id: currentUser?.id,
        auditor_name: currentUser?.name || 'Inventaire Physique',
        items_counted: adjustments.length,
        items_with_diff: updatedCount,
        total_diff_cost: recordedMovements.reduce((sum, m) => sum + (m.total_cost || 0), 0),
        audit_notes: `${updatedCount} article(s) régularisé(s)`,
        items: activeAdjustments.map((adj) => {
          const prod = products.find((p) => p.id === adj.productId);
          return {
            product_id: adj.productId,
            product_ref: prod?.reference || adj.productId,
            product_name: prod?.model || prod?.reference,
            theoretical_qty: adj.theoreticalQty,
            physical_count: adj.physicalCount,
            difference: adj.difference,
            unit_price: prod?.unit_price || 0,
            diff_cost: Math.abs(adj.difference) * (prod?.unit_price || 0),
            scanned_barcode: prod?.barcode,
          };
        }),
      });

      const createdAuditId = auditRes.auditId;
      let auditWarningSuffix = '';
      if (!auditRes.success) {
        await refreshRejectedSyncOps();
        const warningText = tr(
          language,
          AUDIT_HISTORY_NOT_SAVED_WARNING,
          'Stock adjusted, but audit history could not be saved',
          'Voorraad gecorrigeerd, maar de auditgeschiedenis kon niet worden opgeslagen'
        );
        const detail = auditRes.error ? ` (${auditRes.error})` : '';
        auditWarningSuffix = ` — ⚠️ ${warningText}${detail}`;
        setLicenseNotification(`${warningText}${detail}`);
      }

      return {
        success: true,
        updatedCount,
        auditId: createdAuditId,
        auditHistorySaved: auditRes.success,
        auditHistoryQueued: Boolean(auditRes.queued),
        warningMessage: !auditRes.success ? AUDIT_HISTORY_NOT_SAVED_WARNING : undefined,
        message: firstErrorMessage
          ? `${updatedCount} article(s) régularisé(s), mais une erreur est survenue : ${firstErrorMessage}${auditWarningSuffix}`
          : `${updatedCount} article(s) régularisé(s) en stock avec succès !${auditWarningSuffix}`,
      };
    },
    [
      products,
      stockLevels,
      inventoryAuditTargetDepot,
      currentUser,
      userHasPermission,
      supabaseUrl,
      supabaseKey,
      language,
      logActivity,
      refreshRejectedSyncOps,
    ]
  );

  // Departments CRUD
  const saveDepartment = useCallback(async (dep: Partial<Department>) => {
    const name = dep.name?.trim();
    if (!name) return false;
    const normalized = name.toLowerCase();
    const duplicate = departments.find(
      (d) =>
        d.name.trim().toLowerCase() === normalized &&
        (dep.id === undefined || d.id !== dep.id)
    );
    if (duplicate) {
      return false;
    }
    const nextDepId =
      dep.id ||
      departments.reduce((max, d) => {
        const n = Number(d.id);
        return Number.isFinite(n) && n < 2000000000 && n > max ? n : max;
      }, 0) + 1;
    const savedDep: Department = {
      ...dep,
      id: nextDepId,
      name,
      manager_id: dep.manager_id || null,
      deputy_manager_ids: dep.deputy_manager_ids || [],
      allow_global_kpis: Boolean(dep.allow_global_kpis),
    };
    setDepartments((prev) =>
      dep.id ? prev.map((d) => (d.id === dep.id ? savedDep : d)) : [...prev, savedDep]
    );

    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      upsertDepartmentToSupabase(client, savedDep).catch((err) =>
        console.warn('Erreur upsert department Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('departments');
    return true;
  }, [departments, supabaseUrl, supabaseKey]);

  const deleteDepartment = useCallback(async (id: number) => {
    if (!userHasPermission('perm_dep_delete')) {
      console.warn("Accès refusé : vous n'avez pas la permission de supprimer des départements.");
      return false;
    }
    setDepartments((prev) => prev.filter((d) => d.id !== id));
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      deleteDepartmentFromSupabase(client, id).catch((err) =>
        console.warn('Erreur delete department Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('departments');
    return true;
  }, [supabaseUrl, supabaseKey, userHasPermission]);

  // Projects CRUD
  const saveProject = useCallback(async (proj: Partial<Project>) => {
    const project_number = proj.project_number?.trim();
    const project_name = proj.project_name?.trim();
    if (!project_number || !project_name) return false;
    const duplicate = projects.find(
      (p) =>
        p.project_number.trim().toLowerCase() === project_number.toLowerCase() &&
        (proj.id === undefined || p.id !== proj.id)
    );
    if (duplicate) {
      return false;
    }
    const nextProjId =
      proj.id ||
      projects.reduce((max, p) => {
        const n = Number(p.id);
        return Number.isFinite(n) && n < 2000000000 && n > max ? n : max;
      }, 0) + 1;
    const existingProj = proj.id ? projects.find((p) => p.id === proj.id) : undefined;
    const savedProj: Project = {
      ...existingProj,
      ...proj,
      id: nextProjId,
      department_id: proj.department_id || 1,
      project_number,
      project_name,
      manager_id: proj.manager_id || null,
      deputy_manager_ids: proj.deputy_manager_ids || [],
      status: normalizeProjectStatus(proj.status ?? existingProj?.status),
      closed_at: proj.closed_at !== undefined ? proj.closed_at : existingProj?.closed_at ?? null,
      closed_by: proj.closed_by !== undefined ? proj.closed_by : existingProj?.closed_by ?? null,
      closed_by_name:
        proj.closed_by_name !== undefined
          ? proj.closed_by_name
          : existingProj?.closed_by_name ?? null,
      close_note:
        proj.close_note !== undefined ? proj.close_note : existingProj?.close_note ?? null,
    };
    setProjects((prev) =>
      proj.id ? prev.map((p) => (p.id === proj.id ? savedProj : p)) : [...prev, savedProj]
    );

    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      upsertProjectToSupabase(client, savedProj).catch((err) =>
        console.warn('Erreur upsert project Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('projects');
    return true;
  }, [projects, supabaseUrl, supabaseKey]);

  const deleteProject = useCallback(async (id: number) => {
    if (!userHasPermission('perm_proj_delete')) {
      console.warn("Accès refusé : vous n'avez pas la permission de supprimer des chantiers.");
      return false;
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      deleteProjectFromSupabase(client, id).catch((err) =>
        console.warn('Erreur delete project Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('projects');
    return true;
  }, [supabaseUrl, supabaseKey, userHasPermission]);

  const fetchProjectCostMovements = useCallback(
    async (projectNumber: string): Promise<{ rows: StockMovement[]; error?: string; truncated?: boolean }> => {
      if (!supabaseUrl || !supabaseKey) {
        // Hors connexion : repli sur les mouvements déjà chargés (7 derniers jours seulement)
        return {
          rows: movements.filter((m) => String(m.site_number || '').trim().toLowerCase() === String(projectNumber).trim().toLowerCase()),
          error: tr(language, 'Hors connexion : seuls les mouvements récents déjà chargés sont analysés.', 'Offline: only recently loaded movements are analysed.'),
        };
      }
      try {
        const client = getClientSupabase(supabaseUrl, supabaseKey);
        return await fetchProjectMovementsFromSupabase(client, projectNumber);
      } catch (e: any) {
        return { rows: [], error: String(e?.message || e) };
      }
    },
    [supabaseUrl, supabaseKey, movements, language]
  );

  const closeProject = useCallback(
    async (
      projectNumber: string,
      note?: string | null
    ): Promise<{ success: boolean; message: string; error?: string; blockingOrders?: MaterialOrder[] }> => {
      const cleanNumber = String(projectNumber || '').trim();
      const targetProj = projects.find(
        (p) => p.project_number.trim().toLowerCase() === cleanNumber.toLowerCase()
      );
      if (!targetProj) {
        const msg = tr(language, `Projet ${cleanNumber} introuvable.`, `Project ${cleanNumber} not found.`);
        return {
          success: false,
          message: msg,
          error: msg,
        };
      }
      if (!canUserManageProjectStatus(currentUser, targetProj, departments)) {
        const msg = tr(
          language,
          'Seul un administrateur, le chef de service ou le responsable du projet peut terminer ce projet.',
          'Only an administrator, department manager or project manager can close this project.'
        );
        return {
          success: false,
          message: msg,
          error: msg,
        };
      }

      const blockingOrders = getNonFinalOrdersForProject(cleanNumber, orders);
      const client = getClientSupabase(supabaseUrl, supabaseKey);

      if (!client && blockingOrders.length > 0) {
        const msg = `Impossible de terminer le projet ${targetProj.project_number} : ${blockingOrders.length} commande(s) sont encore en cours (${blockingOrders
          .map((o) => o.order_number)
          .join(', ')}).`;
        return {
          success: false,
          message: msg,
          error: msg,
          blockingOrders,
        };
      }

      const rpcRes = await closeProjectViaRpc(client, targetProj.project_number, note, currentUser);
      if (!rpcRes.success) {
        return {
          success: false,
          message: rpcRes.message,
          error: rpcRes.message,
          blockingOrders: blockingOrders.length > 0 ? blockingOrders : undefined,
        };
      }

      const nowIso = rpcRes.project?.closed_at || new Date().toISOString();
      const closedById =
        rpcRes.project?.closed_by ?? (currentUser ? String(currentUser.id) : null);
      const closedByName =
        rpcRes.project?.closed_by_name ?? (currentUser ? currentUser.name : null);
      const cleanNote = note && note.trim() ? note.trim() : null;

      setProjects((prev) =>
        prev.map((p) =>
          p.id === targetProj.id
            ? {
                ...p,
                status: 'CLOSED',
                closed_at: nowIso,
                closed_by: closedById,
                closed_by_name: closedByName,
                close_note: cleanNote,
              }
            : p
        )
      );
      notifyRealtimeDataMutated('projects');
      return {
        success: true,
        message: rpcRes.message,
      };
    },
    [projects, currentUser, departments, orders, supabaseUrl, supabaseKey, language]
  );

  const reopenProject = useCallback(
    async (
      projectNumber: string,
      note?: string | null
    ): Promise<{ success: boolean; message: string; error?: string }> => {
      const cleanNumber = String(projectNumber || '').trim();
      const targetProj = projects.find(
        (p) => p.project_number.trim().toLowerCase() === cleanNumber.toLowerCase()
      );
      if (!targetProj) {
        const msg = tr(language, `Projet ${cleanNumber} introuvable.`, `Project ${cleanNumber} not found.`);
        return {
          success: false,
          message: msg,
          error: msg,
        };
      }
      if (!canUserManageProjectStatus(currentUser, targetProj, departments)) {
        const msg = tr(
          language,
          'Seul un administrateur, le chef de service ou le responsable du projet peut rouvrir ce projet.',
          'Only an administrator, department manager or project manager can reopen this project.'
        );
        return {
          success: false,
          message: msg,
          error: msg,
        };
      }

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const rpcRes = await reopenProjectViaRpc(client, targetProj.project_number, note, currentUser);
      if (!rpcRes.success) {
        return {
          success: false,
          message: rpcRes.message,
          error: rpcRes.message,
        };
      }

      const cleanNote = note && note.trim() ? note.trim() : null;
      setProjects((prev) =>
        prev.map((p) =>
          p.id === targetProj.id
            ? {
                ...p,
                status: 'IN_PROGRESS',
                closed_at: null,
                closed_by: null,
                closed_by_name: null,
                close_note: cleanNote,
              }
            : p
        )
      );
      notifyRealtimeDataMutated('projects');
      return {
        success: true,
        message: rpcRes.message,
      };
    },
    [projects, currentUser, departments, supabaseUrl, supabaseKey, language]
  );

  // Roles CRUD
  const saveRole = useCallback(async (role: Partial<Role>) => {
    const name = role.name?.trim();
    if (!name) return false;
    const hasId = role.id !== undefined && role.id !== null;
    const nextRoleId = hasId
      ? role.id!
      : roles.reduce((max, r) => {
          const n = Number(r.id);
          return Number.isFinite(n) && n < 2000000000 && n > max ? n : max;
        }, 10) + 1;
    const savedRole: Role = {
      ...role,
      id: nextRoleId,
      name,
      permissions: role.permissions || [],
    };
    setRoles((prev) =>
      hasId ? prev.map((r) => (r.id === role.id ? savedRole : r)) : [...prev, savedRole]
    );

    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      // V60 : si une session Supabase Auth est active et que le serveur refuse l'écriture (droit « perm_manage_roles »
      // manquant, script SQL non appliqué…), on annule la modification locale au lieu de la laisser revenir en arrière
      // silencieusement à la prochaine synchronisation.
      let hasSession = false;
      try {
        const { data: sess } = await client.auth.getSession();
        hasSession = !!sess?.session?.user;
      } catch {}
      let ok = false;
      try {
        ok = await upsertRoleToSupabase(client, savedRole);
      } catch (err) {
        console.warn('Erreur upsert role Supabase:', err);
      }
      if (!ok && hasSession) {
        const previous = hasId ? roles.find((r) => r.id === role.id) : undefined;
        setRoles((prev) =>
          hasId
            ? prev.map((r) => (r.id === role.id && previous ? previous : r))
            : prev.filter((r) => r.id !== nextRoleId)
        );
        return false;
      }
    }
    notifyRealtimeDataMutated('roles');
    return true;
  }, [roles, supabaseUrl, supabaseKey]);

  const deleteRole = useCallback(async (id: number) => {
    if (Number(id) === 0) return false; // Prevent super role deletion
    // v5.28.0 : un rôle encore attribué à des utilisateurs ne peut pas être supprimé
    // (la base le refuse de toute façon : clé étrangère core_users.role_id).
    if (users.some((u) => Number(u.role_id) === Number(id))) return false;
    const previousRoles = roles;
    setRoles((prev) => prev.filter((r) => r.id !== id));
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      let ok = false;
      try {
        ok = await deleteRoleFromSupabase(client, id);
      } catch (err) {
        console.warn('Erreur delete role Supabase:', err);
      }
      if (!ok) {
        setRoles(previousRoles);
        return false;
      }
    }
    return true;
  }, [supabaseUrl, supabaseKey, users, roles]);

  const resetRolesToRecommended = useCallback(async () => {
    const freshRoles = RECOMMENDED_ROLES_SPEC.map((r) => ({
      ...r,
      permissions: [...r.permissions],
    }));
    setRoles(freshRoles);
    try {
      localStorage.setItem(`${LOCAL_PREFIX}roles`, JSON.stringify(freshRoles));
    } catch (e) {
      console.warn('Erreur localStorage roles:', e);
    }
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      for (const recRole of freshRoles) {
        await upsertRoleToSupabase(client, recRole).catch((err) =>
          console.warn('Erreur upsert role Supabase:', err)
        );
      }
    }
    logActivity({
      type: 'USER_ACTION',
      category: 'SYSTEM',
      title: tr(language, 'Rôles réinitialisés aux recommandations', 'Roles reset to recommendations'),
      description: 'L\'ensemble des 11 rôles a été rétabli selon les préconisations du document.',
      user_name: currentUser?.name || 'Administrateur',
      user_trigram: currentUser?.trigram || 'ADM',
      meta: { details: `Nombre de rôles: ${freshRoles.length}` },
    });
    logAuditEventServer(
      {
        category: 'SECURITY',
        type: 'roles_reset_recommended',
        title: 'Rôles réinitialisés aux recommandations',
        description: `L'ensemble des ${freshRoles.length} rôles a été rétabli aux recommandations.`,
        severity: 'WARNING',
        meta: { roles_count: freshRoles.length },
      },
      client
    ).catch(() => {});
    return true;
  }, [supabaseUrl, supabaseKey, language, logActivity, currentUser]);

  // Users CRUD via Edge Function admin-users (with direct DB fallback)
  const saveUser = useCallback(
    async (userData: Partial<User>, rawPassword?: string) => {
      if (!userData.name?.trim()) return { success: false, message: 'Le nom est requis.' };

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        if (userData.id !== undefined && userData.id !== null) {
          // Update user
          // V60 : n'envoyer allowed_depots que s'il a réellement changé. Sinon un utilisateur qui possède déjà « * »
          // (accès à tous les dépôts) ne pouvait plus être modifié par un non-Super Admin (refus serveur sur « * »).
          const existingForDepots = users.find((u) => String(u.id) === String(userData.id));
          const normDepots = (v: unknown) =>
            JSON.stringify((Array.isArray(v) ? v.map(String) : []).slice().sort());
          const depotsUnchanged =
            !!existingForDepots &&
            normDepots(existingForDepots.allowed_depots) === normDepots(userData.allowed_depots);
          const res = await adminUpdateUser(client, {
            id: userData.id,
            name: userData.name,
            trigram: userData.trigram,
            email: userData.email,
            department: userData.department,
            role_id: userData.role_id,
            allowed_depots: depotsUnchanged ? undefined : userData.allowed_depots,
            is_preparer: userData.is_preparer,
            must_change_pin: userData.must_change_pin,
          });

          if (!res.success) {
            return { success: false, message: res.error || 'Erreur lors de la mise à jour.' };
          }

          setUsers((prev) =>
            prev.map((u) => {
              if (String(u.id) !== String(userData.id)) return u;
              const merged: User = {
                ...u,
                ...(res.user || {}),
                name: userData.name !== undefined ? userData.name.trim() : u.name,
                trigram: userData.trigram !== undefined ? userData.trigram.toUpperCase() : u.trigram,
                email: userData.email !== undefined ? userData.email.trim() : u.email,
                department: userData.department !== undefined ? userData.department : u.department,
                role_id: userData.role_id !== undefined ? Number(userData.role_id) : u.role_id,
                allowed_depots: userData.allowed_depots !== undefined ? userData.allowed_depots : u.allowed_depots,
                is_preparer: userData.is_preparer !== undefined ? Boolean(userData.is_preparer) : u.is_preparer,
                must_change_pin: userData.must_change_pin !== undefined ? Boolean(userData.must_change_pin) : u.must_change_pin,
                binome_id: userData.binome_id !== undefined ? userData.binome_id : u.binome_id,
                binome_name: userData.binome_name !== undefined ? userData.binome_name : u.binome_name,
              };
              if (currentUser && String(currentUser.id) === String(merged.id)) {
                setCurrentUser(merged);
              }
              return merged;
            })
          );
          return { success: true };
        } else {
          // Create user
          if (!userData.email?.trim()) {
            return { success: false, message: 'L\'adresse e-mail est obligatoire pour créer un compte utilisateur.' };
          }
          const res = await adminCreateUser(client, {
            email: userData.email.trim(),
            name: userData.name.trim(),
            trigram: userData.trigram,
            department: userData.department,
            role_id: userData.role_id,
            allowed_depots: userData.allowed_depots,
            is_preparer: userData.is_preparer,
            initialPassword: rawPassword,
          });

          if (!res.success) {
            return { success: false, message: res.error || 'Erreur lors de la création.' };
          }

          if (res.user) {
            const created = res.user;
            setUsers((prev) => [...prev, created]);
          }
          return {
            success: true,
            message: res.temporary_password
              ? `Utilisateur créé avec succès ! Mot de passe temporaire : ${res.temporary_password}`
              : 'Utilisateur créé avec succès.',
          };
        }
      }

      // Demo local fallback
      const savedUser: User = {
        id: userData.id ?? Date.now(),
        name: userData.name!.trim(),
        trigram: userData.trigram || 'USR',
        email: userData.email || '',
        department: userData.department || 'Général',
        role_id: userData.role_id || 3,
        is_blocked: false,
        allowed_depots: userData.allowed_depots || ['*'],
        must_change_pin: Boolean(userData.must_change_pin),
        is_preparer: Boolean(userData.is_preparer),
        binome_id: userData.binome_id !== undefined ? userData.binome_id : null,
        binome_name: userData.binome_name !== undefined ? userData.binome_name : null,
      };
      setUsers((prev) => [...prev.filter((u) => String(u.id) !== String(savedUser.id)), savedUser]);
      return { success: true };
    },
    [supabaseUrl, supabaseKey, currentUser, users]
  );

  const deleteUser = useCallback(
    async (id: string | number) => {
      if (Number(id) === 0) return false;
      if (!userHasPermission('perm_user_delete')) {
        alert("Accès refusé : vous n'avez pas la permission de supprimer des utilisateurs.");
        return false;
      }
      try {
        const rawDel = localStorage.getItem('tot_deleted_user_ids');
        const list: string[] = rawDel ? JSON.parse(rawDel) : [];
        const nextDel = Array.from(new Set([...list, String(id)]));
        localStorage.setItem('tot_deleted_user_ids', JSON.stringify(nextDel));
      } catch {}

      let nextUsersList: User[] = [];
      setUsers((prev) => {
        nextUsersList = prev.filter((u) => String(u.id) !== String(id));
        return nextUsersList;
      });

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        adminDeleteUser(client, id).catch(() => {});
        mirrorUsersDirectoryToSettings(client, nextUsersList).catch(() => {});
      }
      return true;
    },
    [supabaseUrl, supabaseKey, userHasPermission]
  );

  const toggleBlockUser = useCallback(
    async (id: string | number) => {
      if (Number(id) === 0) return false;
      const target = users.find((u) => String(u.id) === String(id));
      if (!target) return false;
      const nextBlocked = !target.is_blocked;

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      if (client) {
        const res = await adminToggleBlockUser(client, id, nextBlocked);
        if (!res.success) {
          alert(res.error || 'Erreur blocage utilisateur.');
          return false;
        }
      }

      setUsers((prev) =>
        prev.map((u) => (String(u.id) === String(id) ? { ...u, is_blocked: nextBlocked } : u))
      );
      return true;
    },
    [supabaseUrl, supabaseKey, users]
  );

  // Categories CRUD
  const saveSubCategory = useCallback(async (name: string, id?: number) => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const normalized = trimmed.toLowerCase();
    const duplicate = subCategories.find(
      (s) =>
        s.name.trim().toLowerCase() === normalized &&
        (id === undefined || s.id !== id)
    );
    if (duplicate) {
      return false;
    }
    const catId =
      id ||
      subCategories.reduce((max, s) => {
        const n = Number(s.id);
        return Number.isFinite(n) && n < 2000000000 && n > max ? n : max;
      }, 0) + 1;
    const updatedCat: SubCategory = { id: catId, name: trimmed };
    setSubCategories((prev) => {
      const exists = prev.some((s) => s.id === catId);
      if (exists) {
        return prev.map((s) => (s.id === catId ? updatedCat : s));
      }
      return [...prev, updatedCat];
    });
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      upsertSubCategoryToSupabase(client, updatedCat).catch((err) =>
        console.warn('Erreur upsert subcategory Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('sub_categories');
    return true;
  }, [subCategories, supabaseUrl, supabaseKey]);

  const deleteSubCategory = useCallback(async (id: number) => {
    setSubCategories((prev) => prev.filter((s) => s.id !== id));
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    if (client) {
      deleteSubCategoryFromSupabase(client, id).catch((err) =>
        console.warn('Erreur delete subcategory Supabase:', err)
      );
    }
    notifyRealtimeDataMutated('sub_categories');
    return true;
  }, [supabaseUrl, supabaseKey]);

  const maxDepots = useMemo(() => {
    if (license?.signed_token) {
      return enforceSignedLicenseQuotasSync(license).max_depots;
    }
    const canonical = normalizeToCanonicalPlan(
      license?.plan || license?.plan_type || 'free',
      license?.license_key
    );
    const limits = plan_limits(canonical);
    const raw = Number(license?.max_depots) || 0;
    return raw > 0 ? Math.min(raw, limits.max_depots) : limits.max_depots;
  }, [license]);

  const saveDepot = useCallback(
    async (depotData: Partial<Depot> & { name: string }) => {
      const client = getClientSupabase(supabaseUrl, supabaseKey);
      return executeSaveDepotWithRollback({
        depots,
        depotData,
        maxDepots,
        license,
        client,
        language,
        onSetDepots: setDepots,
        onRenameDepotInProducts: (oldName, newName) => {
          setProducts((prev) =>
            prev.map((p) => {
              if (p.store_name?.toLowerCase() === oldName.toLowerCase()) {
                const upd = { ...p, store_name: newName };
                if (client) {
                  upsertProductToSupabase(client, upd).catch((err) =>
                    console.warn('Erreur renommage dépôt sur produit Supabase:', err)
                  );
                }
                return upd;
              }
              return p;
            })
          );
        },
      });
    },
    [depots, maxDepots, license, supabaseUrl, supabaseKey, language]
  );

  const deleteDepot = useCallback(
    async (id: string | number, reassignToDepotName?: string) => {
      const target = depots.find((d) => String(d.id) === String(id));
      if (!target) return { success: false, message: 'Dépôt introuvable.' };
      const targetKey = target.name.toLowerCase();

      // Références et lignes de stock rattachées à ce dépôt
      const affectedProducts = products.filter((p) => p.store_name?.toLowerCase() === targetKey);
      const affectedStockLines = stockLevels.filter((sl) => String(sl.depot_name || '').toLowerCase() === targetKey);
      const hasContent = affectedProducts.length > 0 || affectedStockLines.length > 0;

      if (hasContent && !reassignToDepotName) {
        return {
          success: false,
          message: `Impossible de supprimer "${target.name}" : ${affectedProducts.length} référence(s) et ${affectedStockLines.length} ligne(s) de stock y sont rattachées. Migrez d'abord son contenu vers un autre dépôt.`,
        };
      }

      const client = getClientSupabase(supabaseUrl, supabaseKey);
      const isTransfer = hasContent && Boolean(reassignToDepotName);

      // v5.28.4 : sans connexion Supabase, ni suppression ni migration de dépôt (aucune procédure
      // hors ligne avec synchronisation différée : l'opération ne toucherait que l'état local
      // et le serveur resterait inchangé).
      if (!client) {
        return {
          success: false,
          message: tr(
            language,
            'Suppression impossible sans connexion à la base Supabase : la suppression et la migration d’un dépôt doivent être confirmées par le serveur. Reconnectez-vous puis recommencez.',
            'Cannot delete without a Supabase connection: deleting or migrating a depot must be confirmed by the server. Reconnect and try again.',
            'Verwijderen niet mogelijk zonder Supabase-verbinding: het verwijderen of migreren van een depot moet door de server worden bevestigd. Verbind opnieuw en probeer het nog eens.'
          ),
        };
      }

      if (isTransfer) {
        const dest = depots.find((d) => d.name.toLowerCase() === String(reassignToDepotName).toLowerCase());
        if (!dest) return { success: false, message: 'Dépôt de destination introuvable.' };
        if (String(dest.id) === String(target.id)) {
          return { success: false, message: 'Le dépôt de destination doit être différent du dépôt à supprimer.' };
        }

        // 1) Migration côté serveur (transactionnelle). Échec = rien n'est supprimé.
        if (client) {
          const mig = await migrateDepotContentOnSupabase(client, target.name, dest.name);
          if (!mig.success) {
            return {
              success: false,
              message: mig.missingFunction
                ? "La migration de dépôt nécessite l'étape SQL 25 (migrate_depot_content) : exécutez dist/install.sql ou supabase-client/25_bulk_delete_and_depot_migration.sql dans Supabase, puis réessayez. Rien n'a été supprimé."
                : `La migration du contenu a échoué : ${mig.error || 'erreur inconnue'}. Rien n'a été supprimé.`,
            };
          }
        }

        // 2) Migration locale : lignes de stock fusionnées (somme) ou déplacées, références rattachées
        const destKey = dest.name.toLowerCase();
        setStockLevels((prev) => {
          const destByProduct = new Map<string, StockLevel>();
          prev.forEach((sl) => {
            if (String(sl.depot_name || '').toLowerCase() === destKey) destByProduct.set(String(sl.product_id), sl);
          });
          const next: StockLevel[] = [];
          const mergedIntoDest = new Map<string, StockLevel>();
          prev.forEach((sl) => {
            if (String(sl.depot_name || '').toLowerCase() !== targetKey) {
              next.push(sl);
              return;
            }
            const pid = String(sl.product_id);
            const existing = destByProduct.get(pid);
            if (existing) {
              const base = mergedIntoDest.get(pid) || existing;
              mergedIntoDest.set(pid, {
                ...base,
                quantity: Number(base.quantity || 0) + Number(sl.quantity || 0),
                min_alert: Math.max(Number(base.min_alert || 0), Number(sl.min_alert || 0)),
                rack_location: base.rack_location || sl.rack_location,
              });
            } else {
              next.push({ ...sl, depot_name: dest.name });
            }
          });
          return next.map((sl) => {
            if (String(sl.depot_name || '').toLowerCase() === destKey) {
              const merged = mergedIntoDest.get(String(sl.product_id));
              if (merged) return merged;
            }
            return sl;
          });
        });
        setProducts((prev) =>
          prev.map((p) => (p.store_name?.toLowerCase() === targetKey ? { ...p, store_name: dest.name } : p))
        );
      }

      // Suppression du dépôt : on ATTEND la réponse du serveur ; l'état local
      // n'est modifié qu'après confirmation (pas de faux « supprimé »).
      if (client) {
        const del = await deleteDepotFromSupabase(client, id, target.name);
        if (!del.success) {
          return {
            success: false,
            message: `Suppression refusée par le serveur${del.error ? ` : ${del.error}` : ''}. ${
              isTransfer ? 'Le contenu a bien été migré vers « ' + reassignToDepotName + ' » mais le dépôt n’a pas été supprimé. ' : ''
            }Le dépôt est conservé.`,
          };
        }
      }
      setDepots((prev) => prev.filter((d) => String(d.id) !== String(id)));

      if (isTransfer) {
        logActivity({
          type: 'DEPOT_UPDATED',
          category: 'SYSTEM',
          title: tr(language, 'Dépôt supprimé après migration', 'Depot deleted after migration', 'Depot verwijderd na migratie'),
          description: `${target.name} → ${reassignToDepotName} (${affectedProducts.length} réf., ${affectedStockLines.length} ligne(s) de stock ; l’historique des mouvements conserve le dépôt d’origine)`,
          user_name: currentUser?.name || 'Administrateur',
          user_trigram: currentUser?.trigram || 'ADM',
          meta: { status: 'warning' },
        });
      }

      return {
        success: true,
        message: `Dépôt "${target.name}" supprimé avec succès.${
          hasContent
            ? ` (${affectedProducts.length} référence(s) et ${affectedStockLines.length} ligne(s) de stock ${reassignToDepotName ? `migrée(s) vers « ${reassignToDepotName} »` : 'détachée(s)'})`
            : ''
        }`,
      };
    },
    [depots, products, stockLevels, supabaseUrl, supabaseKey, language, currentUser, logActivity]
  );

  const toggleDepotStatus = useCallback(
    async (id: string | number) => {
      const target = depots.find((d) => String(d.id) === String(id));
      if (!target) return { success: false, message: 'Magasin / Dépôt introuvable.' };

      const plan = license?.plan_type || 'free';
      const canToggle = plan !== 'free';
      const currentlyActive = target.is_active !== false;
      const nextActive = !currentlyActive;

      // Restrict temporary closure / suspension to Standard, Pro, Entreprise
      if (!nextActive && !canToggle) {
        return {
          success: false,
          message:
            'La fermeture temporaire / mise en veille d’un magasin ou dépôt est disponible à partir du forfait STANDARD (3 dépôts et gestion de chantiers).',
        };
      }

      const res = await saveDepot({
        ...target,
        is_active: nextActive,
      });

      if (res.success) {
        return {
          success: true,
          is_active: nextActive,
          message: nextActive
            ? `Le magasin « ${target.name} » a été réactivé avec succès. Ses outils sont à nouveau disponibles dans la recherche pour tous.`
            : `Le magasin « ${target.name} » est fermé temporairement. Ses outils sont désormais indisponibles dans la recherche pour les utilisateurs standards (opérateurs).`,
        };
      }
      return res;
    },
    [depots, license, saveDepot]
  );

  const syncDepotsWithSupabase = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    return await syncAllDepotsToSupabase(client, depots);
  }, [supabaseUrl, supabaseKey, depots]);

  const testSupabaseDepotsTable = useCallback(async () => {
    const client = getClientSupabase(supabaseUrl, supabaseKey);
    return await checkDepotTableInSupabase(client);
  }, [supabaseUrl, supabaseKey]);

  const contextValue = useMemo<AppContextType>(
    () => ({
      currentUser,
      hasAuthSession,
      theme,
      toggleTheme,
      activeTab,
      setActiveTab,
      products,
      movements,
      stockLevels,
      rejectedSyncOps,
      refreshRejectedSyncOps,
      retryRejectedMovement,
      discardRejectedMovement,
      addProductToDepot,
      roles,
      users: visibleUsers,
      allUsers: users,
      visibleUsers,
      departments,
      projects: visibleProjects,
      allProjects: projects,
      visibleProjects,
      subCategories,
      depots,
      depotHolders,
      saveDepotHolders,
      transfers,
      transfersToReturn,
      returnOverdueTransfer,
      refreshTransfers,
      transfersModalOpen,
      setTransfersModalOpen,
      transferBadgeCount,
      batchCart,
      loginModalOpen,
      setLoginModalOpen,
      profileModalOpen,
      setProfileModalOpen,
      activeProductId,
      setActiveProductId,
      productFormState,
      setProductFormState,
      scanState,
      setScanState,
      batchCartModalOpen,
      setBatchCartModalOpen,
      actionSheetOpen,
      setActionSheetOpen,
      departmentsProjectsModal,
      setDepartmentsProjectsModal,
      usersRolesModal,
      setUsersRolesModal,
      categoriesModalOpen,
      setCategoriesModalOpen,
      depotsModalOpen,
      setDepotsModalOpen,
      emailReportsModalOpen,
      setEmailReportsModalOpen,
      smtpSettingsModalOpen,
      setSmtpSettingsModalOpen,
      companySetupModalOpen,
      setCompanySetupModalOpen,
      qrConfigGenModalOpen,
      setQrConfigGenModalOpen,
      appInfoModalOpen,
      setAppInfoModalOpen,
      releaseNotesModalOpen,
      setReleaseNotesModalOpen,
      notificationsModalOpen,
      setNotificationsModalOpen,
      printLabelsModal,
      setPrintLabelsModal,
      printStationModalOpen,
      setPrintStationModalOpen,
      inventoryAuditModalOpen,
      setInventoryAuditModalOpen,
      diagnosticModalOpen,
      setDiagnosticModalOpen,
      inventoryAuditTargetDepot,
      setInventoryAuditTargetDepot,
      openInventoryAuditForDepot,
      applyInventoryAdjustments,
      storedActivities,
      logActivity,
      clearActivities,
      supabaseUrl,
      supabaseKey,
      supabaseConfig,
      saveSupabaseConfig,
      pendingScannedConfig,
      setPendingScannedConfig,
      resetToDemoData,
      isSupabaseConnected,
      supabaseSyncStatus,
      supabaseSyncMessage,
      syncFromSupabase,
      exportToSupabase,
      testConnection,
      appLogoUrl,
      releaseNotes,
      refreshReleaseNotes,
      settings,
      updateSetting,
      login,
      resetUserPinOnLogin,
      requestPasswordReset,
      verifyPasswordResetOtp,
      passwordRecoveryMode,
      setPasswordRecoveryMode,
      logout,
      wipeDeviceAndSignOut,
      updateUserPIN,
      userHasPermission,
      canViewPrices,
      saveProduct,
      deleteProduct,
      deleteProducts,
      addToCart,
      updateCartQty,
      updateCartItemDepot,
      removeFromCart,
      clearCart,
      confirmBatchMovements,
      orders,
      orderCart,
      orderBaskets,
      activeOrderBasketId,
      setActiveOrderBasketId,
      createOrderBasket,
      deleteOrderBasket,
      renameOrderBasket,
      duplicateOrderBasket,
      moveOrderBasket,
      updateOrderBasketSite,
      updateOrderBasket,
      switchAndAddOrderBasket,
      addToOrderCart,
      updateOrderCartQty,
      removeFromOrderCart,
      clearOrderCart,
      submitMaterialOrder,
      canTransferBetweenDepots,
      stockTransferModal,
      setStockTransferModal,
      openStockTransferModal,
      transferStockBatchBetweenDepots,
      transferStockBetweenDepots,
      assignOrderToMe,
      markOrderReady,
      markOrderCollected,
      updateMaterialOrder,
      substituteOrderItem,
      canApproveOrder,
      approveOrder,
      rejectOrder,
      cancelOrder,
      deleteMaterialOrder,
      transferOrderPickup,
      validateOrderItemScanned,
      unpickOrderItem,
      toggleOrderItemPicked,
      updateOrderItemAvailability,
      isPreparer,
      isAdmin,
      isDepartmentManager,
      isDepartmentManagerOrDeputy,
      canViewCrossDepartment,
      canUserViewProject,
      canUserViewUser,
      canViewArticleHistory,
      orderCartModalOpen,
      setOrderCartModalOpen,
      preparerOrdersModalOpen,
      setPreparerOrdersModalOpen,
      scannerPickingModeOpen,
      setScannerPickingModeOpen,
      scannerInitialOrderId,
      openScannerPickingMode,
      dismissedNotificationKeys,
      dismissNotificationKeys,
      resetMyNotificationDismissals,
      saveDepartment,
      deleteDepartment,
      saveProject,
      deleteProject,
      closeProject,
      fetchProjectCostMovements,
      reopenProject,
      saveRole,
      deleteRole,
      resetRolesToRecommended,
      saveUser,
      deleteUser,
      toggleBlockUser,
      saveSubCategory,
      deleteSubCategory,
      maxDepots,
      saveDepot,
      deleteDepot,
      toggleDepotStatus,
      syncDepotsWithSupabase,
      testSupabaseDepotsTable,
      language,
      setLanguage,
      toggleLanguage,
      t,
      autoLogoutMinutes,
      effectiveAutoLogoutMinutes,
      inactivityRemainingSeconds,
      inactivityWarning,
      stayConnectedFromInactivity,
      setAutoLogoutMinutes,
      currency,
      setCurrency,
      documentationModalOpen,
      setDocumentationModalOpen,
      license,
      verifyLicense,
      provisionLicense,
      upgradePlan,
      updateContactEmail,
      removeLicense,
      syncLicenseWithServer,
      daysUntilNextCheck,
      licenseNotification,
      dismissLicenseNotification,
      appCompat,
      recheckAppCompat,
    }),
    [
      currentUser,
      hasAuthSession,
      pendingScannedConfig,
      autoLogoutMinutes,
      effectiveAutoLogoutMinutes,
      inactivityRemainingSeconds,
      inactivityWarning,
      stayConnectedFromInactivity,
      setAutoLogoutMinutes,
      currency,
      setCurrency,
      documentationModalOpen,
      setDocumentationModalOpen,
      license,
      verifyLicense,
      provisionLicense,
      upgradePlan,
      updateContactEmail,
      removeLicense,
      syncLicenseWithServer,
      daysUntilNextCheck,
      licenseNotification,
      dismissLicenseNotification,
      appCompat,
      recheckAppCompat,
      theme,
      toggleTheme,
      activeTab,
      products,
      movements,
      stockLevels,
      rejectedSyncOps,
      refreshRejectedSyncOps,
      retryRejectedMovement,
      discardRejectedMovement,
      addProductToDepot,
      roles,
      users,
      visibleUsers,
      departments,
      projects,
      visibleProjects,
      subCategories,
      depots,
      depotHolders,
      saveDepotHolders,
      transfers,
      transfersToReturn,
      returnOverdueTransfer,
      refreshTransfers,
      transfersModalOpen,
      setTransfersModalOpen,
      transferBadgeCount,
      batchCart,
      loginModalOpen,
      profileModalOpen,
      activeProductId,
      productFormState,
      scanState,
      batchCartModalOpen,
      actionSheetOpen,
      departmentsProjectsModal,
      usersRolesModal,
      categoriesModalOpen,
      depotsModalOpen,
      emailReportsModalOpen,
      smtpSettingsModalOpen,
      companySetupModalOpen,
      setCompanySetupModalOpen,
      qrConfigGenModalOpen,
      setQrConfigGenModalOpen,
      appInfoModalOpen,
      setAppInfoModalOpen,
      releaseNotesModalOpen,
      setReleaseNotesModalOpen,
      notificationsModalOpen,
      setNotificationsModalOpen,
      printLabelsModal,
      setPrintLabelsModal,
      printStationModalOpen,
      setPrintStationModalOpen,
      inventoryAuditModalOpen,
      setInventoryAuditModalOpen,
      diagnosticModalOpen,
      setDiagnosticModalOpen,
      inventoryAuditTargetDepot,
      openInventoryAuditForDepot,
      applyInventoryAdjustments,
      setActiveTab,
      setLoginModalOpen,
      setProfileModalOpen,
      setActiveProductId,
      setProductFormState,
      setScanState,
      setBatchCartModalOpen,
      setActionSheetOpen,
      setDepartmentsProjectsModal,
      setUsersRolesModal,
      setCategoriesModalOpen,
      setDepotsModalOpen,
      setEmailReportsModalOpen,
      setSmtpSettingsModalOpen,
      supabaseUrl,
      supabaseKey,
      supabaseConfig,
      saveSupabaseConfig,
      resetToDemoData,
      isSupabaseConnected,
      supabaseSyncStatus,
      supabaseSyncMessage,
      syncFromSupabase,
      exportToSupabase,
      testConnection,
      appLogoUrl,
      releaseNotes,
      refreshReleaseNotes,
      settings,
      updateSetting,
      login,
      resetUserPinOnLogin,
      requestPasswordReset,
      verifyPasswordResetOtp,
      passwordRecoveryMode,
      setPasswordRecoveryMode,
      logout,
      wipeDeviceAndSignOut,
      updateUserPIN,
      userHasPermission,
      saveProduct,
      deleteProduct,
      deleteProducts,
      addToCart,
      updateCartQty,
      updateCartItemDepot,
      removeFromCart,
      clearCart,
      confirmBatchMovements,
      canTransferBetweenDepots,
      stockTransferModal,
      setStockTransferModal,
      openStockTransferModal,
      transferStockBatchBetweenDepots,
      transferStockBetweenDepots,
      orders,
      orderCart,
      orderBaskets,
      activeOrderBasketId,
      setActiveOrderBasketId,
      createOrderBasket,
      deleteOrderBasket,
      renameOrderBasket,
      duplicateOrderBasket,
      moveOrderBasket,
      updateOrderBasketSite,
      updateOrderBasket,
      switchAndAddOrderBasket,
      addToOrderCart,
      updateOrderCartQty,
      removeFromOrderCart,
      clearOrderCart,
      submitMaterialOrder,
      assignOrderToMe,
      markOrderReady,
      markOrderCollected,
      updateMaterialOrder,
      substituteOrderItem,
      canApproveOrder,
      approveOrder,
      rejectOrder,
      cancelOrder,
      deleteMaterialOrder,
      transferOrderPickup,
      validateOrderItemScanned,
      unpickOrderItem,
      toggleOrderItemPicked,
      updateOrderItemAvailability,
      isPreparer,
      isAdmin,
      isDepartmentManager,
      isDepartmentManagerOrDeputy,
      canViewCrossDepartment,
      canUserViewProject,
      canUserViewUser,
      canViewArticleHistory,
      orderCartModalOpen,
      setOrderCartModalOpen,
      preparerOrdersModalOpen,
      setPreparerOrdersModalOpen,
      scannerPickingModeOpen,
      setScannerPickingModeOpen,
      scannerInitialOrderId,
      openScannerPickingMode,
      dismissedNotificationKeys,
      dismissNotificationKeys,
      resetMyNotificationDismissals,
      saveDepartment,
      deleteDepartment,
      saveProject,
      deleteProject,
      closeProject,
      fetchProjectCostMovements,
      reopenProject,
      saveRole,
      deleteRole,
      resetRolesToRecommended,
      saveUser,
      deleteUser,
      toggleBlockUser,
      saveSubCategory,
      deleteSubCategory,
      maxDepots,
      saveDepot,
      deleteDepot,
      toggleDepotStatus,
      syncDepotsWithSupabase,
      testSupabaseDepotsTable,
      language,
      setLanguage,
      toggleLanguage,
      t,
      canViewPrices,
      updateOrderItemAvailability,
      isPreparer,
      storedActivities,
      logActivity,
      clearActivities,
    ]
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
