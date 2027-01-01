import {quotaError,retrySeconds} from "./d1Budget.mjs";
import {observe,usageView} from "./d1Observations.mjs";
import {ensureSchema,staticConfig} from "./staticCache.mjs";
import {bindingKey,instrumentBindings,routeLabel} from "./d1Metrics.mjs";
import {authEmailSettings,deliverResetEmail,emailEnvironment} from "./authEmail.mjs";
import {validEmail as validResetEmail} from "../checkout-service/authEmailTemplate.mjs";
import {portalPasswordReset,resetInput} from "./passwordReset.mjs";
import {executiveAccess,executiveAllowed,setExecutiveGrants} from "../checkout-service/executivePermissions.mjs";
import {domainIncluded,domainEntitled} from "../checkout-service/tierLimits.mjs";
import {renewalView,setRenewalPreference,renewalConfig,reviewRenewalMapping,saveRenewalMapping,reserveRenewal,contractAdapter,renewalStoreId,applyRenewalEvent} from "./subscriptionRenewal.mjs";
import {subscriptionRuntime,subscriptionView,reserveSubscription,createSubscriptionCheckout,subscriptionDescriptor,subscriptionEvidence,activateSubscription,subscriptionEmbeddedReady,subscriptionResumeModeMatches,isUnsubmittedEmbedded,hostedTokenDeadline,canDiscardSandboxSubscription,discardSandboxSubscription,qaDraftEligible,clearQaDraft} from "./subscriptionPayments.mjs";
import {customerGoogleHandoff,handoffOrigin} from "./customerGoogleHandoff.mjs";
import {staffPresence} from "./staffPresence.mjs";
import {packageFeatures,routeFeature,routeAllowed,packageGrants,featureAllowed,staffModuleFeature,mediaAllowed} from "../checkout-service/packageFeatures.mjs";
import {ensurePackagePolicy,savePackageChanges} from "./packagePolicy.mjs";
import {startTierTrial,isTier} from "../checkout-service/planPresentation.mjs";
import {planLimits,channelAllowedByGrants,channelFromSection} from "../checkout-service/tierLimits.mjs";
import {samePlanActive} from "../checkout-service/planPurchaseEligibility.mjs";
import {availablePlanNames} from "../checkout-service/planCatalog.mjs";
import {certificationStatus,issueEligibleCertificates,certificateDocument,verifyCertificateId} from "./certificationRegistry.mjs";
import {readManualProgress,updateManualProgress,manualProgressResponse} from "./manualProgress.mjs";
import {validateProviderProgressWrite,providerProgressSummary} from "./providerGuideProgress.mjs";
import {manualLearningProgress} from "./manualLearningProgress.mjs";
import {marketplaceLivePayouts,runMarketplaceLivePayouts} from "./marketplaceLivePayouts.mjs";
import {marketplaceSubscriptionOwner,marketplaceSubscriptionMerchant,processMarketplaceSubscriptionEvent} from "./marketplaceSubscriptions.mjs";
import {marketplaceTestPayouts,runMarketplaceTestPayouts} from "./marketplaceTestPayouts.mjs";
import {aiCenter,shopperEnabled,shopRecommendations,supportAIEnabled,supportAIReply,aiProviderStatus,workspaceHelpAI} from "./aiCenter.mjs";
import {marketplaceMerchant,marketplaceExecutive,marketplacePublisher} from "./appMarketplace.mjs";
import {developerManagement,exchangeDeveloperCode,developerManifest,sandboxExample} from "./developerEcosystem.mjs";
import {manageWebhooks,captureWebhookState,webhookOutboxStatements,runWebhookDeliveries} from "./webhookManagement.mjs";
import {apiManagement,authenticatePublicApi,reserveApiQuota,logPublicApi,apiTarget,executePublicApi,publicApiSpec} from "./publicApi.mjs";
import {managePush,runMobilePush,createNativePair} from "./mobilePush.mjs";
import {mobilePolicy,saveMobilePolicy,validateIconPng} from "../checkout-service/mobileApp.mjs";
import {configureWholesale,wholesaleAdminView,wholesaleAdminAction,wholesaleCustomer} from "../checkout-service/wholesale.mjs";
import {configurePos,posView,posAction} from "../checkout-service/pointOfSale.mjs";
import {supportPublic,customerSupport,supportAdminView,supportAdminAction,configureSupport,platformSupportModel,commitPlatformSupport,platformMerchantIdentity} from "../checkout-service/supportDesk.mjs";
import {fraudView,saveRiskPolicy,reviewRisk,rejectBlockedCheckout,fraudHeld} from "../checkout-service/fraudRisk.mjs";
import {isStaffSession,staffIdFromVersion,staffPrincipal,staffView,staffCandidate,validStaffInvite,acceptStaffLogin,staffEmailReserved,changeStaffAccess,staffRouteAllowed} from "../checkout-service/staffAccess.mjs";
import {staffWorkspace} from "./staffWorkspace.mjs";
import {marketProductAllowed,marketPrice} from "../checkout-service/marketCommerce.mjs";
import {matchesRecoveredOrderId} from "../checkout-service/recoveredIdentity.mjs";
import {readCutover,isFrozen,routedEnvironment,cutoverView,authorizeCutover,executeCutover} from "./databaseCutover.mjs";
import {listSqlArchives,inspectSqlArchive,manageSqlArchive,archiveVerificationStatus} from "./sqlArchiveManagement.mjs";
import {planStoreRecovery,executeStoreRecovery,recoveryHistory,transactionalHistory,transactionalProgress,planTransactionalRecovery,stageTransactionalRecovery,inspectTransactionalRecovery,publishTransactionalRecovery,reconcileTenantRecovery,resumeTransactionalRecovery,rollbackTransactionalRecovery,cleanupRecoveryCandidates} from "./storeRecovery.mjs";
import {confirmRecoveryOtp} from "./portalSecurity.mjs";
import {assertTenantAvailable,tenantMaintenanceEnabled,acquireTenantOperation,releaseTenantOperation,withTenantOperation,tenantMaintenanceView,changeTenantMaintenance,acknowledgeAbandonedTenantOperation,tenantRecoveryOperation,tenantMaintenanceResponse} from "./tenantMaintenance.mjs";
import {tenantBackupSchedules,configureTenantBackup,backupView,configureBackups,createBackup,verifyBackup,runScheduledBackups} from "./workspaceBackups.mjs";
import {loginChallenge,verifyChallenge,stampSession,checkSession,securitySettings,audit,auditPage,policyView,savePolicy,completeRequiredEnrollment,trustedLogin,createTrustedDevice,bindTrustedSession,auditDevice} from "./portalSecurity.mjs";
import {openToken} from "./postex.mjs";
import {combineAccounting} from "../checkout-service/accountingPolicy.mjs";
import {accountingAudit,observeAccounting,accountingHistory} from "./accountingAudit.mjs";
import {revocationWebhook} from "./marketplaceDeauthorization.mjs";
import {settlementReport} from "../checkout-service/settlementAccounting.mjs";
import {automaticExpenseReport} from "../checkout-service/automaticExpenses.mjs";
import {acquisitionAdSpend} from "./advertisingSpend.mjs";
import {adView,configureAds,runAdSpend} from "./advertisingSpend.mjs";
import {replenishmentView,configureReplenishment} from "./marketplaceReplenishment.mjs";
import {recordCart,acquisitionRecoveryReport,changeAcquisitionSpend} from "./acquisitionRecovery.mjs";
import {retentionReport,customReport,savedReports,changeSavedReport,nextScheduledReport,generateScheduledReport,scheduledSnapshots,runSavedOrDraftReport,reportHistory,reportHistoryResult,dashboardReports} from "../checkout-service/advancedReports.mjs";
import {recordPerformance,performanceReport} from "./performanceAnalytics.mjs";
import {financialReport,changeFinancialReport} from "../checkout-service/financialReports.mjs";
import {oauthView,oauthAction} from "./marketplaceOAuth.mjs";
import {nextNative,reserveNative,finishNative,safepayFeeObservation,readPostexFees} from "./nativeBilling.mjs";
import {billingView,configureBilling,nextBillingRead,reserveBillingRead,billingCredentials,readBilling,finishBillingRead} from "./billingIntegration.mjs";
import {bankView,configureBank,nextBankRead,reserveBankRead,bankCredentials,readBankCredits,finishBankRead} from "./bankIntegration.mjs";
import {courierFulfillmentView,configureCourierFulfillment,nextCourierFulfillment,reserveCourierFulfillment,finishCourierFulfillment} from "./courierFulfillment.mjs";
import {normalizeSocialAttribution,metaCheckoutSettings,configureMetaCheckout,metaOrderReport} from "../checkout-service/socialAttribution.mjs";
import {adminGrowth,customerGrowth,affiliateAdmin,customerAffiliate,reconcileGrowth,recordAffiliateClick} from "./growth.mjs";
import {marketingAction,queueRecovery,runMarketing,queueWorkflows} from "./marketingAutomation.mjs";
import {preferences} from "./marketingWorkflows.mjs";
import {googleMerchantAction,googleMerchantConnectionRevision,removeManagedMerchantInput} from "./googleMerchant.mjs";
import {catalogSyncView,configureCatalogSync,nextCatalogSync,reserveCatalogSync,finishCatalogSync,catalogRemovalValid} from "./channelCatalogSync.mjs";
import {buildChannelFeed as scheduledChannelFeed} from "../checkout-service/channelFeed.mjs";
import {launchAction} from "./launchStudio.mjs";
import {marketplaceAction,ebayOrderConnectionRevision,ebayOrderCredentials,ebayConnectionMode,metaCatalogConnectionRevision,submitManagedMetaCatalog} from "./marketplaceAdapters.mjs";
import {readMarketplaceAction,marketplaceConnectionRevision,readAmazonOrders,readAmazonFinance,amazonCredentials,providerReadCredentials} from "./marketplaceRead.mjs";
import {accountEnumerationStep,initEnumeration,enumerationRun,enumerationFingerprint} from "./accountTransactionEnumeration.mjs";
import {accountPayoutView,payoutSyncPlan,fetchAccountPayoutPage,saveAccountPayoutPage,configureAccountPayoutSync,nextAccountPayoutSync,reserveAccountPayoutSync,finishAccountPayoutSync} from "./accountPayoutSync.mjs";
import {tiktokWriteView,configureTikTokWrite,nextTikTokWrite,reserveTikTokWrite,tiktokWriteValid,finishTikTokWrite,executeTikTokWrite} from "./tiktokWrites.mjs";
import {metaCatalogView,configureMetaCatalog,nextMetaCatalog,reserveMetaCatalog,metaCatalogValid,finishMetaCatalog} from "./metaCatalogSync.mjs";
import {ebayStockView,configureEbayStock,nextEbayStock,reserveEbayStock,ebayStockValid,finishEbayStock,executeEbayStock} from "./ebayStockSync.mjs";
import {supplierConnectionView,configureSupplierConnection,supplierCredentials,supplierRevision,queueSupplierOrder,nextSupplierOrder,reserveSupplierOrder,supplierOrderValid,finishSupplierOrder,submitSupplierOrder,cancelSupplierQueue,markSupplierReviewed} from "./supplierApi.mjs";
import {procurementView,configureProcurement,runReplenishment} from "./supplierProcurement.mjs";
import {darazView,configureDaraz,nextDaraz,reserveDaraz,darazValid,finishDaraz,executeDaraz} from "./darazWrites.mjs";
import {operationsView,resolveOperation,recordOperationExecution} from "./marketplaceOperationsReview.mjs";
import {pricePolicyView,configurePricePolicy,nextPricePolicy,reservePricePolicy,pricePolicyValid,finishPricePolicy,executePricePolicy} from "./channelPricePolicy.mjs";
import {listingCreateView,configureListingCreate,nextListingCreate,reserveListingCreate,listingCreateValid,finishListingCreate,executeListingCreate} from "./channelListingCreate.mjs";
import {ebayWriteView,configureEbayWrite,nextEbayWrite,reserveEbayWrite,ebayWriteValid,finishEbayWrite,executeEbayWrite} from "./ebaySandboxWrites.mjs";
import {payoutView as ebayPayoutView,configurePayout as configureEbayPayout,nextPayout as nextEbayPayout,reservePayout as reserveEbayPayout,readPayout as readEbayPayout,finishPayout as finishEbayPayout} from "./ebayPayoutReconciliation.mjs";
import {readDarazPayouts,darazPayoutView,saveDarazPayouts} from "./channelFinanceSync.mjs";
import {financeSyncView,configureFinanceSync,nextFinanceSync,reserveFinanceSync,executeFinanceSync,finishFinanceSync} from "./channelFinanceSync.mjs";
import {detailCandidate,reserveDetail,finishDetail,readOrderDetail} from "./orderDetails.mjs";
import {reservationView,setReservation} from "../checkout-service/channelReservations.mjs";
import {stockLedgerView,configureStockLedger,retryStockObservation,restoreStockReceipt} from "./channelStockLedger.mjs";
import {readOtherOrders,otherOrderView,configureOtherOrderSync,nextOtherOrderSync,reserveOtherOrderSync,finishOtherOrderSync} from "./multiChannelOrders.mjs";
import {amazonWriteView,configureAmazonDecrease,nextDecrease,reserveDecrease,decreaseStillValid,finishDecrease,queueAmazonWrite,cancelAmazonWrite,reviewAmazonWrite,nextAmazonWrite,reserveAmazonWrite,amazonWriteStillValid,finishAmazonWrite,writeDecrease,performAmazonWrite} from "./amazonWrites.mjs";
import {orderSyncView,configureOrderSync,nextOrderSync,reserveOrderSync,finishOrderSync,financeView,financeRequest,saveFinance} from "./amazonChannelSync.mjs";
import {merchantChannelRequests,executiveChannelRequests} from "./channelRequests.mjs";
import {reconciliationView,saveMapping,removeMapping,mappingFor,recordObservation} from "./channelReconciliation.mjs";
import {channelOrdersAction,nextAutoMapping,configureAutoCheck,markAutoAttempt,finishAutoAttempt,saveProviderOrderObservations,providerOrderView} from "./channelOperations.mjs";
import {payoutView,savePayoutConfig,reserveTestTransfer,executeTestTransfer,finishTestTransfer} from "./payoutAdapters.mjs";
import {marketingProviderView,saveMarketingProvider} from "./marketingProviders.mjs";
import {fetchReferenceRates,applyReferenceRates} from "./exchangeRates.mjs";
import {nextChannelMaintenance,nextMaintenanceStore,pendingPaymentChecks,courierTrackingChecks,eligibleAutoBooking} from "./commerceMaintenance.mjs";
import {uploadFont,serveFont} from "./storeFonts.mjs";
import {scheduleAction,runDesignSchedule} from "./designSchedule.mjs";
import {searchConsole} from "./searchConsole.mjs";
import {cleanCustomerAuth,requiresCustomerLogin,googleCustomerAllowed} from "../checkout-service/customerAuthDesign.mjs";
import {parseImage,saveMedia,serveMedia,listMedia,removeMediaReference,isPromoVideo,readPromoVideo,savePromoVideo} from "./media-storage.mjs";
import {activeGeneration,readPartition,writePartition,partitionWriteStatements,appendPartitionStore} from "./partition-storage.mjs";
import {ensureDatabaseIndexes} from "./database-indexes.mjs";
import {consistentPage,pageRequest,paginate,readEntityPage,publishEntityPage} from "./entity-read-model.mjs";
import {readStoreModel,publishStoreModel} from "./store-read-model.mjs";
import {sharedCircuit} from "./shared-circuit.mjs";
import {monitorService,healthHistory,probeDatabase,criticalAlert} from "./recovery.mjs";
import {recordSearch,searchReport} from "./searchAnalytics.mjs";
// Cloudflare Workers adapter for checkout-service/engine.mjs.
// This is deliberately separate from the existing Codespaces Node server.
import {
  active, addExecutive, executiveEmails, executiveRoute, googleEmail,
  publicRequest, route, store, checkout as customerCheckout,
} from "../checkout-service/engine.mjs";
import { findStoreBySlug, newStoreSlug } from "../checkout-service/storeSlugs.mjs";
import {regionalDomainView,regionalDomainAction,regionalHostRoute,regionalDestinationHost,regionalRequestCountry,regionalMarketEnabled} from "../checkout-service/regionalDomains.mjs";
import {executiveDomain,domainStore,merchantDomain,normalizeHostname} from "../checkout-service/domainAddon.mjs";
import {verifyRetiredRegionalDomain,provisionDomain,inspectDomain,verifyDomain,customDomainResponse,domainRoutingReady,domainSetupStatus,domainTarget} from "./customDomains.mjs";

import {gatewayConfig,paymentHistory,paymentProviders,reconciliation,testPaymentProvider,openPaymentCredentials} from "./paymentFoundation.mjs";
import {paymentAdapter} from "./paymentAdapters.mjs";
import {marketplaceFinanceAllowed,requireRegionalFinance,regionalFinanceConnections,requireRegionalDispatch,merchantRegion,courierConfigurationAllowed,validateRegionalCourierSettings,merchantGatewayCatalog,globalMarkets,registrationMarkets,saveGlobalMarket,requireRegistrationMarket,merchantTrialDays,startMerchantRegistration,finishMerchantVerification} from "../checkout-service/globalMarkets.mjs";
import {gatewaySupportsMarket} from "../checkout-service/paymentCatalog.mjs";
import {sandboxAvailable,sandboxCheckoutOrigin,sandboxMethods,beginSandboxPayment,findSandboxPayment,findSandboxReturn,finishSandboxPayment,sandboxStatus,canResumeEmbedded} from "./sandboxPayments.mjs";

import {sealToken} from "./postex.mjs";
import {aramexView,saveAramexTracking} from "./aramexRecovery.mjs";
import {oauthTrackingView,saveOauthTracking} from "./courierRecoveryReads.mjs";
import {courierAdapter,courierCatalog,trackingSupported,dhlTrackingView,saveDhlTracking} from "./courierAdapters.mjs";
import {signedSafepayEvent} from "./safepayEvidence.mjs";
import {reserveRefund,refundBalance,validateRefundAck,completeRefund,recordSafepayRefundEvent} from "./gatewayRefunds.mjs";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxChunkChars = 180000; // Bound D1 values stay below the 2 MB row limit.
// Keep an atomic write below D1's Workers Free limit of 50 queries/invocation.
// The write batch uses 3 fixed queries plus one per workspace chunk.
const maxWorkspaceChunks = 40;
const maxWorkspaceChars = maxChunkChars * maxWorkspaceChunks;
const maxBodyBytes = 32 * 1024 * 1024;
const adminRoutes = {
  GET: /^\/admin\/(?:campaign-report|market-rules|market-commerce|abandoned|gift-cards(?:\/[a-f0-9-]{36})?|draft-orders|customers|warehouses|custom-domains|templates|plans|overview|traffic|settings|products|orders(?:\/\d+)?|subscribers|access)$/,
  PUT: /^\/admin\/(?:seo\/(?:store|\d+)|market-rules|customers\/(?:tags|contact)|draft-orders\/[a-f0-9-]{36}|warehouses|custom-domains|templates|plans|slug|brand|settings|newsletter-rule|marketing|products\/\d+)$/,
  POST: /^\/admin\/(?:gift-cards|draft-orders(?:\/[a-f0-9-]{36}\/finalize)?|orders(?:\/bulk)?|products(?:\/bulk)?|orders\/\d+\/(?:tracking|verify-payment|returns|refunds))$/,
  DELETE: /^\/admin\/(?:products\/\d+|draft-orders\/[a-f0-9-]{36})$/,
  PATCH: /^\/admin\/(?:gift-cards\/[a-f0-9-]{36}|orders\/\d+\/(?:status|tracking|verify-payment|digital-fulfilled|returns|edit))$/,
};

function fail(message, status = 400, code) {
  throw Object.assign(new Error(message), { status, code });
}
function splitJson(data) {return splitEncoded(JSON.stringify(data));}
function splitEncoded(json) {
  if (json.length > maxWorkspaceChars) fail("Workspace exceeds the free-tier D1 atomic-write limit. Export media to external URLs first.", 413);
  const chunks = [];
  for (let start = 0; start < json.length;) {
    let end = Math.min(start + maxChunkChars, json.length);
    // Avoid writing half of a Unicode surrogate pair into a D1 text cell.
    if (end < json.length && /[\uD800-\uDBFF]/.test(json[end - 1])) end--;
    chunks.push(json.slice(start, end));
    start = end;
  }
  if(chunks.length>maxWorkspaceChunks) fail("Workspace exceeds the free-tier D1 atomic-write limit. Export media to external URLs first.",413);
  return chunks;
}
// A busy workspace can invalidate a listing before it is read even once.
// Keep only bounded admission counters, never rows, permissions or responses.
// A bypass always uses the current authoritative partition with full checks.
const projectionHistory=new WeakMap();
function productProjection(db,generation,id){
  let history=projectionHistory.get(bindingKey(db));
  if(!history)projectionHistory.set(bindingKey(db),history=new Map());
  const key=JSON.stringify([generation,id]),now=Date.now();
  const recent=history.get(key);
  const streak=recent && now-recent.at<10000 ? recent.misses : 0;
  return {
    bypass:streak>=3,
    hit(){history.delete(key);},
    miss(){
      history.delete(key);
      if(history.size>=2048)history.delete(history.keys().next().value);
      history.set(key,{at:now,misses:streak+1});
    }
  };
}
// Ephemeral offsets, never tenant records. Chunks and metadata still come
// from one authoritative read. Missing index (including cold starts and
// recovery) always falls back to decoding the entire workspace.
const legacyOffsets=new WeakMap();
// Only brand editing can reuse the untouched parts of a verified legacy
// snapshot. Keep the raw payload private to the request. The cross-request
// index holds only offsets and the write token.
function encodeBrandEdit(data,token,edit){
  const {stores,...global}=data,shop=stores?.[0];
  const {index,raw,id,slug,root}=edit;
  if(stores?.length!==1 || shop?.id!==id || shop.slug!==slug || JSON.stringify(global)!==root)
    fail("Unexpected store edit scope.",409);
  const [begin,end]=index.ids.get(id),item=JSON.stringify(shop);
  const json=raw.slice(0,begin)+item+raw.slice(end),delta=json.length-raw.length;
  const shift=map=>new Map(Array.from(map,([key,[a,b]])=>[key,[a>=end?a+delta:a,b>=end?b+delta:b]]));
  return {chunks:splitEncoded(json),index:{token,start:index.start,length:json.length,ids:shift(index.ids),slugs:shift(index.slugs)}};
}
function encodeLegacy(data,token){
  if(!Array.isArray(data.stores)||data.stores.length<2||data.stores.length>512)
    return {chunks:splitJson(data)};
  const {stores,...global}=data;
  const root=JSON.stringify(global);
  const prefix=root.slice(0,-1)+(root==="{}"?"":",")+'"stores":[';
  const ids=new Map(),slugs=new Map();
  let offset=prefix.length;
  const parts=stores.map(shop=>{
    const item=JSON.stringify(shop),span=[offset,offset+item.length];
    ids.set(shop.id,span);slugs.set(shop.slug,span);
    offset+=item.length+1;
    return item;
  });
  const json=prefix+parts.join(",")+"]}";
  return {chunks:splitEncoded(json),index:{token,ids,slugs,start:prefix.length,length:json.length}};
}
async function readWorkspace(db,selector=null,knownGeneration=undefined) {
  const generation=knownGeneration===undefined?await activeGeneration(db):knownGeneration;
  if(generation){const snapshot=await readPartition(db,generation,selector);snapshot.scoped=!!selector&&!selector.summaryOnly;return snapshot;}
  // D1 batch reads the metadata and chunks from one transaction snapshot.
  const result = await db.batch([
    db.prepare("SELECT revision,chunk_count,write_token FROM workspace_meta WHERE id=1"),
    db.prepare("SELECT chunk_no,content FROM workspace_chunks ORDER BY chunk_no"),
  ]);
  const meta = result[0].results[0];
  if (!meta) return null;
  const rows = result[1].results;
  if (rows.length !== meta.chunk_count || rows.some((r, i) => r.chunk_no !== i))
    fail("Stored workspace is incomplete.", 503);
  let data;
  const raw=rows.map(r=>r.content).join("");
  const offsets=legacyOffsets.get(bindingKey(db));
  const index=selector?.tenantOnly&&selector?.indexedRead&&offsets;
  if(index && meta.write_token===index.token && raw.length===index.length){
    const span=selector.slug?index.slugs.get(selector.slug):index.ids.get(selector.id);
    if(span)try{
      const scoped=JSON.parse(raw.slice(0,index.start)+raw.slice(...span)+"]}");
      const shop=scoped.stores[0];
      if(scoped.stores.length===1 && (selector.slug?shop.slug===selector.slug:shop.id===selector.id))
        return {data:scoped,revision:meta.revision,readOnly:true};
    }catch{/* Let authoritative decoding diagnose invalid chunks. */}
  }
  try { data = JSON.parse(raw); }
  catch { fail("Stored workspace could not be read.", 503); }
  if(selector?.brandEdit && selector.singleStoreEdit && Number.isSafeInteger(selector.id) &&
     offsets && meta.write_token===offsets.token && raw.length===offsets.length){
    const span=offsets.ids.get(selector.id),{stores,...global}=data;
    const shop=stores.find(s=>s.id===selector.id);
    if(shop && span && offsets.slugs.get(shop.slug)?.[0]===span[0] &&
       stores.length===offsets.ids.size && JSON.stringify(shop)===raw.slice(...span)){
      const edit={index:offsets,raw,id:shop.id,slug:shop.slug,root:JSON.stringify(global)};
      return {data:{...global,stores:[shop]},revision:meta.revision,scoped:true,loadedIds:[shop.id],brandEdit:edit};
    }
  }
  return { data, revision: meta.revision };
}
async function writeWorkspace(db, expectedRevision, data, extra=[], before=[], edit=null) {
  const token = crypto.randomUUID();
  const {chunks,index}=edit?encodeBrandEdit(data,token,edit):encodeLegacy(data,token);

  const statements = [
    ...before,
    db.prepare("UPDATE workspace_meta SET revision=revision+1,chunk_count=?,write_token=? WHERE id=1 AND revision=?")
      .bind(chunks.length, token, expectedRevision),
    db.prepare("INSERT INTO workspace_guard(id,write_token) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET write_token=excluded.write_token").bind(token),
    db.prepare("DELETE FROM workspace_chunks"),
    ...chunks.map((part, i) => db.prepare("INSERT INTO workspace_chunks(chunk_no,content) VALUES(?,?)").bind(i, part)),
    ...extra,
  ];
  try { await db.batch(statements); }
  catch (e) {
    if (String(e).includes("workspace_conflict")) fail("The workspace changed concurrently.", 409);
    throw e;
  }
  if(index)legacyOffsets.set(bindingKey(db),index);
  else legacyOffsets.delete(bindingKey(db));
}
async function bootstrapWorkspace(db, data) {
  if (!data || !Array.isArray(data.stores) || !data.executive?.identity?.digest ||
      !emailPattern.test(data.executive.email || "") ||
      typeof data.origin !== "string" || !data.origin.startsWith("https://"))
    fail("Invalid workspace export.");
  // The legacy password verifiers are intentionally not copied to Cloudflare.
  // Firebase manages passwords; the original private Codespace remains intact.
  const clean = structuredClone(data);
  delete clean.executive.identity;
  for (const executive of clean.executives || []) delete executive.identity;
  for (const merchant of clean.stores) delete merchant.identity;
  const chunks = splitJson(clean);
  const token = crypto.randomUUID();
  const statements = [
    db.prepare("INSERT INTO workspace_meta(id,revision,chunk_count,write_token) VALUES(1,1,?,?)").bind(chunks.length, token),
    ...chunks.map((part, i) => db.prepare("INSERT INTO workspace_chunks(chunk_no,content) VALUES(?,?)").bind(i, part)),
  ];
  try { await db.batch(statements); }
  catch (e) {
    if (String(e).includes("UNIQUE constraint") || String(e).includes("constraint failed"))
      fail("Workspace already initialized; import was refused to protect existing data.", 409);
    throw e;
  }
}
async function transaction(db, write, fn, selector=null, initialSnapshot=null, checkoutWrite=false) {
  if (!write) {
    const snapshot = await readWorkspace(db,selector);
    if (!snapshot) fail("StoreEngine backend has not been initialized.", 503);
    return fn(snapshot.data);
  }
  const attempts=checkoutWrite?12:5;
  for (let tries = 0; tries < attempts; tries++) {
    // A single-step edit can reuse the request's private snapshot once. The atomic
    // revision guard still rejects a racing write. Always reload on retry.
    const snapshot = tries===0 && initialSnapshot ? initialSnapshot : await readWorkspace(db,selector);
    if (!snapshot) fail("StoreEngine backend has not been initialized.", 503);
    // readWorkspace returns a private freshly parsed snapshot; no shared mutation.
    if(snapshot.readOnly)fail("Incomplete transaction scope.",409);
    const next = snapshot.data;
    const registrationAppend=!!(snapshot.generation&&selector?.registrationAppend);
    const previousIds=registrationAppend?next.stores.map(s=>s.id):null;
    const webhookState=registrationAppend?[]:await captureWebhookState(db,next,snapshot.scoped?snapshot.loadedIds:null);
    const result = await fn(next);
    const webhookExtra=webhookOutboxStatements(db,webhookState,next);
    try {
      if(registrationAppend)await appendPartitionStore(db,snapshot,next,splitJson,previousIds);
      else if(snapshot.generation)await writePartition(db,snapshot,next,splitJson,webhookExtra);
      else await writeWorkspace(db, snapshot.revision, next,webhookExtra,[],snapshot.brandEdit);
      return result;
    } catch (e) {
      if (e.status !== 409 || tries+1===attempts) throw e;
      if(checkoutWrite){
        // Only a failed atomic revision guard is replayable. Business
        // conflicts and ambiguous failures must reach the caller unchanged.
        if(e.message!=="The workspace changed concurrently.")throw e;
        const wait=1+Math.floor(Math.random()*Math.min(64,4*2**tries));
        await new Promise(resolve=>setTimeout(resolve,wait));
      }
    }
  }
}
function byteToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (v) => v.toString(16).padStart(2, "0")).join("");
}
async function tokenHash(token) {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function verifiedFirebaseUser(env, idToken) {
  if (!env.FIREBASE_API_KEY || !env.FIREBASE_PROJECT_ID)
    fail("Firebase Authentication is not configured.", 503);
  if (typeof idToken !== "string" || idToken.length < 100 || idToken.length > 8192)
    fail("Firebase sign-in required.", 401);
  // Untrusted JWT claims are only an early rejection filter. Google's lookup
  // below is the actual server-side token verification and account check.
  let claims;
  try {
    const payload = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    claims = JSON.parse(atob(payload));
  } catch { fail("Invalid Firebase session.", 401); }
  if (claims.aud !== env.FIREBASE_PROJECT_ID ||
      claims.iss !== "https://securetoken.google.com/" + env.FIREBASE_PROJECT_ID ||
      claims.exp <= Date.now() / 1000 || !claims.exp || !claims.sub)
    fail("Firebase session belongs to another project or has expired.", 401);
  let user;
  try {
    const result = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + encodeURIComponent(env.FIREBASE_API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!result.ok) fail("Firebase session is invalid.", 401);
    user = (await result.json()).users?.[0];
  } catch (error) {
    if (error.status) throw error;
    fail("Firebase verification is temporarily unavailable.", 503);
  }
  if (!user?.localId || user.localId !== claims.sub ||
      typeof user.email !== "string" || user.disabled)
    fail("Firebase session is invalid.", 401);
  const testEnvironment = (env.PAGES_ORIGIN === "https://storeengine-dev-web.pages.dev" && env.FIREBASE_PROJECT_ID === "buildzy-dev") || (env.PAGES_ORIGIN === "https://storeengine-qa-web.pages.dev" && env.FIREBASE_PROJECT_ID === "buildzy-qa");
  return { provider: claims.firebase?.sign_in_provider || "", email: user.email.toLowerCase(), phone:typeof user.phoneNumber==="string"?user.phoneNumber:"", uid: user.localId, verified: user.emailVerified === true || (testEnvironment && env.FIREBASE_REQUIRE_EMAIL_VERIFICATION === "false") };
}
// Separate presence metadata avoids rewriting the inventory workspace on every heartbeat.
// Idempotent creation also supports existing QA/Dev databases without a destructive migration.
async function presenceTable(db){return ensureSchema(db,"presence",async()=>{
  await db.prepare("CREATE TABLE IF NOT EXISTS admin_presence (token_hash TEXT PRIMARY KEY, store_id INTEGER NOT NULL, session_version INTEGER NOT NULL, last_seen INTEGER NOT NULL, last_logout INTEGER)").run();
},{});}
async function markPresence(db,token,session){
  await presenceTable(db);
  await db.prepare("INSERT INTO admin_presence(token_hash,store_id,session_version,last_seen,last_logout) VALUES(?,?,?,?,NULL) ON CONFLICT(token_hash) DO UPDATE SET last_seen=excluded.last_seen WHERE admin_presence.last_logout IS NULL")
    .bind(await tokenHash(token),session.store_id,session.session_version,Date.now()).run();
}
async function storePresence(db,stores,state){
  await presenceTable(db);
  const now=Date.now();
  const rows=(await db.prepare("SELECT p.store_id,p.session_version,MAX(p.last_seen) AS last_seen,MAX(p.last_logout) AS last_logout,MAX(CASE WHEN p.last_logout IS NULL AND p.last_seen>=? AND a.expires_at>? THEN 1 ELSE 0 END) AS online FROM admin_presence p LEFT JOIN auth_sessions a ON a.token_hash=p.token_hash AND a.role='admin' GROUP BY p.store_id,p.session_version").bind(now-90000,now).all()).results;
  const shops=new Map(state.stores.map(s=>[s.id,s])),byStore=new Map();
  for(const row of rows){if(!byStore.has(row.store_id))byStore.set(row.store_id,[]);byStore.get(row.store_id).push(row);}
  return stores.map(s=>{
    const shop=shops.get(s.id),history=byStore.get(s.id)||[];
    const online=Boolean(shop&&active(shop)&&!["Suspended","Deleted"].includes(shop.adminAccountStatus)&&history.some(r=>r.session_version===shop.sessionVersion&&r.online));
    const primary=history.filter(r=>!staffIdFromVersion(r.session_version));
    const lastSeen=Math.max(0,...primary.map(r=>r.last_seen||0)),lastLogout=Math.max(0,...primary.map(r=>r.last_logout||0));
    return {...s,presenceCheckedAt:new Date(now).toISOString(),adminAccountStatus:shop?.adminAccountStatus||"Active",staff:shop?staffPresence(shop,history):[],staffRoles:shop?staffView(shop).roles.map(r=>({id:r.id,name:r.name})):[],staffRevision:shop?staffView(shop).revision:null,adminOnline:online,lastSeenAt:lastSeen?new Date(lastSeen).toISOString():null,lastLogoutAt:lastLogout?new Date(lastLogout).toISOString():null};
  });
}

async function teamPresence(db,shop){return (await storePresence(db,[{id:shop.id}],{stores:[shop]}))[0].staff;}
async function extraPresenceTable(db){return ensureSchema(db,"extra-presence",async()=>{await db.prepare("CREATE TABLE IF NOT EXISTS user_presence (role TEXT NOT NULL, store_id INTEGER NOT NULL, actor TEXT NOT NULL, session_key TEXT NOT NULL,last_seen INTEGER NOT NULL, PRIMARY KEY(role,store_id,actor,session_key))").run();},{});}
async function extraPresence(db,role,id,actor,key){await extraPresenceTable(db);await db.prepare("INSERT INTO user_presence VALUES(?,?,?,?,?) ON CONFLICT(role,store_id,actor,session_key) DO UPDATE SET last_seen=excluded.last_seen").bind(role,id,String(actor),key,Date.now()).run();}
async function activityTable(db){return ensureSchema(db,"activity",async()=>{await db.prepare("CREATE TABLE IF NOT EXISTS user_activity_history (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL, store_id INTEGER NOT NULL, actor TEXT NOT NULL, event TEXT NOT NULL, occurred_at INTEGER NOT NULL)").run();await db.prepare("CREATE INDEX IF NOT EXISTS user_activity_history_time ON user_activity_history(occurred_at,id)").run();},{});}
async function recordActivity(db,role,storeId,actor,event){await activityTable(db);await db.prepare("INSERT INTO user_activity_history(role,store_id,actor,event,occurred_at) VALUES(?,?,?,?,?)").bind(role,storeId||0,String(actor),event,Date.now()).run();}
async function activityHistory(db,q){await activityTable(db);const before=Number(q.get("before")||Number.MAX_SAFE_INTEGER),role=q.get("role")||"";if(!Number.isSafeInteger(before)||before<1||!["","executive","admin","staff","customer"].includes(role))fail("Invalid history filter.",400);const rows=(await db.prepare("SELECT id,role,store_id,actor,event,occurred_at FROM user_activity_history WHERE id<? AND (?=\x27\x27 OR role=?) ORDER BY id DESC LIMIT 51").bind(before,role,role).all()).results||[];return {rows:rows.slice(0,50).map(r=>({id:r.id,role:r.role,storeId:r.store_id||null,actor:r.actor,event:r.event,at:new Date(r.occurred_at).toISOString()})),next:rows.length>50?rows[49].id:null};}
async function presenceDirectory(db,state){await extraPresenceTable(db);const rows=(await db.prepare("SELECT p.role,p.store_id,p.actor,MAX(p.last_seen) AS last_seen,MAX(CASE WHEN p.last_seen>=? AND (p.role='customer' OR a.expires_at>?) THEN 1 ELSE 0 END) AS online FROM user_presence p LEFT JOIN auth_sessions a ON a.token_hash=p.session_key GROUP BY p.role,p.store_id,p.actor").bind(Date.now()-90000,Date.now()).all()).results||[];const view=(role,id,actor)=>{const r=rows.find(x=>x.role===role&&x.store_id===id&&x.actor===actor);return {online:!!r?.online,lastSeenAt:r?.last_seen?new Date(r.last_seen).toISOString():null};};const stores=await storePresence(db,state.stores.map(s=>({id:s.id})),state);
return {executives:[state.executive,...(state.executives||[])].map(a=>({email:a.email,status:a.status||"Active",...view("executive",0,a.email),online:!["Suspended","Deleted"].includes(a.status)&&view("executive",0,a.email).online})),admins:stores.map(s=>{const shop=state.stores.find(x=>x.id===s.id);return {storeId:s.id,email:shop.email,name:shop.adminName,status:s.adminAccountStatus,online:s.adminOnline,lastSeenAt:s.lastSeenAt};}),staff:stores.flatMap(s=>s.staff.map(u=>({...u,storeId:s.id}))),customers:state.stores.flatMap(s=>(s.customerAccounts||[]).map(a=>({storeId:s.id,email:a.email,...view("customer",s.id,a.uid),online:active(s)&&view("customer",s.id,a.uid).online})))};}
async function createSession(db, role, storeId = null, sessionVersion = null) {
  const token = byteToken(), digest = await tokenHash(token);
  await db.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").bind(Date.now()).run();
  await db.prepare("INSERT INTO auth_sessions(token_hash,role,store_id,session_version,expires_at) VALUES(?,?,?,?,?)")
    .bind(digest, role, storeId, sessionVersion, Date.now() + 8 * 3600000).run();
  if(role==="executive")await extraPresence(db,role,0,sessionVersion,digest);
  if(role==="admin")await markPresence(db,token,{store_id:storeId,session_version:sessionVersion});
  await recordActivity(db,role==="admin"&&staffIdFromVersion(sessionVersion)?"staff":role,storeId,role==="admin"?(staffIdFromVersion(sessionVersion)||"primary-admin"):sessionVersion,"Login");
  return { token };
}
async function readSession(db, token) {
  const digest = await tokenHash(token);
  if (!digest) return null;
  const session=await db.prepare("SELECT role,store_id,session_version,expires_at FROM auth_sessions WHERE token_hash=? AND expires_at>?").bind(digest,Date.now()).first();return checkSession(db,token,session);
}
async function deleteSession(db, token) {
  const digest = await tokenHash(token);
  if (digest) await db.prepare("DELETE FROM auth_sessions WHERE token_hash=?").bind(digest).run();
}
async function throttle(db, key, max, message = "Try again shortly.") {
  const now = Date.now();
  const result = await db.prepare(
    "INSERT INTO rate_limits(key,count,window_end) VALUES(?,1,?) " +
    "ON CONFLICT(key) DO UPDATE SET count=CASE WHEN window_end<? THEN 1 ELSE count+1 END," +
    "window_end=CASE WHEN window_end<? THEN excluded.window_end ELSE window_end END RETURNING count"
  ).bind(key, now + 60000, now, now).first();
  if (result.count > max) fail(message, 429);
}
function bySlug(state, slug) {
  const shop = findStoreBySlug(state, slug);
  if (!shop) fail("Unknown store", 404);
  return shop;
}
function authorized(data, session, renewal = false) {
  const shop = session?.role === "admin" && data.stores.find((s) => s.id === session.store_id);
  if (!shop || session.expires_at <= Date.now() ||
      (isStaffSession(session)?!staffPrincipal(shop,session):session.session_version !== shop.sessionVersion||["Suspended","Deleted"].includes(shop.adminAccountStatus)) ||
      (!active(shop) && !(renewal && !isStaffSession(session) && shop.status === "Active")))
    fail("Please sign in to an active store.", 401);
  return shop;
}
async function readBody(request, limit = maxBodyBytes) {
  if (Number(request.headers.get("Content-Length")) > limit) fail("Request too large.", 413);
  const body = await request.text();
  if (new TextEncoder().encode(body).length > limit) fail("Request too large.", 413);
  try {
    const data = JSON.parse(body || "{}");
    if (!data || typeof data !== "object" || Array.isArray(data)) fail("Expected an object.");
    return data;
  } catch (e) {
    if (e.status) throw e;
    fail("Invalid JSON.");
  }
}
// Deployment configuration is authoritative; the original workspace origin is
// a fallback for old installations only. Migration permits one explicitly
// configured legacy frontend without widening CORS to arbitrary origins.
function frontendOrigins(env,workspaceOrigin=""){
 const exact=value=>{try{const u=new URL(value);return u.protocol==="https:"&&u.origin===value?u.origin:"";}catch{return "";}};
 return staticConfig(env.DB,[env.PAGES_ORIGIN,env.PAGES_LEGACY_ORIGIN,workspaceOrigin],()=>[...new Set([exact(env.PAGES_ORIGIN)||exact(workspaceOrigin),exact(env.PAGES_LEGACY_ORIGIN)].filter(Boolean))]);
}
function cors(requestOrigin, allowedOrigins) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Vary": "Origin",
  });
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) headers.set("Access-Control-Allow-Origin", requestOrigin);
  return headers;
}
function customerOrderView(o,includeItems){
  return {id:o.id,orderNumber:o.orderNumber||String(o.id),createdAt:o.createdAt,status:o.status,courier:o.courier,booking:o.booking,tracking:o.tracking,total:o.total,paymentMethod:o.paymentMethod,
    ...(includeItems?{items:o.items.map(i=>({productName:i.productName,quantity:i.quantity,unitPrice:i.unitPrice})),trackingCode:o.trackingCode||null,address:o.address,city:o.city,customerName:o.customerName,phone:o.phone,subtotal:o.subtotal,shipping:o.shipping,tax:o.tax,couponDiscount:o.couponDiscount,newsletterDiscount:o.newsletterDiscount,loyaltyPoints:o.loyaltyPoints,loyaltyDiscount:o.loyaltyDiscount,giftCardAmount:o.giftCardAmount}:{})};
}
// Reserve durably before the external POST; ambiguous results never auto-retry.
async function bookPostEx(env,shopId,orderId){
 const reserve=await transaction(env.DB,true,d=>{
  const shop=d.stores.find(s=>s.id===shopId),o=shop?.orders.find(o=>o.id===orderId);
  if(!active(shop)||!courierConfigurationAllowed(d,shop,"PostEx")||!o||fraudHeld(o)||o.courier!=="PostEx"||o.booking!=="Unbooked"||["Cancelled","Delivered","Shipped"].includes(o.status)||o.gatewayPayment?.environment==="sandbox"||o.country&&o.country!=="PK"||(!o.isCod&&!o.paymentVerified))fail("Order is not eligible for booking.",409);
  if(!shop.postExSecret||!env.POSTEX_ENCRYPTION_SECRET)fail("PostEx credentials are not configured.",409);
  const payload=courierAdapter(o.courier,env).prepare(shop,o),attempt=crypto.randomUUID();
  o.booking="Sending";o.bookingStarted=new Date().toISOString();o.bookingAttempt=attempt;
  return {payload,attempt,shop:{id:shop.id,postExSecret:shop.postExSecret}};
 },{id:shopId});
 let tracking=null;
 try{tracking=await courierAdapter("PostEx",env).book(reserve.shop,reserve.payload);}catch{}
 return transaction(env.DB,true,d=>{
  const o=d.stores.find(s=>s.id===shopId)?.orders.find(o=>o.id===orderId);
  if(!o||o.bookingAttempt!==reserve.attempt||o.booking!=="Sending")fail("Booking needs manual reconciliation.",409);
  o.booking=tracking?"Booked":"Review";o.tracking=tracking||"";
  return {booking:o.booking,tracking:o.tracking};
 },{id:shopId});
}
async function syncPostExTracking(env,shopId,orderId){
 const snap=await readWorkspace(env.DB,{id:shopId,tenantOnly:true}),shop=snap?.data.stores.find(s=>s.id===shopId),o=shop?.orders?.find(x=>x.id===orderId);
 if(!active(shop)||!o||!trackingSupported(o.courier)||o.booking!=="Booked"||!o.tracking)fail("Booked shipment unavailable.",409);
 let result;
 try{result=await courierAdapter(o.courier,env).track(shop,o.tracking);}
 catch{result={status:"",error:"Tracking lookup unavailable"};}
 return transaction(env.DB,true,d=>{const current=d.stores.find(s=>s.id===shopId)?.orders?.find(x=>x.id===orderId);if(!current||current.courier!==o.courier||current.tracking!==o.tracking||current.booking!=="Booked")fail("Shipment changed.",409);current.courierCheckedAt=new Date().toISOString();if(result.status)current.courierStatus=result.status;current.courierTrackingError=result.error||"";return {status:current.courierStatus||"",checkedAt:current.courierCheckedAt,error:current.courierTrackingError};},{id:shopId});
}
async function runAffiliateTestTransfer(env,shopId,orderId,automatic=false,session=null){
 const selector={id:shopId};const reserved=await transaction(env.DB,true,d=>{const s=d.stores.find(x=>x.id===shopId);if(!active(s))return null;if(session)authorized(d,session);return reserveTestTransfer(s,env,orderId,automatic);},selector);if(!reserved)return null;
 const result=await executeTestTransfer(env,reserved);return transaction(env.DB,true,d=>finishTestTransfer(d.stores.find(x=>x.id===shopId),reserved,result),selector);
}
function channelStoreUrl(shop,env){const addon=shop.domainAddon,host=addon&&domainEntitled(shop,env.CUSTOM_DOMAIN_SELF_SERVICE==="true")?(addon.domain?.status==="Active"?addon.domain.hostname:addon.previousActive?.hostname||""):"";return host?"https://"+host+"/":new URL("/?store="+encodeURIComponent(shop.slug),env.PAGES_ORIGIN).href;}
async function otherOrderConnections(env,shop){const [tiktok,daraz,ebay]=await Promise.all([marketplaceConnectionRevision(env,shop,"tiktok"),marketplaceConnectionRevision(env,shop,"daraz"),ebayOrderConnectionRevision(env,shop)]);return {tiktok,daraz,ebay};}
async function runCommerceMaintenance(env){
 const db=env.DB;
 await ensureSchema(db,"commerce_maintenance_cursor",()=>db.prepare("CREATE TABLE IF NOT EXISTS commerce_maintenance_cursor(id INTEGER PRIMARY KEY CHECK(id=1),store_id INTEGER NOT NULL)").run());
 const cursor=await db.prepare("SELECT store_id FROM commerce_maintenance_cursor WHERE id=1").first();
 const summary=await readWorkspace(db,{summaryOnly:true});if(!summary)return;
 const next=nextMaintenanceStore(summary.data.stores,cursor?.store_id||0);if(!next)return;
 await db.prepare("INSERT INTO commerce_maintenance_cursor(id,store_id) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET store_id=excluded.store_id").bind(next.id).run();
 const lease=await acquireTenantOperation(db,next.id,"commerce",{skip:true});if(!lease)return;try{
 const snap=await readWorkspace(db,{id:next.id,tenantOnly:true}),shop=snap?.data.stores.find(s=>s.id===next.id);if(!active(shop))return;
 try{if(nextScheduledReport(shop))await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(s&&active(s))generateScheduledReport(s);},{id:shop.id});}catch(e){console.error("Scheduled report",e.message);}
 try{await queueWorkflows(env,shop);}catch{}
 try{await runAdSpend(env,shop);}catch{}
 let channelTask="";try{await ensureSchema(db,"channel_maintenance_cursor",()=>db.prepare("CREATE TABLE IF NOT EXISTS channel_maintenance_cursor(store_id INTEGER PRIMARY KEY,task TEXT NOT NULL)").run());const prior=await db.prepare("SELECT task FROM channel_maintenance_cursor WHERE store_id=?").bind(shop.id).first();channelTask=nextChannelMaintenance(shop,prior?.task);if(channelTask)await db.prepare("INSERT INTO channel_maintenance_cursor VALUES(?,?) ON CONFLICT(store_id) DO UPDATE SET task=excluded.task").bind(shop.id,channelTask).run();}catch{channelTask="";}
 if(channelTask==="nativeBilling"){try{const candidate=nextNative(shop);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveNative(s,candidate):null;},{id:shop.id});if(attempt){let result=null;try{if(attempt.kind==="safepay"&&sandboxAvailable(env)){const p=shop.sandboxPayments.find(x=>x.id===attempt.id),provider=shop.paymentProviders?.find(x=>x.id===p.providerId&&x.environment==="sandbox");if(provider){const c=await openPaymentCredentials(shop,provider,env);result=safepayFeeObservation(p,await paymentAdapter(provider,c).fetchStatus(p.transactionId),c.apiKey);}}else if(attempt.kind==="postex"){const o=shop.orders.find(x=>x.id===attempt.id);result=await readPostexFees(await openToken(env,shop),shop,o);}}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s))finishNative(s,attempt,result);},{id:shop.id});}}}catch{}}
 if(channelTask==="billingRead"){try{const candidate=nextBillingRead(shop);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveBillingRead(s,candidate):null;},{id:shop.id});if(attempt){let rows=null;try{const a=shop.billingFeeds.accounts.find(x=>x.id===attempt.id);if(a)rows=await readBilling(await billingCredentials(env,shop,a),a,attempt);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s))finishBillingRead(s,attempt,rows);},{id:shop.id});}}}catch{}}
 if(channelTask==="bankRead"){try{const candidate=nextBankRead(shop);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveBankRead(s,candidate):null;},{id:shop.id});if(attempt){let result=null;try{const account=shop.bankIntegration.accounts.find(x=>x.id===attempt.id&&x.revision===attempt.revision);if(account)result=await readBankCredits(await bankCredentials(env,shop,account),attempt);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s))finishBankRead(s,attempt,result);},{id:shop.id});}}}catch{}}
 if(channelTask==="courierFulfillment"){try{const connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok"),ebay:await ebayOrderConnectionRevision(env,shop)},environment=await ebayConnectionMode(env,shop)||"sandbox",candidate=nextCourierFulfillment(shop);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveCourierFulfillment(s,candidate,connections,environment):null;},{id:shop.id});if(attempt){let result=null;try{result=await courierAdapter(attempt.courier,env).track(shop,attempt.tracking);}catch{}const current={...connections,[attempt.channel]:attempt.channel==="ebay"?await ebayOrderConnectionRevision(env,shop):await marketplaceConnectionRevision(env,shop,attempt.channel)};await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishCourierFulfillment(s,attempt,result,current,environment);recordOperationExecution(s,attempt.channel,"courier observation",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="supplierApi"){try{const candidate=nextSupplierOrder(shop);if(candidate){const connection=await supplierRevision(env,shop,candidate.supplierId);const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveSupplierOrder(s,candidate,candidate.api.connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await supplierRevision(env,s,attempt.supplierId)===attempt.api.connection&&supplierOrderValid(s,attempt);};if(connection===attempt.api.connection&&await guard())result=await submitSupplierOrder(await supplierCredentials(env,shop,attempt.supplierId,connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s))finishSupplierOrder(s,attempt,result);},{id:shop.id});}}}catch{}}
 if(channelTask==="replenishment"){try{await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?runReplenishment(s):null;},{id:shop.id});}catch{}}
 if(channelTask==="darazWrites"){try{const connection=await marketplaceConnectionRevision(env,shop,"daraz"),candidate=nextDaraz(shop,connection);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveDaraz(s,candidate,connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await marketplaceConnectionRevision(env,s,"daraz")===connection&&darazValid(s,attempt,connection);};if(await guard())result=await executeDaraz(await providerReadCredentials(env,shop,"daraz",connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishDaraz(s,attempt,result);recordOperationExecution(s,"daraz","write",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="metaCatalog"){try{const connection=await metaCatalogConnectionRevision(env,shop),candidate=nextMetaCatalog(shop,connection,channelStoreUrl(shop,env));if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveMetaCatalog(s,candidate,connection,channelStoreUrl(s,env)):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await metaCatalogConnectionRevision(env,s)===connection&&metaCatalogValid(s,attempt,connection,channelStoreUrl(s,env));};if(await guard())result=await submitManagedMetaCatalog(env,shop,attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishMetaCatalog(s,attempt,result);recordOperationExecution(s,"meta","catalog",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="ebayStock"){try{const connection=await ebayOrderConnectionRevision(env,shop),candidate=nextEbayStock(shop,connection);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveEbayStock(s,candidate,connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await ebayOrderConnectionRevision(env,s)===connection&&ebayStockValid(s,attempt,connection);};if(await guard())result=await executeEbayStock(await ebayOrderCredentials(env,shop,connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishEbayStock(s,attempt,result);recordOperationExecution(s,"ebay","stock",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="pricePolicy"){try{const connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok"),ebay:await ebayOrderConnectionRevision(env,shop),daraz:await marketplaceConnectionRevision(env,shop,"daraz")},candidate=nextPricePolicy(shop,connections);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reservePricePolicy(s,candidate,connections):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const current=async s=>attempt.channel==="ebay"?ebayOrderConnectionRevision(env,s):marketplaceConnectionRevision(env,s,attempt.channel);const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await current(s)===attempt.connection&&pricePolicyValid(s,attempt,attempt.connection);};if(await guard())result=await executePricePolicy(attempt.channel==="ebay"?await ebayOrderCredentials(env,shop,attempt.connection):await providerReadCredentials(env,shop,attempt.channel,attempt.connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishPricePolicy(s,attempt,result);recordOperationExecution(s,attempt.channel,"price",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="listingCreate"){try{const connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok"),daraz:await marketplaceConnectionRevision(env,shop,"daraz"),ebay:await ebayOrderConnectionRevision(env,shop)},candidate=nextListingCreate(shop,connections);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveListingCreate(s,candidate,connections):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&(attempt.channel==="ebay"?await ebayOrderConnectionRevision(env,s):await marketplaceConnectionRevision(env,s,attempt.channel))===attempt.connection&&listingCreateValid(s,attempt,attempt.connection);};if(await guard())result=await executeListingCreate(attempt.channel==="ebay"?await ebayOrderCredentials(env,shop,attempt.connection):await providerReadCredentials(env,shop,attempt.channel,attempt.connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishListingCreate(s,attempt,result);recordOperationExecution(s,attempt.channel,"listing",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="ebayWrites"){try{const connection=await ebayOrderConnectionRevision(env,shop),candidate=nextEbayWrite(shop,connection);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveEbayWrite(s,candidate,connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await ebayOrderConnectionRevision(env,s)===connection&&ebayWriteValid(s,attempt,connection);};if(await guard())result=await executeEbayWrite(await ebayOrderCredentials(env,shop,connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishEbayWrite(s,attempt,result);recordOperationExecution(s,"ebay","write",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="accountEnumeration"){try{await initEnumeration(db);const candidates=[];for(const ch of ["amazon","tiktok"]){if(!marketplaceFinanceAllowed(snap.data,shop,ch))continue;const cfg=shop.accountPayoutObservations?.[ch],policy=shop.accountPayoutPolicies?.[ch];if(!policy?.enabled||cfg?.status!=="Observed"||cfg.connection!==policy.connection||await marketplaceConnectionRevision(env,shop,ch)!==cfg.connection)continue;for(const p of cfg.rows||[])if(p.paid)candidates.push({ch,p,cfg});}if(candidates.length){await db.prepare("CREATE TABLE IF NOT EXISTS account_enum_scheduler(store_id INTEGER PRIMARY KEY,cursor TEXT NOT NULL)").run();candidates.sort((a,b)=>(a.ch+":"+a.p.id).localeCompare(b.ch+":"+b.p.id));const prior=await db.prepare("SELECT cursor FROM account_enum_scheduler WHERE store_id=?").bind(shop.id).first();let index=candidates.findIndex(x=>(x.ch+":"+x.p.id).localeCompare(prior?.cursor||"")>0);if(index<0)index=0;let cursor="";for(let i=0;i<Math.min(10,candidates.length);i++){const {ch,p,cfg}=candidates[(index+i)%candidates.length];cursor=ch+":"+p.id;const old=await enumerationRun(db,shop,ch,p);if(old?.fingerprint===enumerationFingerprint(p,cfg)&&old.connection===cfg.connection&&old.status!=="Running")continue;await accountEnumerationStep(env,shop,ch,p,cfg);break;}await db.prepare("INSERT INTO account_enum_scheduler VALUES(?,?) ON CONFLICT(store_id) DO UPDATE SET cursor=excluded.cursor").bind(shop.id,cursor).run();}}catch{}}
 if(channelTask==="accountPayout"){try{const connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok")},candidate=nextAccountPayoutSync(shop,regionalFinanceConnections(snap.data,shop,connections));if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveAccountPayoutSync(s,candidate,regionalFinanceConnections(d,s,connections)):null;},{id:shop.id});if(attempt){let result=null;try{result=await fetchAccountPayoutPage(env,shop,attempt);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s))finishAccountPayoutSync(s,attempt,result);},{id:shop.id});}}}catch{}}
 if(channelTask==="ebayPayout"){try{const connection=await ebayConnectionMode(env,shop)==="production"?await ebayOrderConnectionRevision(env,shop):null,candidate=marketplaceFinanceAllowed(snap.data,shop,"ebay")?nextEbayPayout(shop,connection):null;if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)&&marketplaceFinanceAllowed(d,s,"ebay")?reserveEbayPayout(s,candidate,connection):null;},{id:shop.id});if(attempt){let result=null;try{const out=await readEbayPayout(await ebayOrderCredentials(env,shop,connection),attempt);if(await ebayOrderConnectionRevision(env,shop)===connection)result=out;}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishEbayPayout(s,attempt,result);recordOperationExecution(s,"ebay","payout",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="finance"){try{const connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok"),daraz:await marketplaceConnectionRevision(env,shop,"daraz"),ebay:await ebayConnectionMode(env,shop)==="production"?await ebayOrderConnectionRevision(env,shop):null},candidate=nextFinanceSync(shop,regionalFinanceConnections(snap.data,shop,connections));if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveFinanceSync(s,candidate,regionalFinanceConnections(d,s,connections)):null;},{id:shop.id});if(attempt){let result=null;try{const credentials=attempt.channel==="ebay"?await ebayOrderCredentials(env,shop,attempt.connection):await providerReadCredentials(env,shop,attempt.channel,attempt.connection),out=await executeFinanceSync(credentials,attempt);if((attempt.channel==="ebay"?await ebayOrderConnectionRevision(env,shop):await marketplaceConnectionRevision(env,shop,attempt.channel))===attempt.connection)result=out;}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishFinanceSync(s,attempt,result);recordOperationExecution(s,attempt.channel,"finance",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="details"){try{const connections=await otherOrderConnections(env,shop),candidate=detailCandidate(shop,connections);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveDetail(s,candidate,connections):null;},{id:shop.id});if(attempt){let result=null;try{const credentials=attempt.channel==="ebay"?await ebayOrderCredentials(env,shop,attempt.connection):await providerReadCredentials(env,shop,attempt.channel,attempt.connection);const out=await readOrderDetail(attempt.channel,credentials,attempt.order);if((await otherOrderConnections(env,shop))[attempt.channel]===attempt.connection)result=out;}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishDetail(s,attempt,result);recordOperationExecution(s,attempt.channel,"order detail",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="tiktokWrites"){try{const connection=await marketplaceConnectionRevision(env,shop,"tiktok"),candidate=nextTikTokWrite(shop,connection);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveTikTokWrite(s,candidate,connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await marketplaceConnectionRevision(env,s,"tiktok")===connection&&tiktokWriteValid(s,attempt,connection);};if(await guard())result=await executeTikTokWrite(await providerReadCredentials(env,shop,"tiktok",connection),attempt,guard);}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishTikTokWrite(s,attempt,result);recordOperationExecution(s,"tiktok","write",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="otherOrders"){try{const connections=await otherOrderConnections(env,shop),candidate=nextOtherOrderSync(shop,connections);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveOtherOrderSync(s,candidate,connections):null;},{id:shop.id});if(attempt){let result=null;try{const credentials=attempt.channel==="ebay"?await ebayOrderCredentials(env,shop,attempt.connection):await providerReadCredentials(env,shop,attempt.channel,attempt.connection),out=await readOtherOrders(attempt.channel,credentials,attempt.window);if((await otherOrderConnections(env,shop))[attempt.channel]===attempt.connection)result=out;}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishOtherOrderSync(s,attempt,result);recordOperationExecution(s,attempt.channel,"order sync",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="amazonWrites"){try{const connection=await marketplaceConnectionRevision(env,shop,"amazon"),job=nextAmazonWrite(shop,connection),decrease=job?null:nextDecrease(shop,connection);if(job||decrease){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?job?reserveAmazonWrite(s,job,connection):reserveDecrease(s,decrease,connection):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);return active(s)&&await marketplaceConnectionRevision(env,s,"amazon")===connection&&(job?amazonWriteStillValid(s,attempt):decreaseStillValid(s,attempt));};if(await guard()){const credentials=await amazonCredentials(env,shop,connection);result=job?await performAmazonWrite(credentials,attempt,fetch,guard):await writeDecrease(credentials,attempt,fetch,guard);}}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){if(job)finishAmazonWrite(s,attempt,result);else finishDecrease(s,attempt,result);recordOperationExecution(s,"amazon",job?"write":"stock",attempt,result);}},{id:shop.id});}}}catch{}}
 if(channelTask==="amazonOrders"){try{const connection=await marketplaceConnectionRevision(env,shop,"amazon"),candidate=nextOrderSync(shop,connection);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveOrderSync(s,candidate,connection):null;},{id:shop.id});if(attempt){let result=null;try{const x=await readAmazonOrders(env,shop,{action:"incremental",...attempt.window},connection);if(await marketplaceConnectionRevision(env,shop,"amazon")===connection)result=x;}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishOrderSync(s,attempt,result);recordOperationExecution(s,"amazon","order sync",attempt,{status:result?"Response received":"Review",error:!result});}},{id:shop.id});}}}catch{}}
 if(channelTask==="googleCatalog"){try{const connection=await googleMerchantConnectionRevision(env,shop),url=channelStoreUrl(shop,env),candidate=nextCatalogSync(shop,connection,url);if(candidate){const attempt=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?reserveCatalogSync(s,candidate,connection,channelStoreUrl(s,env)):null;},{id:shop.id});if(attempt){let result={status:"Review"};try{const latest=await readWorkspace(db,{id:shop.id}),s=latest?.data.stores.find(x=>x.id===shop.id);if(active(s)&&s.googleCatalogSync?.enabled&&s.googleCatalogSync.revision===attempt.revision&&s.googleCatalogSync.connection===connection&&await googleMerchantConnectionRevision(env,s)===connection){const row=s.products?.find(p=>p.id===attempt.productId);if(attempt.kind==="remove"){const guard=async()=>{const latest=await readWorkspace(db,{id:shop.id}),current=latest?.data.stores.find(x=>x.id===shop.id);return active(current)&&await googleMerchantConnectionRevision(env,current)===connection&&catalogRemovalValid(current,attempt,connection);};if(await guard())result=await removeManagedMerchantInput(env,s,attempt,guard);}else if(row&&JSON.stringify(scheduledChannelFeed([row],channelStoreUrl(s,env)).rows[0])===attempt.hash){const out=await googleMerchantAction(env,s,"POST",{ids:[attempt.productId],confirm:true},channelStoreUrl(s,env),connection);result=out.results?.[0]||result;}}}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(active(s)){finishCatalogSync(s,attempt,result);recordOperationExecution(s,"google","catalog",attempt,result);}},{id:shop.id});}}}catch{}}
 const candidate=channelTask==="observations"?nextAutoMapping(shop):null;if(candidate){try{const reserved=await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);return active(s)?markAutoAttempt(s,candidate):null;},{id:shop.id});if(reserved){let result=null,status="Check failed";try{const revision=await marketplaceConnectionRevision(env,shop,reserved.channel);if(!revision||revision!==reserved.connectionRevision)status="Reconnect mapping";else{result=await readMarketplaceAction(env,shop,"POST",{channel:reserved.channel,listingId:reserved.listingId});if(await marketplaceConnectionRevision(env,shop,reserved.channel)!==revision){result=null;status="Reconnect mapping";}}}catch{}await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===shop.id);if(!active(s))return;if(result){try{recordObservation(s,reserved,reserved.connectionRevision,result);status="Observed";}catch{status="Check needs review";}}finishAutoAttempt(s,reserved,status);recordOperationExecution(s,reserved.channel,"inventory observation",reserved,{status,error:status!=="Observed"});},{id:shop.id});}}catch{}}
 if((shop.marketRules||[]).some(r=>r.rateMode==="automatic"&&r.displayCurrency!=="PKR"&&(!r.rateCheckedAt||Date.now()-Date.parse(r.rateCheckedAt)>12*3600000))){try{const rates=await fetchReferenceRates();await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===next.id);if(active(s))applyReferenceRates(s,rates);},{id:next.id});}catch{}}
 if(sandboxAvailable(env))for(const p of pendingPaymentChecks(shop)){
  let diagnostic={},verificationError="",evidence,provider,credentials;
  try{provider=shop.paymentProviders?.find(x=>x.id===p.providerId&&x.environment==="sandbox");if(!provider)throw Error("Provider unavailable.");credentials=await openPaymentCredentials(shop,provider,env);const adapter=paymentAdapter(provider,credentials);evidence=await adapter.fetchStatus(p.transactionId);diagnostic=adapter.diagnostics(p,evidence);adapter.verifyCapture(p,evidence);}
  catch{verificationError="Provider verification needs review";}
  await transaction(db,true,d=>{const s=d.stores.find(x=>x.id===next.id),current=s?.sandboxPayments?.find(x=>x.id===p.id&&x.transactionId===p.transactionId);if(!active(s)||!current||current.status!=="pending")return;current.lastAutoCheckAt=new Date().toISOString();current.lastAutoDiagnostic={...diagnostic,verificationError};if(!verificationError&&evidence)finishSandboxPayment(s,d,current,provider,evidence,customerCheckout,(s,input)=>{if(input.redeemPoints)reconcileGrowth(s);},undefined,credentials.apiKey);},{id:next.id});
 }
 // Existing opt-in booking remains live for non-sandbox eligible orders only.
 const order=(shop.orders||[]).find(o=>eligibleAutoBooking(shop,o));
 if(order)try{await bookPostEx(env,shop.id,order.id);}catch{}
 for(const o of courierTrackingChecks(shop))try{await syncPostExTracking(env,shop.id,o.id);}catch{}
 if(sandboxAvailable(env)&&shop.growth?.payoutProvider?.automatic&&shop.growth?.commissions?.some(c=>c.status==="Approved"&&!c.testPayout))try{await runAffiliateTestTransfer(env,shop.id,undefined,true);}catch{}
 }finally{await releaseTenantOperation(db,lease);}
}
// Short-lived ECDH keys. Keep the private half server-side. Only the first
// matching request can consume a challenge, including across Worker isolates.
const loginCurve={name:"ECDH",namedCurve:"P-256"};
const loginBytes=text=>new TextEncoder().encode(text);
const loginEncode=value=>btoa(String.fromCharCode(...new Uint8Array(value)));
const loginDecode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
async function loginKey(privateKey,peer,id){
  const publicKey=await crypto.subtle.importKey("raw",loginDecode(peer),loginCurve,false,[]);
  const shared=await crypto.subtle.deriveBits({name:"ECDH",public:publicKey},privateKey,256);
  const material=await crypto.subtle.importKey("raw",shared,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:loginBytes(id),info:loginBytes("Buildzy login v1")},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function protectedLogin(request,env,origin,issue){
  const db=env.DB,ip=request.headers.get("CF-Connecting-IP")||"unknown";
  if(!env.FIREBASE_API_KEY||!env.FIREBASE_PROJECT_ID)fail("Login unavailable.",503);
  if(request.headers.get("X-NW-Request")!=="portal")fail("Invalid login request.",403);
  const data=await readBody(request,8192);
  if(!data||typeof data!=="object"||Array.isArray(data)||Object.hasOwn(data,"password"))fail("Invalid login request.",400);
  await throttle(db,"protected-login:"+(issue?"key:":"use:")+ip,40);
  await ensureSchema(db,"login-envelope-v1",()=>db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS login_envelopes(id TEXT PRIMARY KEY, secret TEXT NOT NULL, origin TEXT NOT NULL, expires INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS login_envelopes_expiry ON login_envelopes(expires)")
  ]));
  if(issue){
    if(Object.keys(data).length)fail("Invalid login request.",400);
    const pair=await crypto.subtle.generateKey(loginCurve,true,["deriveBits"]);
    const id=crypto.randomUUID(),expires=Date.now()+60000;
    const secret=loginEncode(await crypto.subtle.exportKey("pkcs8",pair.privateKey));
    await db.batch([
      db.prepare("DELETE FROM login_envelopes WHERE expires<=?").bind(Date.now()),
      db.prepare("INSERT INTO login_envelopes(id,secret,origin,expires) VALUES(?,?,?,?)").bind(id,secret,origin,expires)
    ]);
    return {id,publicKey:loginEncode(await crypto.subtle.exportKey("raw",pair.publicKey))};
  }
  const {id,publicKey,iv,ciphertext}=data;
  if(Object.keys(data).length!==4||![id,publicKey,iv,ciphertext].every(v=>typeof v==="string"&&v.length>0)||
    id.length!==36||publicKey.length!==88||iv.length!==16)fail("Invalid login request.",400);
  const row=await db.prepare("DELETE FROM login_envelopes WHERE id=? AND origin=? AND expires>? RETURNING secret").bind(id,origin,Date.now()).first();
  if(!row)fail("Login expired. Try again.",400);
  let key,credentials;
  try{
    const privateKey=await crypto.subtle.importKey("pkcs8",loginDecode(row.secret),loginCurve,false,["deriveBits"]);
    key=await loginKey(privateKey,publicKey,id);
    const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv:loginDecode(iv),additionalData:loginBytes("request:"+id)},key,loginDecode(ciphertext));
    credentials=JSON.parse(new TextDecoder().decode(plain));
  }catch{fail("Invalid login request.",400);}
  const {email,password}=credentials||{};
  if(typeof email!=="string"||!email.trim()||email.length>320||typeof password!=="string"||!password||password.length>4096)fail("Invalid login request.",400);
  let result;
  try{
    const response=await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key="+encodeURIComponent(env.FIREBASE_API_KEY),{
      method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({email:email.trim(),password,returnSecureToken:true}),signal:AbortSignal.timeout(18000)
    });
    const value=await response.json();
    if(!response.ok||typeof value?.idToken!=="string"||!value.idToken){
      result={error:response.status===429||String(value?.error?.message).startsWith("TOO_MANY_ATTEMPTS")?"rate":response.status>=500?"unavailable":"invalid"};
    }else result={idToken:value.idToken,localId:value.localId};
  }catch{fail("Login provider unavailable.",503);}
  const nonce=crypto.getRandomValues(new Uint8Array(12));
  const sealed=await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,additionalData:loginBytes("response:"+id)},key,loginBytes(JSON.stringify(result)));
  return {iv:loginEncode(nonce),ciphertext:loginEncode(sealed)};
}
async function dispatch(request, env, data, selector=null, validatedSession=undefined, editSnapshot=null) {
  const db = env.DB;
  const url = new URL(request.url), path = url.pathname, method = request.method;
  const webhookRequest=method==="POST"&&/^\/api\/stores\/[a-z0-9-]+\/payment-webhook$/.test(path);
  if(webhookRequest&&Number(request.headers.get("Content-Length"))>65536)fail("Request too large.",413);
  const webhookRaw=webhookRequest?await request.clone().text():null;
  const b = method === "GET" ? {} : await readBody(request,  ["/api/admin/platform-support","/api/owner/platform-support"].includes(path) ? 280_000 : /^\/api\/stores\/[^/]+\/support$/.test(path) ? 220_000 : path==="/api/admin/workspace-help" ? 840_000 : path.startsWith("/api/admin/") ? maxBodyBytes : 64 * 1024);
  const api = path.slice(4);
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer /, "");
  if(method==="POST"&&["/auth/admin/login","/auth/owner/login"].includes(api)&&Object.hasOwn(b||{},"password"))
    fail("Use protected login.",401);
  const primaryAuth=method==="POST"&&["/auth/admin/login","/auth/owner/login","/auth/owner/google","/auth/admin/mfa","/auth/owner/mfa","/auth/signup"].includes(api);
  const session = primaryAuth||api==="/auth/owner/google"&&method==="GET"?null:validatedSession!==undefined?validatedSession:await readSession(db, token);
  const state = data;
  if(api==="/auth/password-reset-complete"&&method==="POST"){
    resetInput(b);
    await throttle(db,"password-reset-complete",120);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(b.code))),x=>x.toString(16).padStart(2,"0")).join("");
    await throttle(db,"password-reset-code:"+digest,10);
    return portalPasswordReset(env,state,b);
  }
  const login=async(role,store,version)=>{if(role==="admin")await assertTenantAvailable(db,store);const trusted=await trustedLogin(env,role,store,version,b.trustedDevice);if(trusted){const result=await createSession(db,role,store,version);await stampSession(db,result.token,trusted.actor,trusted.revision);await bindTrustedSession(db,result.token,trusted.digest);await audit(db,role,store,version,"Trusted device login","Success",env,request);return result;}const challenge=await loginChallenge(env,role,store,version);if(challenge)return challenge;const result=await createSession(db,role,store,version);await audit(db,role,store,version,"Login","Success",env,request);return result;};
  if(method==="POST"&&["/auth/admin/mfa","/auth/owner/mfa"].includes(api)){const role=api.includes("/admin/")?"admin":"executive";await throttle(db,"portal-mfa:"+role,120);const validate=async ch=>{let version=ch.session_version;if(role==="admin"){await assertTenantAvailable(db,ch.store_id);const shop=state.stores.find(x=>x.id===ch.store_id);if(staffIdFromVersion(version)){if(!shop||!active(shop)||!staffPrincipal(shop,{role:"admin",store_id:ch.store_id,session_version:version}))fail("Staff access changed.",401);}else{if(!shop||shop.status!=="Active"||["Suspended","Deleted"].includes(shop.adminAccountStatus)||String(shop.sessionVersion)!==version)fail("Store access changed.",401);version=shop.sessionVersion;}}else if(!executiveEmails(state,state.executive.email).includes(version))fail("Executive access changed.",401);return version;};if(b.enrollment===true)return completeRequiredEnrollment(env,role,b.challenge,b.code,validate);const ch=await verifyChallenge(env,role,b.challenge,b.code),version=await validate(ch);const result=await createSession(db,role,ch.store_id,version);await stampSession(db,result.token,ch.actor,ch.revision);await audit(db,role,ch.store_id,version,"2FA login","Success",env,request);if(b.remember===true&&/^\d{6}$/.test(b.code)){const device=await createTrustedDevice(env,ch,auditDevice(request.headers.get("User-Agent")||""));if(device)result.trustedDevice=device;}return result;}
  const txn = (write, fn, initial=null) => write ? transaction(db, true, fn, selector, initial) : fn(state);
  const selfService=env.CUSTOM_DOMAIN_SELF_SERVICE==="true";
  const publicApi = publicRequest(txn);
  if(api==="/domain-route"&&method==="GET"){
    const host=url.searchParams.get("host")||"",slug=url.searchParams.get("store")||"";
    const region=host?regionalHostRoute(state,host,selfService):null;
    const shop=region?.shop||(host?state.stores.find(s=>domainEntitled(s,selfService)&&(s.domainAddon?.domain?.hostname===host&&s.domainAddon.domain.status==="Active"||s.domainAddon?.previousActive?.hostname===host||(s.domainAddon?.retiredDomains||[]).some(r=>r.hostname===host&&r.redirect===true))):slug?bySlug(state,slug):null);
    if(!shop||!active(shop))return null;
    const addon=shop.domainAddon,primary=addon&&domainEntitled(shop,selfService)?(addon.domain?.status==="Active"?addon.domain.hostname:addon.previousActive?.hostname||""):"";
    const requestedMarket=url.searchParams.get("market")||"",destination=region?.hostname||(!host&&regionalDestinationHost(state,shop,requestedMarket,selfService))||primary;
    const market=region?.country||(!host&&destination!==primary?requestedMarket:null);
    return {slug:shop.slug,primary:domainRoutingReady(env)?destination:"",market,redirect:!!host&&host!==destination,authEnvironment:env.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"?"dev":env.PAGES_ORIGIN==="https://storeengine-qa-web.pages.dev"?"qa":"production"};
  }
  if(api==="/registration-markets"&&method==="GET")return registrationMarkets(state);
  if (api === "/directory" && method === "GET") return publicApi("/directory", "GET");
  // DEV and QA Firebase accept Google credentials only for their own OAuth audiences.
  // Imported workspace Google settings must not override that environment binding.
  const portalGoogleClientId = ((env.PAGES_ORIGIN === "https://storeengine-dev-web.pages.dev" && env.FIREBASE_PROJECT_ID === "buildzy-dev") || (env.PAGES_ORIGIN === "https://storeengine-qa-web.pages.dev" && env.FIREBASE_PROJECT_ID === "buildzy-qa")) ? env.GOOGLE_CLIENT_ID || "" : state.googleClientId || env.GOOGLE_CLIENT_ID || "";
  if (api === "/auth/owner/google" && method === "GET")
    return { clientId: portalGoogleClientId, authOrigin:env.PAGES_ORIGIN||"",firebaseApiKey:env.FIREBASE_API_KEY||"" };
  if (api === "/auth/owner/google" && method === "POST") {
    await throttle(db, "executive-google", 40);
    const clientId = portalGoogleClientId;
    if (!clientId || typeof b.credential !== "string") fail("Executive Google sign-in is unavailable.", 401);
    let email;
    try { email = (await googleEmail(b.credential, clientId, true)).toLowerCase(); }
    catch { fail("Google sign-in could not be verified.", 401); }
    if (!state.executive || !executiveEmails(state, state.executive.email).includes(email))
      fail("This Google account has no Executive access.", 403);
    return login("executive",null,email);
  }
  if (api === "/auth/owner/login" && method === "POST") {
    await throttle(db, "executive-login", 20);
    const user = await verifiedFirebaseUser(env, b.firebaseIdToken);
    const account = [state.executive, ...(state.executives || [])].find((x) => x?.email === user.email);
    if (!account||["Suspended","Deleted"].includes(account.status))
      fail("Check the executive email and password.", 401);
    if (!user.verified) fail("Verify your Firebase email address before signing in.", 403);
    return login("executive",null,user.email);
  }
  if (api === "/auth/owner/logout" && method === "POST") {
    if(session?.role==="executive"){await recordActivity(db,"executive",0,session.session_version,"Logout");await audit(db,session.role,session.store_id,session.session_version,"Logout","Success",env,request);}await deleteSession(db, token);
    return;
  }
  if (api.startsWith("/owner/")) {
    if (session?.role !== "executive" || session.expires_at <= Date.now() || !executiveEmails(state,state.executive.email).includes(session.session_version))
      fail("Executive login required.", 401);
    const permittedExecutive=key=>executiveAllowed(state,session.session_version,key);
    const requireExecutive=key=>{if(!permittedExecutive(key))fail("Executive permission required: "+key+".",403);};
    if(api==="/owner/auth-email"&&["GET","PUT"].includes(method)){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Email management requires a live connection.",409);
      await throttle(db,"owner-auth-email",20);
      return authEmailSettings(env,method,b);
    }
    if(api==="/owner/access"&&method==="GET")return executiveAccess(state,session.session_version);
    if(api==="/owner/executive-permissions"&&method==="PUT"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(b.confirm!==true)fail("Confirm the permission changes.",400);
      return txn(true,d=>setExecutiveGrants(d,session.session_version,b.email,b.permissions));
    }
    if(api==="/owner/activity-history"&&method==="GET"){requireExecutive("activity.read");const result=await activityHistory(db,url.searchParams);return {...result,rows:result.rows.map(r=>{const s=state.stores.find(x=>x.id===r.storeId),staff=s?.staffAccess?.staff?.find(x=>x.id===r.actor),customer=s?.customerAccounts?.find(x=>x.uid===r.actor);return {...r,actor:r.role==="admin"?s?.email||r.actor:r.role==="staff"?staff?.email||r.actor:r.role==="customer"?customer?.email||r.actor:r.actor,storeName:s?.name||null};})};}
    if(api==="/owner/presence"&&method==="GET"){await extraPresence(db,"executive",0,session.session_version,await tokenHash(token));if(url.searchParams.get("heartbeat")==="1"||!permittedExecutive("activity.read"))return {executives:[],admins:[],staff:[],customers:[]};return presenceDirectory(db,state);}
    if(api==="/owner/admin-status"&&method==="PUT"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(!Number.isSafeInteger(b.storeId)||!["Active","Suspended","Deleted"].includes(b.status)||b.confirm!==true)fail("Confirm account status change.",400);
      return withTenantOperation(db,b.storeId,"executive",()=>txn(true,d=>{const shop=d.stores.find(s=>s.id===b.storeId);if(!shop)fail("Store unavailable.",404);if(shop.adminAccountStatus==="Deleted")fail("Deleted account requires ownership recovery.",409);shop.adminAccountStatus=b.status;shop.sessionVersion++;return {status:b.status};}));
    }
    if(api==="/owner/staff-status"&&method==="PUT"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(!Number.isSafeInteger(b.storeId)||!["Suspend","Activate","Revoke","Delete"].includes(b.action)||b.confirm!==true)fail("Confirm a valid staff operation.",400);
      return withTenantOperation(db,b.storeId,"executive",()=>txn(true,d=>{const shop=d.stores.find(s=>s.id===b.storeId);if(!shop)fail("Store unavailable.",404);return changeStaffAccess(d,shop,{action:b.action,staffId:b.staffId,revision:b.revision,confirm:true});}));
    }
    if(api==="/owner/package-features"&&["GET","PUT"].includes(method)){
      requireExecutive("plans.manage");
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Package features require a live connection.",409);
      const plans=availablePlanNames(state).filter(isTier);
      await ensurePackagePolicy(db,env);
      if(method==="PUT"){
        await savePackageChanges(db,plans,b.changes??[{plan:b.plan,feature:b.feature,enabled:b.enabled}]);
      }
      const rows=(await db.prepare("SELECT plan,feature,enabled FROM package_feature_policy").all()).results||[];
      return {plans:plans.map(name=>({name,features:packageGrants(rows,name)})),features:packageFeatures};
    }
    if(api==="/owner/ai-provider"&&["GET","POST"].includes(method)){
      requireExecutive("ai.manage");
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("AI provider settings require a live connection.",409);
      if(method==="GET"){
        await throttle(db,"ai-provider-owner-read",30,"Buildzy's AI status refresh limit was reached. Wait up to 60 seconds and refresh.");
      }else{
        await throttle(db,"ai-provider-owner-test",6,"Buildzy allows 6 provider tests per minute. Wait up to 60 seconds and retry. No provider was called.");
      }
      return aiProviderStatus(env,method,b);
    }
    if(api==="/owner/app-marketplace-subscriptions"&&["GET","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);await throttle(db,"marketplace-subscription-owner",20);return marketplaceSubscriptionOwner(env,method,b);}
    if(api==="/owner/app-marketplace-live-payouts"&&["GET","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);await throttle(db,"marketplace-live-payouts",12);return marketplaceLivePayouts(env,method,b,Date.now(),fetch,(id,fn)=>withTenantOperation(env.DB,Number(id),"marketplace-live-payout",fn));}
    if(api==="/owner/app-marketplace-payouts"&&["GET","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);await throttle(db,"marketplace-test-payouts",12);return marketplaceTestPayouts(env,method,b);}
    if(api==="/owner/app-marketplace"&&["GET","POST"].includes(method)){requireExecutive("marketplace.review");await throttle(db,"app-marketplace-owner",60);return marketplaceExecutive(db,method,b);}
    if(api==="/owner/platform-support"&&["GET","POST","PUT"].includes(method)){requireExecutive("support.manage");const id=Number(url.searchParams.get("storeId")||b.storeId||0);if(method==="GET"&&!id)return {stores:state.stores.map(s=>({id:s.id,name:s.name,open:(s.platformSupportTickets||[]).filter(t=>!["Resolved","Closed"].includes(t.status)).length}))};if(!Number.isSafeInteger(id)||id<1)fail("Choose a merchant.");const found=state.stores.find(s=>s.id===id);if(!found)fail("Merchant unavailable.",404);if(method==="GET"){const model=platformSupportModel(found,state,session.session_version);if(url.searchParams.get("referenceOptions")==="1")return model.supportTickets.map(({id,subject,ticketType,status})=>({id,subject,ticketType,status}));return supportAdminView(model,url.searchParams);}await throttle(db,"platform-support-owner:"+id,60);return withTenantOperation(db,id,"executive",()=>txn(true,d=>{const s=d.stores.find(s=>s.id===id);if(!s)fail("Merchant unavailable.",404);const model=platformSupportModel(s,d,session.session_version),result=method==="PUT"?configureSupport(model,b):supportAdminAction(model,b);commitPlatformSupport(s,model);return result;}));}
    if(api==="/owner/tenant-maintenance"&&["GET","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);if(method==="GET")return tenantMaintenanceView(db,state.stores);await throttle(db,"tenant-maintenance:"+session.session_version,12);const reauth=code=>confirmRecoveryOtp(env,session,code);return b.action==="acknowledge"?acknowledgeAbandonedTenantOperation(db,state.stores,session.session_version,b,reauth):changeTenantMaintenance(db,state.stores,session.session_version,b,reauth);}
    if(api==="/owner/sql-archives"&&["GET","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);await throttle(db,"sql-archives:"+session.session_version,12);if(method==="GET")return listSqlArchives(env,url.searchParams);if(b.action==="inspect")return archiveVerificationStatus(env,b.id);return manageSqlArchive(env,b,code=>confirmRecoveryOtp(env,session,code));}
    if(api==="/owner/backups"&&["GET","PUT","POST"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);if(method==="GET")return {...await backupView(env),tenantSchedules:await tenantBackupSchedules(env,state.stores),recoveries:await recoveryHistory(env),transactionalRecoveries:await transactionalHistory(env)};await throttle(db,"workspace-backup:"+session.session_version,8);if(method==="PUT")return b.scope==="tenant"?configureTenantBackup(env,b,state.stores):configureBackups(env,b);if(b.action==="verify")return verifyBackup(env,b.id);if(b.action==="planTransactions")return tenantRecoveryOperation(db,b.action,b,()=>planTransactionalRecovery(env,session.session_version,b.id,readWorkspace,b.mode??"transactions"));if(b.action==="stageTransactions")return tenantRecoveryOperation(db,b.action,b,()=>stageTransactionalRecovery(env,session.session_version,b,readWorkspace,code=>confirmRecoveryOtp(env,session,code)));if(b.action==="transactionProgress")return transactionalProgress(env,session.session_version,b.id);if(b.action==="inspectTransactions")return inspectTransactionalRecovery(env,b.id,readWorkspace);if(b.action==="reconcileTransactions")return tenantRecoveryOperation(db,b.action,b,()=>reconcileTenantRecovery(env,session.session_version,b,readWorkspace));if(b.action==="resumeTransactions")return tenantRecoveryOperation(db,b.action,b,()=>resumeTransactionalRecovery(env,session.session_version,b,readWorkspace,code=>confirmRecoveryOtp(env,session,code)));if(b.action==="cleanupRecoveries"){await confirmRecoveryOtp(env,session,b.code);if(b.confirmation!=="CLEANUP-RECOVERY")fail("Exact cleanup confirmation required.",400);return cleanupRecoveryCandidates(env);}if(["publishTransactions","rollbackTransactions"].includes(b.action)){const operation=b.action==="publishTransactions"?publishTransactionalRecovery:rollbackTransactionalRecovery;return tenantRecoveryOperation(db,b.action,b,()=>operation(env,session.session_version,b,readWorkspace,async(db,snap,data,history,extra=[],guard)=>{if(!guard)fail("Recovery commit guard missing.",409);if(snap.generation){const changed=data.stores.filter((s,i)=>JSON.stringify(s)!==JSON.stringify(snap.data.stores[i]));if(changed.length!==1||data.stores.length!==snap.data.stores.length)fail("Tenant write scope mismatch.",409);const statements=partitionWriteStatements(db,snap.generation,snap.revision,data,splitJson,[changed[0].id]);if(statements.length+extra.length+3>50)fail("Recovery exceeds atomic database statement budget.",413);try{await db.batch([guard.before,...statements,...extra,history,guard.after]);}catch(e){if(/workspace_conflict|recovery_conflict/.test(String(e)))fail("The workspace or recovery changed concurrently.",409);throw e;}}else await writeWorkspace(db,snap.revision,data,[...extra,history,guard.after],[guard.before]);},code=>confirmRecoveryOtp(env,session,code)));}if(b.action==="planRestore")return tenantRecoveryOperation(db,b.action,b,()=>planStoreRecovery(env,session.session_version,b.id,readWorkspace));if(b.action==="restorePresentation")return tenantRecoveryOperation(db,b.action,b,()=>executeStoreRecovery(env,session.session_version,b,readWorkspace,async(db,snap,data)=>snap.generation?writePartition(db,snap,data,splitJson):writeWorkspace(db,snap.revision,data),code=>confirmRecoveryOtp(env,session,code)));if(b.action==="create"&&b.confirm===true)return createBackup(env,readWorkspace,b.scope,b.storeId);fail("Unknown backup action.");}
    if(api==="/owner/security-policy"&&["GET","PUT"].includes(method)){if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);if(method==="GET")return policyView(db);await throttle(db,"security-policy:"+session.session_version,5);return savePolicy(env,session,b);}
    if(api==="/owner/security"&&["GET","POST"].includes(method)){await throttle(db,"security:"+session.session_version,10);return securitySettings(env,session,b,method,token);}
    if(api==="/owner/audit-access"&&method==="GET")return {monitor:session.session_version===state.executive.email};
    if(api==="/owner/audit"&&method==="GET"){const monitor=url.searchParams.get("monitor")==="1";if(monitor&&session.session_version!==state.executive.email)fail("Primary Executive required.",403);return auditPage(db,session,url.searchParams,env,monitor);}
    if(api==="/owner/system-health"&&method==="GET"){const live=await probeDatabase(env.DB);
          if(live.reason==="daily_capacity")throw Error("D1_ERROR: daily quota exhausted");
          const history=await healthHistory(env.DB);return {live,history,alert:criticalAlert(live,history),environment:env.FIREBASE_PROJECT_ID==="buildzy-dev"?"dev":env.FIREBASE_PROJECT_ID==="buildzy-qa"?"qa":"production",checkedAt:new Date().toISOString()};}
    // Executive sessions use the otherwise unused session_version slot for the verified email.
    // Old executive sessions must sign in again before accessing their personal profile.
    if(api==="/owner/profile" && ["GET","PUT"].includes(method)){
      const email=session.session_version;
      if(typeof email!=="string"||!executiveEmails(state,state.executive.email).includes(email)) fail("Sign out and sign in again to access your profile.",409);
      return txn(method==="PUT",d=>{
        if(!executiveEmails(d,d.executive.email).includes(email))fail("Profile unavailable.",403);
        d.executiveProfiles??={};
        if(method==="PUT"){
          if(typeof b.name!=="string"||!b.name.trim()||b.name.length>100)fail("Enter a user name up to 100 characters.");
          if(b.expectedName!==undefined && b.expectedName!==(d.executiveProfiles[email]?.name||email.split("@")[0]))
            fail("Profile changed. Refresh before saving.",409);
          d.executiveProfiles[email]={name:b.name.trim()};
        }
        return {name:d.executiveProfiles[email]?.name||email.split("@")[0],email};
      });
    }
    if(api==="/owner/executive-directory"&&method==="GET"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      return [{email:state.executive.email,status:"Active",primary:true},...(state.executives||[]).map(x=>({email:x.email,status:x.status||"Active",primary:false,permissions:executiveAccess(state,x.email).permissions}))];
    }
    if(api==="/owner/executive-status"&&method==="PUT"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(b.confirm!==true||!["Active","Suspended","Deleted"].includes(b.status)||typeof b.email!=="string"||b.email===state.executive.email)fail("Choose a secondary Executive and confirm the change.",400);
      await txn(true,d=>{const row=(d.executives||[]).find(x=>x.email===b.email);if(!row)fail("Executive unavailable.",404);if(row.status==="Deleted")fail("Deleted Executive cannot be restored.",409);row.status=b.status;});
      await db.prepare("DELETE FROM auth_sessions WHERE role='executive' AND session_version=?").bind(b.email).run();
      return {status:b.status};
    }
    if (api === "/owner/executives" && ["POST", "GET"].includes(method)) {
      if (method === "POST") {
        if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
        const email = String(b.email || "").trim().toLowerCase();
        if (!emailPattern.test(email) || email.length > 254 ||
            typeof b.firebaseIdToken !== "string")
          fail("Create and verify the Firebase account first.");
        const user = await verifiedFirebaseUser(env, b.firebaseIdToken);
        if (user.email !== email) fail("Firebase account does not match.", 403);
        const entry = { email };
        await txn(true, (d) => addExecutive(d, d.executive.email, entry));
      }
      return txn(false, (d) => executiveEmails(d, d.executive.email));
    }
    if(api==="/owner/channel-requests"&&["GET","PUT"].includes(method))return method==="PUT"?withTenantOperation(db,b.storeId,"executive",()=>txn(true,d=>executiveChannelRequests(d,method,b))):executiveChannelRequests(state,method,b);
    if(api==="/owner/regional-custom-domains"&&["GET","PUT"].includes(method)){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      const view=d=>({stores:d.stores.filter(s=>s.domainAddon?.regionalDomains?.length).map(s=>({id:s.id,name:s.name,...regionalDomainView(d,s,selfService)}))});
      if(method==="GET")return view(state);
      if(!["RegionalCleanup","RegionalDisconnect","RegionalCancel"].includes(b.action))fail("Unavailable.",404);
      return withTenantOperation(db,Number(b.shopId),"executive",async()=>{let evidence=null;if(b.action==="RegionalCleanup"){const shop=state.stores.find(s=>s.id===b.shopId),row=shop?.domainAddon?.regionalDomains?.find(r=>r.requestId===b.requestId);if(b.confirmCleanup!==true||!row)fail("Confirm retired hostname cleanup.",409);evidence=await verifyRetiredRegionalDomain(env,row,fetch,Date.now(),b.removeFromPages===true);}return txn(true,d=>{const shop=d.stores.find(s=>s.id===b.shopId);if(!shop)fail("Store unavailable.",404);regionalDomainAction(d,shop,b,selfService,normalizeHostname,evidence);return view(d);});});
    }
    if(api==="/owner/global-markets"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>method==="GET"?globalMarkets(d):saveGlobalMarket(d,b));
    if(/^\/owner\/(payment-methods|payment-providers(?:\/test)?|payment-gateway)$/.test(api))requireExecutive("payments.manage");
    if(api==="/owner/payment-providers/test"&&method==="POST"){await throttle(db,"payment-test:platform",10);const p=state.paymentProviders?.find(x=>x.id===b.id&&!x.removedAt);if(!p)fail("Provider unavailable.",404);const snapshot=JSON.stringify(p);let result;try{result=await testPaymentProvider(state,null,b,env);}catch(e){await txn(true,d=>{const current=d.paymentProviders?.find(x=>x.id===b.id);if(current&&JSON.stringify(current)===snapshot)current.connectionVerifiedAt=null;});throw e;}await txn(true,d=>{const current=d.paymentProviders?.find(x=>x.id===b.id);if(!current||JSON.stringify(current)!==snapshot)fail("Gateway configuration changed. Retest.",409);current.connectionVerifiedAt=result.checkedAt;});return result;}
    if(api==="/owner/payment-providers"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>paymentProviders(d,null,method,b,env));
    if(api==="/owner/payment-methods"&&["GET","PUT"].includes(method)){
      if(method==="PUT"&&!subscriptionRuntime(env)&&b.methods?.some?.(m=>m.type==="api"&&m.enabled))fail("Automatic subscription checkout is unavailable in this environment.",409);
      const rows=await txn(method==="PUT",d=>executiveRoute(d,["owner","payment-methods"],method,b));
      return rows.map(m=>m.type==="api"?{...m,apiRuntimeReady:subscriptionRuntime(env)}:m);
    }
    if(api==="/owner/subscription-renewal"&&["GET","PUT"].includes(method)){
      requireExecutive("payments.manage");
      if(method==="GET")return renewalConfig(state,env);
      const mapping=await reviewRenewalMapping(state,b,env);return txn(true,d=>{saveRenewalMapping(d,mapping,env);return renewalConfig(d,env);});
    }
    if(api==="/owner/payment-gateway"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>gatewayConfig(d,null,method,b));
    if(api==="/owner/payment-history"&&method==="GET")return [...paymentHistory(state,null),...state.stores.flatMap(s=>(s.subscriptionPayments||[]).map(p=>({id:p.id,store:s.name,purpose:p.plan,method:subscriptionView(p,state).providerName+" ("+p.environment+")",adapterId:subscriptionView(p,state).adapterId,amount:p.fee,status:p.status==="paid"?"Verified capture":p.status==="discarded_sandbox"?"Cleared sandbox session":isUnsubmittedEmbedded(p)?"Ready to pay — not submitted":p.status,reference:p.transactionId||"",createdAt:p.createdAt,storeId:s.id,subscription:true,canClear:session.session_version===state.executive.email&&canDiscardSandboxSubscription(p,env)})))];
    if(api==="/owner/subscription-payments"&&method==="POST"&&b.action==="clearQaFixture"){
      requireExecutive("payments.manage");
      requireExecutive("stores.lifecycle");
      if(request.headers.has("X-Buildzy-Offline-Id"))fail("Live connection required.",409);
      if(b.confirm!==true||!Number.isSafeInteger(b.storeId)||typeof b.id!=="string"||typeof b.slug!=="string")
        fail("Confirm the QA fixture and payment.",400);
      await throttle(db,"subscription-clear:"+b.storeId,10);
      return withTenantOperation(db,b.storeId,"executive",async()=>{
        const shop=state.stores.find(s=>s.id===b.storeId);
        const row=shop?.subscriptionPayments?.find(p=>p.id===b.id);
        if(!qaDraftEligible(shop,row,env,b.slug)||!subscriptionResumeModeMatches(state,row))
          fail("Only untouched QA fixture drafts can be cleared.",409);
        const snapshot=JSON.stringify(row);
        const evidence=await subscriptionEvidence(state,row,env);
        return txn(true,d=>{
          for(const key of ["payments.manage","stores.lifecycle"])
            if(!executiveAllowed(d,session.session_version,key))fail("Executive permission changed.",403);
          const current=d.stores.find(s=>s.id===b.storeId);
          const draft=current?.subscriptionPayments?.find(p=>p.id===b.id);
          if(JSON.stringify(draft)!==snapshot||!subscriptionResumeModeMatches(d,draft)||
             !d.paymentProviders?.some(p=>p.id===draft.providerId&&p.updatedAt===draft.providerRevision&&p.environment==="sandbox"&&p.adapterId==="safepay"))
            fail("Payment or provider changed. Refresh.",409);
          return clearQaDraft(current,draft,env,b.slug,evidence,session.session_version);
        });
      });
    }
    if(api==="/owner/subscription-payments"&&method==="POST"){
      if(session.session_version!==state.executive.email)fail("Primary Executive required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Live connection required.",409);
      if(b.action!=="clearSandbox"||b.confirm!==true||!Number.isSafeInteger(b.storeId)||typeof b.id!=="string")fail("Confirm the selected sandbox session.",400);
      await throttle(db,"subscription-clear:"+b.storeId,10);
      return withTenantOperation(db,b.storeId,"executive",async()=>{
        const shop=state.stores.find(s=>s.id===b.storeId),row=shop?.subscriptionPayments?.find(p=>p.id===b.id);
        if(!canDiscardSandboxSubscription(row,env))fail("Only an unsubmitted DEV sandbox payment can be cleared.",409);
        const evidence=await subscriptionEvidence(state,row,env);
        return txn(true,d=>{const current=d.stores.find(s=>s.id===b.storeId)?.subscriptionPayments?.find(p=>p.id===b.id);if(!current||current.transactionId!==row.transactionId||current.providerRevision!==row.providerRevision||current.providerId!==row.providerId)fail("Payment changed. Refresh.",409);return discardSandboxSubscription(current,evidence,env,state.executive.email);});
      });
    }
    // The shared OAuth client affects every merchant. No delegated grant covers identity settings.
    if(api==="/owner/google" && method==="PUT" && session.session_version!==state.executive.email)
      fail("Only the Primary Executive can change Google sign-in settings.",403);
    if(["/owner/plans","/owner/fees"].includes(api)&&method!=="GET")requireExecutive("plans.manage");
    if(method==="PUT"&&/^\/owner\/stores\/\d+$/.test(api))requireExecutive("stores.lifecycle");
    if(method==="DELETE"&&/^\/owner\/stores\/\d+$/.test(api)&&session.session_version!==state.executive.email)fail("Primary Executive required for permanent store deletion.",403);
    const permitted = method === "GET" ? /^\/owner\/(custom-domains|stores|plans|fees|templates|payment-methods|google)$/ :
      method === "PUT" ? /^\/owner\/(custom-domains|stores\/\d+|plans|fees|templates|payment-methods|google)$/ :
      method === "DELETE" ? /^\/owner\/(stores\/\d+|plans)$/ : null;
    if (!permitted?.test(api)) fail("Unavailable.", 404);
    if(api==="/owner/custom-domains"&&method==="PUT"&&["Check","Activate"].includes(b.action)){
      const shop=state.stores.find(s=>s.id===b.shopId);
      const domain=shop?.domainAddon?.domain;
      if(!domainEntitled(shop,selfService)||domain?.requestId!==b.requestId||domain?.status!=="Pending")fail("Domain request unavailable.",409);
      const result=await withTenantOperation(db,shop.id,"executive",async()=>{const verified=await verifyDomain(env,domain);return txn(true,d=>executiveDomain(d,method,b,verified));});
      return {...result,routingReady:domainRoutingReady(env),setup:domainSetupStatus(env),dnsTarget:domainTarget(env)};
    }
    const target=api.match(/^\/owner\/stores\/(\d+)$/)?.[1]||api==="/owner/custom-domains"&&b.shopId||api==="/owner/templates"&&(b.shopId||b.storeId);
    const apply=()=>txn(method !== "GET", (d) => executiveRoute(d, api.slice(1).split("/"), method, b));
    const result=method!=="GET"&&target?await withTenantOperation(db,Number(target),"executive",apply):await apply();
    if(api==="/owner/stores"&&method==="GET")return storePresence(db,result,state);
    if(api==="/owner/custom-domains")return {...result,routingReady:domainRoutingReady(env),setup:domainSetupStatus(env),dnsTarget:domainTarget(env)};
    if (method === "DELETE" && result?.deletedStoreId != null) {
      // Store contents are gone from the active D1 workspace. Revoke sessions
      // in their separate table too; a stale token cannot access another shop.
      await db.prepare("DELETE FROM auth_sessions WHERE store_id=?").bind(result.deletedStoreId).run();
      await presenceTable(db);
      await db.prepare("DELETE FROM admin_presence WHERE store_id=?").bind(result.deletedStoreId).run();
    }
    return result;
  }
  if(api==="/auth/staff/invite"&&method==="POST"){await throttle(db,"staff-invite-check",30);const f=await validStaffInvite(state,b.email,b.inviteCode);if(!active(f.shop))fail("Invitation unavailable.",401);return {valid:true};}
  if (api === "/auth/admin/login" && method === "POST") {
    await throttle(db, "all-logins", 120);
    const user = await verifiedFirebaseUser(env, b.firebaseIdToken);
    await throttle(db, "email:" + user.email, 20);
    let shop = state.stores.find((s) => s.email === user.email);
    if(!shop){const f=staffCandidate(state,user.email);if(!f)fail("Check your email and password.",401);if(!user.verified)fail("Verify your Firebase email address before signing in.",403);if(!active(f.shop))fail("Staff access unavailable.",403);await assertTenantAvailable(db,f.shop.id);const result=f.row.status==="Invited"?await transaction(db,true,d=>{const current=staffCandidate(d,user.email);if(!current||current.shop.id!==f.shop.id||!active(current.shop))fail("Staff access unavailable.",403);return acceptStaffLogin(d,user,b.inviteCode);},{id:f.shop.id}):await acceptStaffLogin(state,user,b.inviteCode);return login("admin",result.shopId,result.version);}

    if(["Suspended","Deleted"].includes(shop.adminAccountStatus))fail("Admin account access disabled.",403);
    if (!user.verified) fail("Verify your Firebase email address before signing in.", 403);
    await assertTenantAvailable(db,shop.id);
    if (shop.status === "AwaitingVerification") {
      // Work from the committed record so retries or concurrent Executive
      // moderation cannot reset a trial or turn a rejected tenant active.
      // A login has no session selector yet. Limit this write to the verified merchant.
      shop=await withTenantOperation(db,shop.id,"request",()=>transaction(db,true,d=>{
        const fresh=d.stores.find(s=>s.id===shop.id&&s.email===user.email);
        if(!fresh)fail("Check your email and password.",401);
        finishMerchantVerification(d,fresh);
        return fresh;
      },{id:shop.id}));
    }
    if(shop.status==="Pending")fail("Your store is awaiting Executive approval.",403);
    if(shop.status!=="Active")fail("Store inactive or awaiting review.",403);
    const result=await login("admin",shop.id,shop.sessionVersion);return result?.token?{...result,region:merchantRegion(state,shop,request)}:result;
  }
  if (api === "/auth/admin/logout" && method === "POST") {
    if(session?.role==="admin"&&session.expires_at>Date.now()){
      await presenceTable(db);
      await db.prepare("INSERT INTO admin_presence(token_hash,store_id,session_version,last_seen,last_logout) VALUES(?,?,?,?,?) ON CONFLICT(token_hash) DO UPDATE SET last_logout=excluded.last_logout WHERE admin_presence.last_logout IS NULL").bind(await tokenHash(token),session.store_id,session.session_version,Date.now(),Date.now()).run();
    }
    if(session?.role==="admin"){await recordActivity(db,staffIdFromVersion(session.session_version)?"staff":"admin",session.store_id,staffIdFromVersion(session.session_version)||"primary-admin","Logout");await audit(db,session.role,session.store_id,session.session_version,"Logout","Success",env,request);}await deleteSession(db, token);
    return;
  }
  if(api==="/mobile-pair"&&method==="POST"){await throttle(db,"native-mobile-pair",120);return createNativePair(db,env,b);}
  if (api === "/auth/signup" && method === "POST") {
    await throttle(db, "signup", 12);
    const user = await verifiedFirebaseUser(env, b.firebaseIdToken);
    if (typeof b.email !== "string" || !emailPattern.test(b.email) || b.email.length > 254 ||
        user.email !== b.email.trim().toLowerCase() ||
        ![b.name, b.adminName].every((v) => typeof v === "string" && v.trim() && v.length <= 100))
      fail("Check registration details.");
    return transaction(db,true,(d) => {
      const market=requireRegistrationMarket(d,b.businessCountry??"PK");
      const email = b.email.trim().toLowerCase();
      if (staffEmailReserved(d,email)) fail("This email is already registered.", 409);
      const id = d.nextStore++;
      if(!Number.isSafeInteger(id)||id<1||d.stores.some(s=>s.id===id))fail("Registration counter conflict.",409);
      const slug = newStoreSlug(d, b.name, typeof b.slug === "string" ? b.slug.trim() : "");
      const next = store(id, b.name.trim(), b.adminName.trim(), email, null, slug);
      next.businessCountry=market.country;
      startMerchantRegistration(next,user.verified,Date.now(),d,true);
      d.stores.push(next);
      return {slug,businessCountry:market.country,verificationRequired:!user.verified,approvalRequired:false,trialActive:false,trialDays:0,planSelectionRequired:true};
    },{summaryOnly:true,registrationAppend:true});
  }
  if (api.startsWith("/admin/")) {
    const renewal = (method === "GET" && ["/admin/access", "/admin/settings", "/admin/plans"].includes(api)) ||
      (method === "PUT" && api === "/admin/plans") || (method==="POST"&&api==="/admin/start-tier-trial") || (api==="/admin/subscription-payments"&&["GET","POST"].includes(method)) || (api==="/admin/subscription-renewal"&&["GET","PUT"].includes(method));
    const accessShop=authorized(state, session, renewal);
    await ensurePackagePolicy(db,env);
    if(api==="/admin/start-tier-trial"&&method==="POST"){if(isStaffSession(session)||request.headers.get("X-Buildzy-Offline-Id"))fail("Primary Admin and live connection required.",403);await throttle(db,"tier-trial:"+accessShop.id,6);return txn(true,d=>startTierTrial(d,authorized(d,session,true),b.name));}
    if(api==="/admin/subscription-renewal"&&["GET","PUT"].includes(method)){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Renewal settings require a live connection.",409);
      if(method==="GET")return renewalView(accessShop,state,env);
      await throttle(db,"subscription-renewal:"+accessShop.id,15);
      if(b.action==="start"){const c=await txn(true,d=>reserveRenewal(d,authorized(d,session,true),b,env));let checkoutUrl;try{checkoutUrl=await (await contractAdapter(state,c,env)).checkout(c);}catch(e){await txn(true,d=>{const s=authorized(d,session,true);if(s.subscriptionRenewal.contract.reference===c.reference&&s.subscriptionRenewal.contract.status==="Reserved")s.subscriptionRenewal.contract.status="Review";});throw e;}await txn(true,d=>{const s=authorized(d,session,true),r=s.subscriptionRenewal.contract;if(r.reference!==c.reference||r.status!=="Reserved")fail("Renewal changed.",409);r.status="Checkout issued";});return {checkoutUrl};}
      if(b.action==="cancel"){const c=accessShop.subscriptionRenewal?.contract;if(!c?.subscriptionId||!["Active","Pending","Payment failed","Paused"].includes(c.status)||b.confirm!==true)fail("Confirm an identified recurring subscription.",409);await txn(true,d=>{const r=authorized(d,session,true).subscriptionRenewal.contract;if(r.reference!==c.reference||r.status!==c.status)fail("Renewal changed.",409);r.status="Cancel requested";});await (await contractAdapter(state,c,env)).cancel(c);return txn(false,d=>renewalView({...accessShop,subscriptionRenewal:{...accessShop.subscriptionRenewal,contract:{...c,status:"Cancel requested"}}},d,env));}
      return txn(true,d=>{const s=authorized(d,session,true);setRenewalPreference(s,b.requested);return renewalView(s,d,env);});
    }
    if(api==="/admin/subscription-payments"&&["GET","POST"].includes(method)){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Subscription checkout requires a live connection.",409);
      if(method==="GET")return (accessShop.subscriptionPayments||[]).map(p=>subscriptionView(p,state)).reverse();
      await throttle(db,"subscription-payment:"+accessShop.id,20);
      const descriptor=async row=>{const issuedAt=Date.now(),details=await subscriptionDescriptor(state,row,env);if(!details.checkoutUrl)return {...subscriptionView(row,state),...details};return txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(!p||p.status!=="pending"||p.transactionId!==row.transactionId)fail("Payment state changed. Refresh.",409);p.hostedTokenExpiresAt=hostedTokenDeadline(issuedAt);return {...subscriptionView(p,d),...details};});};
      if(b.action==="create"){
        const row=await txn(true,d=>reserveSubscription(d,authorized(d,session,true),b,env));
        let gatewaySession;try{gatewaySession=await createSubscriptionCheckout(state,row,env);}catch(e){await txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(p?.status==="creating")p.status="review";});throw e;}
        const pending=await txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(p?.status!=="creating")fail("Payment reservation changed.",409);p.transactionId=gatewaySession.transactionId;if(gatewaySession.providerShopperId)p.providerShopperId=gatewaySession.providerShopperId;p.status="pending";return {...p};});
        return descriptor(pending);
      }
      const row=accessShop.subscriptionPayments?.find(x=>x.id===b.id);if(!row)fail("Payment unavailable.",404);
      if(["paid","closed_unpaid","discarded_sandbox"].includes(row.status))return subscriptionView(row,state);
      if(row.status!=="pending")fail("Payment requires Executive review.",409);
      if(b.action==="cancelDraft"){if(!isUnsubmittedEmbedded(row)||!canDiscardSandboxSubscription(row,env))fail("Only an unsubmitted DEV sandbox session can be closed.",409);const evidence=await subscriptionEvidence(state,row,env);return txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(!isUnsubmittedEmbedded(p)||p.transactionId!==row.transactionId)fail("Payment changed.",409);return discardSandboxSubscription(p,evidence,env,"Admin");});}
      if(b.action==="resume"||b.action==="startEmbedded"){
        if(!subscriptionResumeModeMatches(state,row))fail("Checkout mode changed. Verify the existing payment first. A new session is allowed only after Safepay confirms cancellation or expiry.",409);
        if(row.checkoutMode==="embedded"||b.action==="startEmbedded"){
          if(!await subscriptionEmbeddedReady(state,row,env))fail("Existing card payment cannot be resumed safely. Verify payment status; do not pay again.",409);
          if(b.action==="startEmbedded"){if(b.confirmPay!==true)fail("Explicit Pay confirmation required.",400);return txn(true,d=>{const shop=authorized(d,session,true),p=shop.subscriptionPayments?.find(x=>x.id===row.id);if(!p||p.status!=="pending"||p.checkoutMode!=="embedded"||p.embeddedSubmitted||p.transactionId!==row.transactionId)fail("Payment already started. Verify status.",409);if(samePlanActive(shop,p.plan))fail("Plan already active.",409);p.embeddedSubmitted=true;p.submittedAt=new Date().toISOString();return {started:true};});}
        }
        return descriptor(row);
      }
      if(b.action!=="verify")fail("Unknown payment action.",400);
      const evidence=await subscriptionEvidence(state,row,env);if(!evidence)return subscriptionView(row,state);
      if(evidence.status==="pending")return txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(!p||p.transactionId!==evidence.transactionId)fail("Payment state changed. Refresh.",409);if(p.status==="pending"){p.lastCheckedAt=new Date().toISOString();p.providerState=evidence.providerState;p.nextAction=evidence.nextAction;p.capturePresent=evidence.capturePresent;p.unstarted=evidence.unstarted;}return subscriptionView(p,d);});
      if(evidence.status==="closed_unpaid")return txn(true,d=>{const p=authorized(d,session,true).subscriptionPayments?.find(x=>x.id===row.id);if(!p||p.status!=="pending"||p.transactionId!==evidence.transactionId)fail("Payment state changed. Refresh.",409);p.status="closed_unpaid";p.verifiedAt=new Date().toISOString();return subscriptionView(p,d);});
      return txn(true,d=>{const shop=authorized(d,session,true),p=shop.subscriptionPayments?.find(x=>x.id===row.id);if(!p)fail("Payment unavailable.",404);return activateSubscription(d,shop,p,evidence,env);});
    }
    const policyRows=(await db.prepare("SELECT plan,feature,enabled FROM package_feature_policy WHERE plan=?").bind(accessShop.plan||"").all()).results||[];
    const grants=packageGrants(policyRows,accessShop.plan);
    if(!routeAllowed(grants,api))fail("Functionality disabled for your current package.",403,"PACKAGE_FEATURE_DISABLED");
    if(planLimits(accessShop.plan)){const section=api.split("/")[2],ch=channelFromSection(section)||(["marketplaces","marketplace-read","marketplace-oauth","channel-orders","channel-reconciliation","channel-listing-create","channel-price-policy","channel-reservations","channel-stock-ledger","marketplace-replenishment","channel-finance-sync"].includes(section)?b.channel||url.searchParams.get("channel"):null);if(ch&&!channelAllowedByGrants(grants,ch)&&!(method==="PUT"&&b.clear===true&&["marketplaces","marketplace-read","google-merchant"].includes(section))&&!(section==="marketplace-oauth"&&method==="POST"&&["disconnect","confirmRevocation"].includes(b.action)))fail("Channel disabled for your current package.",403,"PACKAGE_FEATURE_DISABLED");if(api==="/admin/workspace-help"&&method==="POST"&&!featureAllowed(grants,"developers.ai-center"))fail("AI is not included in your current package.",403,"PACKAGE_FEATURE_DISABLED");if(api==="/admin/brand"&&method==="PUT"&&!featureAllowed(grants,"design.launch-studio")&&b.homepage?.layout!==undefined){let next,prior;try{next=JSON.parse(b.homepage.layout||"{}");prior=JSON.parse(accessShop.brand.homepage?.layout||"{}");}catch{fail("Invalid layout.");}if(JSON.stringify(next.canvas??null)!==JSON.stringify(prior.canvas??null))fail("Buildzy Canvas is not included in your current package.",403,"PACKAGE_FEATURE_DISABLED");}}
    if(api==="/admin/staff-workspace"&&!featureAllowed(grants,staffModuleFeature(method,url.searchParams.get("view"),b.action)))fail("Functionality disabled for your current package.",403,"PACKAGE_FEATURE_DISABLED");
    if(api==="/admin/package-access"&&method==="GET"){if(isStaffSession(session))fail("Primary Admin required.",403);return grants;}
    let certificatePaid=false;
    if(["/admin/certificate-document","/admin/certification-status","/admin/certification-recheck","/admin/manual-progress","/admin/profile"].includes(api)&&!isStaffSession(session)){
      const setting=policyRows.find(row=>row.feature==="certificates");
      certificatePaid=accessShop.status==="Active"&&setting?.enabled!==0&&(!accessShop.expiresAt||Date.parse(accessShop.expiresAt)>Date.now());
    }
    if(["/admin/certificate-document","/admin/certification-status","/admin/certification-recheck"].includes(api)&&!certificatePaid)fail("Certificates are disabled for your current package.",403);
    if(api==="/admin/certificate-document"&&method==="GET"){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Certificate document requires a live connection.",409);
      await throttle(db,"certificate-document:"+accessShop.id,60);
      return certificateDocument(db,env,accessShop,url.searchParams.get("id"),url.searchParams.get("language")??undefined);
    }
    if(api==="/admin/certification-recheck"&&method==="POST"){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Certificate recheck requires a live connection.",409);
      await throttle(db,"certificate-recheck:"+accessShop.id,30);
      if(Object.keys(b||{}).some(k=>!["language","policyKey"].includes(k)))fail("Unexpected certificate recheck fields.",400);
      const steps=await readManualProgress(db,accessShop);
      if(b.policyKey!==undefined&&(typeof b.policyKey!=="string"||!b.policyKey||b.policyKey.length>100))fail("Invalid certificate policy.",400);
      await issueEligibleCertificates(db,env,accessShop,steps,{},b.language,b.policyKey);
      return certificationStatus(db,env,accessShop,steps,state);
    }
    if(api==="/admin/certification-status"&&method==="GET"){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      return certificationStatus(db,env,accessShop,null,state,url.searchParams.get("language")??undefined);
    }
    if(api==="/admin/manual-progress"&&["GET","PUT"].includes(method)){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Guide progress requires a live connection.",409);
      await throttle(db,"manual-progress:"+accessShop.id,120);
      if(method==="PUT"&&typeof b.key==="string")validateProviderProgressWrite(state,accessShop,b.key);
      const steps=method==="PUT"?await updateManualProgress(db,accessShop,b):await readManualProgress(db,accessShop);
      // Explicit paid issuance only, after the recipient selects a permanent language.
      return {...manualProgressResponse(accessShop,steps),certificateAccess:certificatePaid,providerProgress:providerProgressSummary(state,accessShop,steps),learningProgress:manualLearningProgress(state,accessShop,steps)};
    }
    if(api==="/admin/workspace-help"&&["GET","POST"].includes(method)){
      if(isStaffSession(session))fail("Primary Admin required.",403);
      if(request.headers.get("X-Buildzy-Offline-Id"))fail("Workspace AI matching requires a live connection.",409);
      if(method==="POST"){
        const design=b.mode==="design"||b.mode==="revise-design";
        if(design){
          try{await throttle(db,"workspace-design:"+accessShop.id,15);}
          catch(e){if(e.status===429)return {status:"design-minute-limit",answer:null};throw e;}
        }else await throttle(db,"workspace-help:"+accessShop.id,15);
      }
      return workspaceHelpAI(env,accessShop.id,method,b);
    }
    if(api==="/admin/ai-center"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("AI Center requires a live connection.",409);await throttle(db,"ai-center:"+accessShop.id,15);return aiCenter(env,accessShop,method,b);}

    if(api==="/admin/app-marketplace-subscriptions"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Subscription management requires a live connection.",409);await throttle(db,"marketplace-subscription:"+accessShop.id,15);return marketplaceSubscriptionMerchant(env,accessShop,method,b);}
    if(api==="/admin/app-marketplace"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Marketplace requires a live connection.",409);await throttle(db,"app-marketplace:"+accessShop.id,45);const paymentMethods=route(state,["admin","plans"],url.searchParams,"GET",{},accessShop).paymentMethods||[];return marketplaceMerchant(db,accessShop,method,b,Date.now(),paymentMethods);}

    if(api==="/admin/developer-center"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Developer settings require a live connection.",409);await throttle(db,"developer-management:"+accessShop.id,30);const environment=env.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"?"dev":env.PAGES_ORIGIN==="https://storeengine-qa-web.pages.dev"?"qa":"production";return developerManagement(db,accessShop,method,b,environment,env.PAGES_ORIGIN||state.origin);}

    if(api==="/admin/webhooks"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Webhook management requires a live connection.",409);await throttle(db,"webhook-management:"+accessShop.id,30);return manageWebhooks(env,accessShop,method,b);}

    if(api==="/admin/public-api"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(request.headers.get("X-Buildzy-Offline-Id"))fail("API management requires a live connection.",409);await throttle(db,"public-api-management:"+accessShop.id,30);const environment=env.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"?"dev":env.PAGES_ORIGIN==="https://storeengine-qa-web.pages.dev"?"qa":"production";return apiManagement(db,accessShop,b,method,environment,env.PAGES_ORIGIN||state.origin);}

    if(api==="/admin/mobile-push"&&method==="POST"){if(isStaffSession(session))fail("Primary Admin required.",403);await throttle(db,"mobile-push:"+accessShop.id,30);return managePush(db,env,accessShop,"admin",session.session_version,b);}
    if(api==="/admin/mobile-app"&&["GET","PUT"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(method==="GET")return mobilePolicy(accessShop);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Mobile app settings require a live connection.",409);await throttle(db,"mobile-app:"+accessShop.id,15);let icons;if(b.resetIcons===true)icons=null;if(b.iconUploads!==undefined){if(!b.iconUploads||b.resetIcons===true)fail("Choose icon upload or reset.",400);for(const size of [192,512]){const parsed=parseImage(b.iconUploads[size]);if(parsed.mime!=="image/png")fail("PNG icon required.",400);validateIconPng(parsed.bytes,size);}icons={};for(const size of [192,512])icons[size]=(await saveMedia(db,b.iconUploads[size],env.PAGES_ORIGIN,accessShop.id,"Mobile icon "+size)).id;}return txn(true,d=>saveMobilePolicy(authorized(d,session),b,icons));}
    if(api==="/admin/wholesale"&&["GET","PUT","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(method==="GET")return wholesaleAdminView(accessShop,url.searchParams);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Wholesale changes require a live connection.",409);await throttle(db,"wholesale-admin:"+accessShop.id,60);return txn(true,d=>{const shop=authorized(d,session);return method==="PUT"?configureWholesale(shop,b):wholesaleAdminAction(shop,d,b);});}
    if(api==="/admin/pos"&&["GET","PUT","POST"].includes(method)){const p=isStaffSession(session)?staffPrincipal(accessShop,session):null;if(p&&(!p.permissions.includes("pos.sell")||method==="PUT"))fail("POS permission denied.",403);if(method==="GET")return posView(accessShop,p,url.searchParams);if(request.headers.get("X-Buildzy-Offline-Id"))fail("POS requires a live connection.",409);await throttle(db,"pos:"+accessShop.id,180);if(method==="POST"&&b.operation==="quote")return posAction(accessShop,state,p,b);return txn(true,d=>{const s=authorized(d,session),principal=isStaffSession(session)?staffPrincipal(s,session):null;if(method==="PUT"){if(principal)fail("Primary Admin required.",403);return configurePos(s,b);}return posAction(s,d,principal,b);});}
    if(api==="/admin/platform-support"&&["GET","POST"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(method==="GET")return supportPublic(platformSupportModel(accessShop));await throttle(db,"platform-support-merchant:"+accessShop.id,120);const write=["create","reply","close","reopen"].includes(b.operation);return txn(write,async d=>{const s=authorized(d,session,renewal),model=platformSupportModel(s),result=await customerSupport(model,b,platformMerchantIdentity(s));if(write)commitPlatformSupport(s,model);return result;});}
    if(api==="/admin/support"&&["GET","POST","PUT"].includes(method)){const principal=isStaffSession(session)?staffPrincipal(accessShop,session):null;if(principal&&(!principal.permissions.includes("support.read")||method==="PUT"||method==="POST"&&!principal.permissions.includes("support.reply")))fail("Support permission denied.",403);if(method==="GET")return supportAdminView(accessShop,url.searchParams,principal);await throttle(db,"support-admin:"+accessShop.id,60);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Support changes require a live session.",409);return txn(true,d=>{const s=authorized(d,session),p=isStaffSession(session)?staffPrincipal(s,session):null;if(p&&(!p.permissions.includes("support.read")||method==="PUT"))fail("Support permission denied.",403);return method==="PUT"?configureSupport(s,b):supportAdminAction(s,b,p);});}
    if(isStaffSession(session)){
      if(!staffRouteAllowed(api,method))fail("Staff permission denied.",403);
      const principal=staffPrincipal(accessShop,session);
      if(api==="/admin/access")await markPresence(db,token,session);
      if(api==="/admin/settings"||api==="/admin/access")return {staff:true,principal,brand:{name:accessShop.brand?.name||accessShop.name,slug:accessShop.slug,logo:accessShop.brand?.logo||"",theme:accessShop.brand?.theme||"royal"}};
      if(api==="/admin/profile")return {name:principal.name,email:principal.email};
      if(api==="/admin/staff-workspace"){if(method==="POST"){await throttle(db,"staff-workspace:"+principal.id,60);if(request.headers.get("X-Buildzy-Offline-Id"))fail("Staff edits require a live session.",409);return txn(true,d=>staffWorkspace(d,authorized(d,session),session,method,b,url.searchParams,route));}return staffWorkspace(state,accessShop,session,method,b,url.searchParams,route);}
    }
    if(api==="/admin/customers/contact"&&isStaffSession(session))fail("Primary Admin required.",403);
    if(api==="/admin/fraud"&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(isStaffSession(session))fail("Primary Admin required.",403);if(method==="GET")return fraudView(shop,url.searchParams);await throttle(db,"fraud:"+shop.id,30);return txn(true,d=>{const s=authorized(d,session);return method==="PUT"?saveRiskPolicy(s,b):reviewRisk(s,b,"Primary Admin");});}
    if(api==="/admin/staff-access"&&["GET","PUT"].includes(method)){if(isStaffSession(session))fail("Primary Admin required.",403);if(method==="GET")return {...staffView(accessShop),presence:await teamPresence(db,accessShop),presenceCheckedAt:new Date().toISOString()};await throttle(db,"staff-access:"+accessShop.id,20);const result=await txn(true,d=>changeStaffAccess(d,authorized(d,session),b));try{await audit(db,"admin",accessShop.id,session.session_version,"Staff access: "+String(b.action).slice(0,50),"Success",env,request);}catch{console.error("Staff audit outcome unavailable");}const fresh=await readWorkspace(db,{id:accessShop.id});const updated=fresh?.data?.stores?.find(s=>s.id===accessShop.id);return {...result,presence:updated?await teamPresence(db,updated):null,presenceCheckedAt:updated?new Date().toISOString():null};}
    if(api==="/admin/regional-custom-domains"&&["GET","PUT"].includes(method)){
      const shop=authorized(state,session),view=(d,s)=>({...regionalDomainView(d,s,selfService),routingReady:domainRoutingReady(env),apexReady:domainRoutingReady(env)&&!!env.CUSTOM_DOMAIN_DNS_TOKEN,dnsTarget:domainTarget(env)});
      if(method==="GET")return view(state,shop);
      await throttle(db,"regional-domain:"+shop.id,12);
      if(!["RegionalConfigure","RegionalConnect","RegionalRecheck","RegionalCancel","RegionalDisconnect"].includes(b.action))fail("Unavailable.",404);
      let verified=null;
      if(b.action==="RegionalConfigure"&&b.dnsMode==="apex"&&!env.CUSTOM_DOMAIN_DNS_TOKEN)fail("Executive must enable root domain DNS verification first.",503);
      if(b.action==="RegionalRecheck"){const row=shop.domainAddon?.regionalDomains?.find(r=>r.requestId===b.requestId&&r.status==="Active");if(!row||!view(state,shop).unlocked)fail("Active hostname unavailable.",409);verified=await inspectDomain(env,row);}
      if(b.action==="RegionalConnect"){const row=shop.domainAddon?.regionalDomains?.find(r=>r.requestId===b.requestId&&r.status==="Pending");if(!row||!view(state,shop).unlocked||!regionalMarketEnabled(state,shop,row.country))fail("Regional hostname unavailable.",409);verified=await provisionDomain(env,row);}
      return txn(true,d=>{const current=authorized(d,session);regionalDomainAction(d,current,b,selfService,normalizeHostname,verified);return view(d,current);});
    }
    if(api==="/admin/security"&&["GET","POST"].includes(method)){await throttle(db,"security:"+session.store_id,10);return securitySettings(env,session,b,method,token);}
    if(api==="/admin/audit"&&method==="GET")return auditPage(db,session,url.searchParams,env);
    if(api==="/admin/launch-studio"&&["GET","PUT"].includes(method)){return txn(method==="PUT",d=>launchAction(d,authorized(d,session),method,b,route,env));}
    if(api==="/admin/channel-requests"&&["GET","PUT"].includes(method)){if(method==="PUT")await throttle(db,"channel-requests:"+authorized(state,session).id,12);return txn(method==="PUT",d=>merchantChannelRequests(authorized(d,session),method,b));}
    if(api==="/admin/google-catalog-sync"&&["GET","PUT"].includes(method)){const shop=authorized(state,session),connection=await googleMerchantConnectionRevision(env,shop);if(method==="GET")return catalogSyncView(shop,connection,channelStoreUrl(shop,env));await throttle(db,"google-catalog-sync:"+shop.id,12);return txn(true,d=>{const s=authorized(d,session);return configureCatalogSync(s,b,connection,channelStoreUrl(s,env));});}
    if(api==="/admin/meta-checkout"&&["GET","PUT"].includes(method)){const s=authorized(state,session);if(method==="GET")return {...metaCheckoutSettings(s),storeUrl:channelStoreUrl(s,env)};await throttle(db,"meta-checkout:"+s.id,12);return txn(true,d=>{const shop=authorized(d,session);return {...configureMetaCheckout(shop,b),storeUrl:channelStoreUrl(shop,env)};});}
    if(api==="/admin/meta-order-report"&&method==="POST"){const s=authorized(state,session);await throttle(db,"meta-order-report:"+s.id,60);return metaOrderReport(s,b);}
    if(api==="/admin/meta-catalog-sync"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await metaCatalogConnectionRevision(env,s);if(method==="GET")return metaCatalogView(s,connection,channelStoreUrl(s,env));await throttle(db,"meta-catalog-sync:"+s.id,12);return txn(true,d=>{const shop=authorized(d,session);return configureMetaCatalog(shop,b,connection,channelStoreUrl(shop,env));});}
    if(api==="/admin/ebay-stock-sync"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await ebayOrderConnectionRevision(env,s),environment=await ebayConnectionMode(env,s)||"sandbox";if(method==="GET")return ebayStockView(s,connection,environment);await throttle(db,"ebay-stock-sync:"+s.id,12);return txn(true,d=>configureEbayStock(authorized(d,session),b,connection,environment));}
    if(api==="/admin/supplier-api"&&["GET","PUT"].includes(method)){const s=authorized(state,session);if(method==="GET")return supplierConnectionView(env,s);await throttle(db,"supplier-api:"+s.id,12);return configureSupplierConnection(env,s,b);}
    if(api==="/admin/supplier-api-orders"&&method==="PUT"){const s=authorized(state,session);await throttle(db,"supplier-api-orders:"+s.id,12);const o=s.supplierProcurement?.orders?.find(x=>x.id===b.id),connection=o?await supplierRevision(env,s,o.supplierId):null;return txn(true,d=>{const current=authorized(d,session);if(b.action==="queue")queueSupplierOrder(current,b,connection);else if(b.action==="cancel")cancelSupplierQueue(current,b);else if(b.action==="review")markSupplierReviewed(current,b);else throw Object.assign(Error("Unknown supplier API action."),{status:400});return procurementView(current);});}
    if(api==="/admin/supplier-procurement"&&["GET","PUT"].includes(method)){const s=authorized(state,session);if(method==="GET")return procurementView(s);await throttle(db,"supplier-procurement:"+s.id,12);return txn(true,d=>configureProcurement(authorized(d,session),b));}
    if(api==="/admin/courier-fulfillment"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),ebay:await ebayOrderConnectionRevision(env,s)},environment=await ebayConnectionMode(env,s)||"sandbox";if(method==="GET")return courierFulfillmentView(s,connections,environment);await throttle(db,"courier-fulfillment:"+s.id,12);return txn(true,d=>configureCourierFulfillment(authorized(d,session),b,connections,environment));}
    if(api==="/admin/daraz-writes"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"daraz");if(method==="GET")return darazView(s,connection);await throttle(db,"daraz-writes:"+s.id,12);return txn(true,d=>configureDaraz(authorized(d,session),b,connection));}
    if(api==="/admin/channel-price-policy"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),ebay:await ebayOrderConnectionRevision(env,s),daraz:await marketplaceConnectionRevision(env,s,"daraz")};if(method==="GET")return pricePolicyView(s,connections);await throttle(db,"channel-price-policy:"+s.id,12);return txn(true,d=>configurePricePolicy(authorized(d,session),b,connections));}
    if(api==="/admin/channel-listing-create"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),daraz:await marketplaceConnectionRevision(env,s,"daraz"),ebay:await ebayOrderConnectionRevision(env,s)};if(method==="GET")return listingCreateView(s,connections);await throttle(db,"channel-listing-create:"+s.id,10);return txn(true,d=>configureListingCreate(authorized(d,session),b,connections));}
    if(api==="/admin/ebay-sandbox-writes"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await ebayOrderConnectionRevision(env,s);const environment=await ebayConnectionMode(env,s)||"sandbox";if(method==="GET")return ebayWriteView(s,connection,environment);await throttle(db,"ebay-sandbox-writes:"+s.id,12);return txn(true,d=>configureEbayWrite(authorized(d,session),b,connection,environment));}
    if(api==="/admin/ebay-payout-reconciliation"&&["GET","PUT"].includes(method)){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),"ebay");const s=authorized(state,session),connection=await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null;if(method==="GET")return ebayPayoutView(s,connection);await throttle(db,"ebay-payout-reconciliation:"+s.id,12);return txn(true,d=>configureEbayPayout(authorized(d,session),b,connection));}
    if(api==="/admin/billing-integration"&&["GET","PUT"].includes(method)){const shop=authorized(state,session);if(method==="GET")return billingView(env,shop);await throttle(db,"billing-integration:"+shop.id,8);return txn(true,async d=>configureBilling(env,authorized(d,session),b));}
    if(api==="/admin/bank-integration"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={ebay:await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null,daraz:await marketplaceConnectionRevision(env,s,"daraz")};if(method==="GET")return bankView(env,s,connections);await throttle(db,"bank-integration:"+s.id,8);return txn(true,async d=>configureBank(env,authorized(d,session),b,connections));}
    if(api==="/admin/daraz-payouts"&&["GET","POST"].includes(method)){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),"daraz");const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"daraz");if(method==="GET")return darazPayoutView(s,connection);if(!connection)fail("Connect Daraz first.",409);await throttle(db,"daraz-payouts:"+s.id,6);const rows=await readDarazPayouts(await providerReadCredentials(env,s,"daraz",connection),b.createdAfter);if(await marketplaceConnectionRevision(env,s,"daraz")!==connection)fail("Connection changed.",409);return txn(true,d=>saveDarazPayouts(authorized(d,session),connection,rows));}
    if(api==="/admin/channel-finance-sync"&&["GET","PUT"].includes(method)){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),b.channel);const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),daraz:await marketplaceConnectionRevision(env,s,"daraz"),ebay:await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null};if(method==="GET")return financeSyncView(s,connections);await throttle(db,"channel-finance-sync:"+s.id,12);return txn(true,d=>configureFinanceSync(authorized(d,session),b,connections));}
    if(api==="/admin/tiktok-writes"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"tiktok");if(method==="GET")return tiktokWriteView(s,connection);await throttle(db,"tiktok-writes:"+s.id,12);return txn(true,d=>configureTikTokWrite(authorized(d,session),b,connection));}
    if(api==="/admin/marketplace-replenishment"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),ebay:await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null,daraz:await marketplaceConnectionRevision(env,s,"daraz")};if(method==="GET")return replenishmentView(s,connections);await throttle(db,"marketplace-replenishment:"+s.id,12);return txn(true,d=>configureReplenishment(authorized(d,session),b,connections));}
    if(api==="/admin/channel-reservations"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),ebay:await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null,daraz:await marketplaceConnectionRevision(env,s,"daraz")};if(method==="GET")return reservationView(s,connections);await throttle(db,"channel-reservations:"+s.id,12);return txn(true,d=>setReservation(authorized(d,session),b,connections));}
    if(api==="/admin/channel-stock-ledger"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),ebay:await ebayConnectionMode(env,s)==="production"?await ebayOrderConnectionRevision(env,s):null,daraz:await marketplaceConnectionRevision(env,s,"daraz")};if(method==="GET")return stockLedgerView(s,connections);await throttle(db,"channel-stock-ledger:"+s.id,12);return txn(true,d=>b.action==="restore"?restoreStockReceipt(authorized(d,session),b,connections):b.action==="retry"?retryStockObservation(authorized(d,session),b,connections):configureStockLedger(authorized(d,session),b,connections));}
    if(api==="/admin/other-order-sync"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections=await otherOrderConnections(env,s);if(method==="GET")return otherOrderView(s,connections);await throttle(db,"other-order-sync:"+s.id,12);return txn(true,d=>configureOtherOrderSync(authorized(d,session),b,connections));}
    if(api==="/admin/amazon-writes"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"amazon");if(method==="GET")return amazonWriteView(s,connection);await throttle(db,"amazon-writes:"+s.id,12);return txn(true,d=>{const shop=authorized(d,session);if(b.action==="decrease")return configureAmazonDecrease(shop,b,connection);if(b.action==="queue")return queueAmazonWrite(shop,b,connection);if(b.action==="cancel")return cancelAmazonWrite(shop,b.id,connection);if(b.action==="review")return reviewAmazonWrite(shop,b,connection);fail("Unknown Amazon write action.");});}
    if(api==="/admin/amazon-order-sync"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"amazon");if(method==="GET")return orderSyncView(s,connection);return txn(true,d=>configureOrderSync(authorized(d,session),b,connection));}
    if(api==="/admin/amazon-finance"&&["GET","POST"].includes(method)){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),"amazon");const s=authorized(state,session),connection=await marketplaceConnectionRevision(env,s,"amazon");if(method==="GET")return financeView(s,connection);await throttle(db,"amazon-finance:"+s.id,8);if(!connection)fail("Connect Amazon first.",409);const query=financeRequest(s,connection,b.externalId,b.more===true),result=await readAmazonFinance(env,s,query,connection);if(await marketplaceConnectionRevision(env,s,"amazon")!==connection)fail("Amazon connection changed.",409);return txn(true,d=>saveFinance(authorized(d,session),connection,query,result));}
    if(api==="/admin/account-enumeration"&&method==="POST"){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),b.channel);const shop=authorized(state,session),ch=b.channel,payoutId=b.payoutId,cfg=shop.accountPayoutObservations?.[ch];if(!["amazon","tiktok"].includes(ch)||cfg?.status!=="Observed"||!cfg.connection||await marketplaceConnectionRevision(env,shop,ch)!==cfg.connection)fail("Complete current payout observation first.",409);const p=cfg.rows.find(x=>x.id===payoutId&&x.paid);if(!p)fail("Paid payout not found.",404);await initEnumeration(db);if(b.action==="step"){if(b.confirm!==true)fail("Confirm read-only enumeration.",400);await throttle(db,"account-enumeration:"+shop.id,12);await accountEnumerationStep(env,shop,ch,p,cfg);}const run=await enumerationRun(db,shop,ch,p);return {status:run?.fingerprint===enumerationFingerprint(p,cfg)?run.status:"Not observed",phase:run?.phase||"",updatedAt:run?.updated_at||null};}
    if(api==="/admin/account-payouts"&&["GET","POST","PUT"].includes(method)){if(method!=="GET")requireRegionalFinance(state,authorized(state,session),b.channel);const shop=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok")};if(method==="GET")return accountPayoutView(shop,connections);await throttle(db,"account-payouts:"+shop.id,12);if(method==="PUT")return txn(true,d=>{const current=authorized(d,session);configureAccountPayoutSync(current,b,connections[b.channel]);return accountPayoutView(current,connections);});const p=payoutSyncPlan(shop,b,connections[b.channel]);const result=await fetchAccountPayoutPage(env,shop,p);return txn(true,d=>{const current=authorized(d,session);saveAccountPayoutPage(current,p,result);return accountPayoutView(current,connections);});}
    if(api==="/admin/amazon-orders"&&["GET","POST"].includes(method)){const shop=authorized(state,session);const revision=await marketplaceConnectionRevision(env,shop,"amazon");if(method==="GET")return providerOrderView(shop,revision);await throttle(db,"amazon-order-lookup:"+shop.id,8);if(!revision)fail("Connect Amazon first.",409);const result=await readAmazonOrders(env,shop,b,revision);if(await marketplaceConnectionRevision(env,shop,"amazon")!==revision)fail("Amazon connection changed.",409);return txn(true,d=>saveProviderOrderObservations(authorized(d,session),revision,result));}
    if(api==="/admin/marketplace-operations-review"&&["GET","PUT"].includes(method)){const s=authorized(state,session),connections={amazon:await marketplaceConnectionRevision(env,s,"amazon"),tiktok:await marketplaceConnectionRevision(env,s,"tiktok"),daraz:await marketplaceConnectionRevision(env,s,"daraz"),ebay:await ebayOrderConnectionRevision(env,s),meta:await metaCatalogConnectionRevision(env,s),google:await googleMerchantConnectionRevision(env,s)};if(method==="GET")return operationsView(s,connections);await throttle(db,"marketplace-operations-review:"+s.id,12);return txn(true,d=>resolveOperation(authorized(d,session),b,connections));}
    if(api==="/admin/channel-orders"&&["GET","PUT"].includes(method)){if(method==="PUT")await throttle(db,"channel-orders:"+authorized(state,session).id,20);return txn(method==="PUT",d=>channelOrdersAction(authorized(d,session),method,b));}
    if(api==="/admin/channel-reconciliation"&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(method==="GET"){const v=reconciliationView(shop);const connections=await Promise.all([...new Set(v.rows.map(r=>r.channel))].map(async c=>[c,await marketplaceConnectionRevision(env,shop,c)]));const revisions=Object.fromEntries(connections);return {rows:v.rows.map(r=>{const {connectionRevision,...rest}=r;return {...rest,status:revisions[r.channel]!==connectionRevision?"Reconnect mapping":r.status};})};}await throttle(db,"channel-reconciliation:"+shop.id,20);if(method==="PUT"){if(b.action==="automatic"){const mapping=mappingFor(shop,b.id),revision=await marketplaceConnectionRevision(env,shop,mapping.channel);return txn(true,d=>configureAutoCheck(authorized(d,session),b.id,b.enabled,revision));}if(b.action==="remove")return txn(true,d=>removeMapping(authorized(d,session),b.id));if(b.action!=="add")fail("Unknown mapping action.");const revision=await marketplaceConnectionRevision(env,shop,b.channel);return txn(true,d=>saveMapping(authorized(d,session),b,revision));}if(b.action!=="check")fail("Unknown reconciliation action.");const mapping=mappingFor(shop,b.id),revision=await marketplaceConnectionRevision(env,shop,mapping.channel);if(!revision||revision!==mapping.connectionRevision)fail("Channel credentials changed. Recreate the mapping.",409);const result=await readMarketplaceAction(env,shop,"POST",{channel:mapping.channel,listingId:mapping.listingId});if(await marketplaceConnectionRevision(env,shop,mapping.channel)!==revision)fail("Channel credentials changed during lookup.",409);return txn(true,d=>recordObservation(authorized(d,session),mapping,revision,result));}
    if(api==="/admin/marketplace-oauth"&&["GET","POST"].includes(method)){const s=authorized(state,session);if(method==="GET")return oauthView(env,s);await throttle(db,"marketplace-oauth:"+s.id,8);return oauthAction(env,s,b,token,channelStoreUrl(s,env));}
    if(api==="/admin/marketplace-read"&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(method!=="GET")await throttle(db,api+":"+shop.id,12);return readMarketplaceAction(env,shop,method,b);}
    if(["/admin/google-merchant","/admin/marketplaces"].includes(api)&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(method!=="GET")await throttle(db,api+":"+shop.id,12);const addon=shop.domainAddon,host=addon&&domainEntitled(shop,selfService)?(addon.domain?.status==="Active"?addon.domain.hostname:addon.previousActive?.hostname||""):"";const storeUrl=host?"https://"+host+"/":new URL("/?store="+encodeURIComponent(shop.slug),env.PAGES_ORIGIN).href;return api==="/admin/marketplaces"?marketplaceAction(env,shop,method,b,storeUrl):googleMerchantAction(env,shop,method,b,storeUrl);}
    if(api==="/admin/payout-providers"&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(method==="GET")return payoutView(shop,env);await throttle(db,"affiliate-test-payout:"+shop.id,10);if(method==="PUT")return txn(true,d=>savePayoutConfig(authorized(d,session),env,b));if(b.confirm!==true||!Number.isSafeInteger(b.orderId))fail("Confirm a test transfer for an approved commission.");const attempt=await runAffiliateTestTransfer(env,shop.id,b.orderId,false,session);if(!attempt)fail("No eligible test transfer, or an attempt already exists.",409);return attempt;}
    if(api==="/admin/affiliates"&&["GET","POST"].includes(method))return txn(true,d=>affiliateAdmin(authorized(d,session),b,method));
    if(api==="/admin/growth"&&["GET","POST"].includes(method))return txn(true,d=>adminGrowth(authorized(d,session),b,method));
    if(api==="/admin/marketing-providers"&&["GET","PUT"].includes(method)){const shop=authorized(state,session);if(method==="GET")return marketingProviderView(shop,env);await throttle(db,"marketing-config:"+shop.id,20);return txn(true,d=>saveMarketingProvider(authorized(d,session),env,b));}
    if(api==="/admin/exchange-rates"&&method==="POST"){const shop=authorized(state,session);await throttle(db,"fx-refresh:"+shop.id,10);const rates=await fetchReferenceRates();return txn(true,d=>{const s=authorized(d,session);applyReferenceRates(s,rates);return s.marketRules||[];});}
    if(api==="/admin/marketing-automation"&&["GET","POST"].includes(method))return marketingAction(env,authorized(state,session),method,b);
    if(api==="/admin/fonts"&&method==="POST")return uploadFont(env,authorized(state,session),b);
    if(api==="/admin/design-schedule"&&["GET","POST"].includes(method))return scheduleAction(db,authorized(state,session),method,b);
    if(api==="/admin/search-console"&&["GET","POST"].includes(method))return searchConsole(env,authorized(state,session),method,b);
    if(api==="/admin/design-recovery"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>route(d,["admin","design-recovery"],url.searchParams,method,b,authorized(d,session)));
    if(api==="/admin/retention-report"&&method==="GET")return retentionReport(authorized(state,session),url.searchParams);
    if(api==="/admin/custom-reports/run"&&method==="POST"){const shop=authorized(state,session);await throttle(db,"custom-report:"+shop.id,30);return txn(true,d=>runSavedOrDraftReport(authorized(d,session),b));}
    if(api==="/admin/custom-reports/history"&&method==="GET"){const shop=authorized(state,session);const id=url.searchParams.get("id");return id?reportHistoryResult(shop,id):reportHistory(shop);}
    if(api==="/admin/custom-reports/dashboard"&&method==="GET")return dashboardReports(authorized(state,session));
    if(api==="/admin/custom-reports/snapshots"&&method==="GET")return scheduledSnapshots(authorized(state,session));
    if(api==="/admin/custom-reports"&&method==="GET")return savedReports(authorized(state,session));
    if(api==="/admin/custom-reports"&&method==="POST")return txn(true,d=>changeSavedReport(authorized(d,session),b));
    if(api==="/admin/acquisition-recovery"&&method==="GET")return acquisitionRecoveryReport(db,authorized(state,session),url.searchParams);
    if(api==="/admin/advertising-spend"&&["GET","PUT","POST"].includes(method)){const shop=authorized(state,session);if(method==="GET")return adView(db,shop);await throttle(db,"advertising-spend:"+shop.id,10);if(method==="POST"){if(b.action!=="sync")fail("Choose synchronization action.");const result=await runAdSpend(env,shop,Date.now(),b);return {...await adView(db,shop),syncResult:result};}return configureAds(env,shop,b);}
    if(api==="/admin/acquisition-spend"&&method==="POST"){const shop=authorized(state,session);await throttle(db,"acquisition-spend:"+shop.id,60);return changeAcquisitionSpend(db,shop,b);}
    if(api==="/admin/performance-reports"&&method==="GET")return performanceReport(db,authorized(state,session),url.searchParams);
    if(api==="/admin/financial-reports"&&method==="GET"){const shop=authorized(state,session),report=financialReport(shop,url.searchParams),connections=(shop.automaticExpenses?.enabled?.marketplace||shop.settlementAccounting?.enabled)?{ebay:await ebayConnectionMode(env,shop)==="production"?await ebayOrderConnectionRevision(env,shop):null,amazon:await marketplaceConnectionRevision(env,shop,"amazon"),tiktok:await marketplaceConnectionRevision(env,shop,"tiktok"),daraz:await marketplaceConnectionRevision(env,shop,"daraz")}:{};const ads=shop.automaticExpenses?.enabled?.advertising?await acquisitionAdSpend(db,shop,report):null;const evidence=automaticExpenseReport(shop,report,ads,connections),result={...combineAccounting(shop,report,evidence),automaticExpenses:evidence,settlementAccounting:settlementReport(shop,report,connections)};if(result.accounting.enabled)await observeAccounting(db,shop,result);return {...result,accountingHistory:await accountingHistory(db,shop)};}
    if(api==="/admin/financial-reports"&&method==="POST"){const shop=authorized(state,session);await throttle(db,"financial-accounting:"+shop.id,30);const allowed=["accountingSettings","accountingOverlap","settlementSettings","settlementStatement","automaticExpenseSettings","automaticExpenseStatement","cost","expense","removeExpense"],kind=allowed.includes(b.action)?b.action:"Invalid action";let result;try{result=await txn(true,d=>changeFinancialReport(authorized(d,session),b));}catch(e){try{await accountingAudit(db,shop,kind,"Rejected",{reason:"Validation or transaction failed"});}catch{}throw e;}try{await accountingAudit(db,shop,kind,"Saved",{date:typeof b.date==="string"?b.date.slice(0,10):null,category:typeof b.category==="string"?b.category.slice(0,40):null,choice:["manual","automatic","both","review"].includes(b.choice)?b.choice:null,rows:Array.isArray(b.rows)?b.rows.length:null});}catch{return {...result,auditWarning:"Change saved; audit write unavailable."};}return result;}
    if(api==="/admin/search-analytics"&&method==="GET")return searchReport(db,authorized(state,session),url.searchParams.get("days")==="7"?7:30);
    if(api==="/admin/access"&&method==="GET")await markPresence(db,token,session);
    if(api==="/admin/profile" && ["GET","PUT"].includes(method)){
      const profile=d=>{
        const shop=authorized(d,session);
        if(method==="PUT"){
          if(typeof b.name!=="string"||!b.name.trim()||b.name.length>100)fail("Enter a user name up to 100 characters.");
          shop.adminName=b.name.trim();
        }
        return {name:shop.adminName,email:shop.email,certificateAccess:certificatePaid};
      };
      return method==="PUT" ? transaction(db,true,profile,selector,editSnapshot) : profile(state);
    }
    if(api==="/admin/payment-gateway-catalog"&&method==="GET")return {...merchantGatewayCatalog(state,authorized(state,session)),limits:planLimits(accessShop.plan)};
    if(api==="/admin/payment-providers/test"&&method==="POST"){
      const shop=authorized(state,session);await throttle(db,"payment-test:"+shop.id,10);
      const p=shop.paymentProviders?.find(x=>x.id===b.id&&!x.removedAt);
      if(!p)return testPaymentProvider(state,shop,b,env);
      const record=async status=>txn(true,d=>{const current=authorized(d,session).paymentProviders?.find(x=>x.id===p.id&&!x.removedAt);if(current&&current.updatedAt===p.updatedAt&&current.environment===p.environment){current.guideConnection={status,checkedAt:new Date().toISOString(),environment:p.environment};}});
      let result;try{result=await testPaymentProvider(state,shop,b,env);}catch(e){await record("failed");throw e;}
      if(result.authenticated===true)await record("authenticated");return result;
    }
    if(api==="/admin/payment-providers"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>paymentProviders(d,authorized(d,session),method,b,env));
    if(api==="/admin/payment-gateway"&&["GET","PUT"].includes(method))return txn(method==="PUT",d=>gatewayConfig(d,authorized(d,session),method,b));
    const gatewayRefundMatch=api.match(/^\/admin\/orders\/(\d+)\/gateway-refund$/);
    if(gatewayRefundMatch&&method==="POST"){
      if(!sandboxAvailable(env))fail("Sandbox refunds are DEV-only.",503);
      const shop=authorized(state,session),orderId=Number(gatewayRefundMatch[1]);await throttle(db,"gateway-refund:"+shop.id,10);
      const reserved=await txn(true,d=>reserveRefund(authorized(d,session),orderId,b));if(!reserved.created)return reserved.attempt;
      let verified=false,error="Provider outcome uncertain; do not submit another refund.";
      try{const credentials=await openPaymentCredentials(shop,reserved.provider,env),adapter=paymentAdapter(reserved.provider,credentials),p=reserved.session,a=reserved.attempt,before=p.amount-a.prior,after=before-a.amount;
       if(refundBalance(p,await adapter.fetchStatus(p.transactionId),credentials.apiKey)!==before)throw Error("Prior refund balance mismatch");
       const ack=await adapter.refund(p.transactionId,a.amount,p.currency);validateRefundAck(p,ack,credentials.apiKey,after);
       verified=refundBalance(p,await adapter.fetchStatus(p.transactionId),credentials.apiKey)===after;
      }catch{}
      return txn(true,d=>{const s=authorized(d,session);const result=completeRefund(s,orderId,reserved.attempt.id,verified,error);if(verified)reconcileGrowth(s);return result;});
    }
    if(api==="/admin/region"&&method==="GET")return merchantRegion(state,authorized(state,session),request);
    if(api==="/admin/couriers/catalog"&&method==="GET"){const shop=authorized(state,session);return courierCatalog.filter(c=>courierConfigurationAllowed(state,shop,c.id));}
    if(api==="/admin/couriers/aramex/tracking"&&["GET","PUT"].includes(method)){const shop=authorized(state,session);if(method==="GET")return aramexView(shop);if(!courierConfigurationAllowed(state,shop,"aramex")&&b.enabled!==false)fail("Courier disabled for this country.",409);await throttle(db,"courier-config:"+shop.id,10);return txn(true,d=>saveAramexTracking(authorized(d,session),env,b));}
    const oauthCourier=api.match(/^\/admin\/couriers\/(fedex|ups)\/tracking$/)?.[1];if(oauthCourier&&["GET","PUT"].includes(method)){const shop=authorized(state,session);if(method==="GET")return oauthTrackingView(shop,oauthCourier);if(!courierConfigurationAllowed(state,shop,oauthCourier)&&b.enabled!==false)fail("Courier disabled for this country.",409);await throttle(db,"courier-config:"+shop.id,10);return txn(true,d=>saveOauthTracking(authorized(d,session),env,oauthCourier,b));}
    if(api==="/admin/couriers/dhl/tracking"&&["GET","PUT"].includes(method)){const shop=authorized(state,session);if(method==="GET")return dhlTrackingView(shop);if(!courierConfigurationAllowed(state,shop,"dhl")&&b.enabled!==false)fail("Courier disabled for this country.",409);await throttle(db,"dhl-config:"+shop.id,10);return txn(true,d=>saveDhlTracking(authorized(d,session),env,b));}
    if(api==="/admin/payment-reconciliation"&&method==="GET")return reconciliation(authorized(state,session));
    if(api==="/admin/sandbox-payments/reconcile"&&method==="POST"){
      if(!sandboxAvailable(env))fail("Sandbox payment service unavailable.",503);
      const shop=authorized(state,session);await throttle(db,"sandbox-reconcile:"+shop.id,30);
      const p=shop.sandboxPayments?.find(p=>p.id===b.id);
      if(!p||p.status!=="pending"||!p.transactionId)fail("Pending payment unavailable.",409);
      const provider=shop.paymentProviders?.find(x=>x.id===p.providerId&&x.environment==="sandbox");
      if(!provider)fail("Provider unavailable.",409);
      const credentials=await openPaymentCredentials(shop,provider,env),adapter=paymentAdapter(provider,credentials),evidence=await adapter.fetchStatus(p.transactionId);
      const diagnostic=adapter.diagnostics(p,evidence);
      try{if(!adapter.verifyCapture(p,evidence))return {status:p.status,...diagnostic};}catch(e){if(e.status===409)return {status:p.status,...diagnostic,verificationError:e.message};throw e;}
      return txn(true,d=>{const s=authorized(d,session),current=s.sandboxPayments?.find(x=>x.id===p.id&&x.transactionId===p.transactionId);if(!current)fail("Payment unavailable.",404);
        const done=finishSandboxPayment(s,d,current,provider,evidence,customerCheckout,(s,input)=>{if(input.redeemPoints)reconcileGrowth(s);},undefined,credentials.apiKey);
        return {status:done.status,orderId:done.orderId,...diagnostic};});
    }
    if(api==="/admin/sandbox-payments"&&method==="GET"){const shop=authorized(state,session);return (shop.sandboxPayments||[]).map(p=>({id:p.id,orderId:p.orderId,providerId:p.providerId,adapterId:p.adapterId||shop.paymentProviders?.find(x=>x.id===p.providerId)?.adapterId,providerName:shop.paymentProviders?.find(x=>x.id===p.providerId)?.name,tracker:p.transactionId,amount:p.amount/100,currency:p.currency,status:p.status,verifiedAt:p.verifiedAt,createdAt:p.createdAt,lastAutoCheckAt:p.lastAutoCheckAt,lastAutoDiagnostic:p.lastAutoDiagnostic}));}
    if(api==="/admin/payment-history"&&method==="GET")return paymentHistory(state,authorized(state,session));
    if(api==="/admin/couriers/postex/token"&&method==="PUT"){
      const shop=authorized(state,session);if(!courierConfigurationAllowed(state,shop,"postex"))fail("Courier disabled for this country.",409);const sealed=await sealToken(env,shop.id,b.token);
      return txn(true,d=>{authorized(d,session).postExSecret=sealed;return {configured:true};});
    }
    if(api==="/admin/couriers/automation"&&["GET","PUT"].includes(method)){
      return txn(method==="PUT",d=>{const shop=authorized(d,session);
        if(method==="PUT"){if(b.enabled&&!courierConfigurationAllowed(d,shop,"postex"))fail("Courier disabled for this country.",409);if(typeof b.enabled!=="boolean"||b.tracking!==undefined&&typeof b.tracking!=="boolean")fail("Invalid automation setting.");shop.autoPostEx=b.enabled;if(b.tracking!==undefined)shop.autoPostExTracking=b.tracking;}
        return {enabled:!!shop.autoPostEx,tracking:!!shop.autoPostExTracking,configured:!!shop.postExSecret&&!!env.POSTEX_ENCRYPTION_SECRET};
      });
    }
    const trackMatch=api.match(/^\/admin\/orders\/(\d+)\/sync-tracking$/);
    if(trackMatch&&method==="POST"){const shop=authorized(state,session);await throttle(db,"courier-track:"+shop.id,30);return syncPostExTracking(env,shop.id,Number(trackMatch[1]));}
    const bookingMatch=api.match(/^\/admin\/orders\/(\d+)\/book$/);
    if(bookingMatch&&method==="POST")return bookPostEx(env,authorized(state,session).id,Number(bookingMatch[1]));
    if(api==="/admin/settings"&&method==="GET"){
      const shop=authorized(state,session,renewal);
      return {...route(state,api.slice(1).split("/"),url.searchParams,method,b,shop),postExConfigured:!!shop.postExSecret&&!!env.POSTEX_ENCRYPTION_SECRET,region:merchantRegion(state,shop,request)};
    }
    if(api==="/admin/storefront-visibility"&&method==="PUT"){
      if(isStaffSession(session)||!featureAllowed(grants,"navigation.publish"))fail("Store settings permission required.",403);
      if(typeof b.published!=="boolean"||!Number.isSafeInteger(b.version))fail("Check store visibility and revision.");
      return txn(true,d=>{
        const shop=authorized(d,session);
        if(shop.version!==b.version)fail("Store changed. Refresh before changing visibility.",409);
        if((shop.storefrontPublished!==false)!==b.published){shop.storefrontPublished=b.published;shop.version++;}
        return {published:b.published,version:shop.version};
      });
    }
    if (!adminRoutes[method]?.test(api)) fail("Unavailable.", 404);
    if(api==="/admin/custom-domains"&&method==="PUT"&&b.action==="Connect"){
      const shop=authorized(state,session),domain=shop.domainAddon?.domain;
      if(!domainEntitled(shop,selfService)||!domain||domain.requestId!==b.requestId)fail("Domain request unavailable.",409);
      if(domain.status==="Active")return {...(domainIncluded(shop,selfService)?merchantDomain(state,shop,"GET",{},[],selfService):route(state,["admin","custom-domains"],url.searchParams,"GET",{},shop)),routingReady:domainRoutingReady(env),dnsTarget:domainTarget(env)};
      if(domain.status!=="Pending")fail("Domain request unavailable.",409);
      await throttle(db,"domain-connect:"+shop.id,10);
      const provisioned=await provisionDomain(env,domain);
      const verified=provisioned.ready?await verifyDomain(env,domain):null;
      const result=await txn(true,d=>{
        const current=authorized(d,session),addon=current.domainAddon,live=addon?.domain;
        if(!domainEntitled(current,selfService)||live?.requestId!==domain.requestId||live.hostname!==domain.hostname||live.status!=="Pending")fail("Domain changed. Refresh.",409);
        if(verified&&addon.previousActive){addon.retiredDomains=[...(addon.retiredDomains||[]),{...addon.previousActive,redirect:true,retiredAt:new Date().toISOString()}];delete addon.previousActive;}
        addon.domain={...live,cloudflareId:provisioned.cloudflareId,...(verified?{status:"Active",checkedAt:new Date().toISOString(),checkedCloudflareId:verified.cloudflareId,cloudflareId:verified.cloudflareId,activatedAt:new Date().toISOString()}: {})};
        return domainIncluded(current,selfService)?merchantDomain(d,current,"GET",{},[],selfService):route(d,["admin","custom-domains"],url.searchParams,"GET",{},current);
      });
      return {...result,routingReady:domainRoutingReady(env),dnsTarget:domainTarget(env)};
    }
    if(api==="/admin/custom-domains"&&domainIncluded(authorized(state,session),selfService)){
      const result=await txn(method!=="GET",d=>{const shop=authorized(d,session);if(!domainIncluded(shop,selfService))fail("Domain entitlement changed. Refresh.",409);return merchantDomain(d,shop,method,b,[],selfService);});
      return {...result,routingReady:domainRoutingReady(env),dnsTarget:domainTarget(env)};
    }
    if(api==="/admin/custom-domains"&&method==="PUT"&&b.action==="Purchase"&&!domainRoutingReady(env))
      fail("Custom domain purchases are not available until infrastructure is configured.",503);
    const offlineId=request.headers.get("X-Buildzy-Offline-Id");
    if(offlineId){
      if(method!=="PUT"||!/^\/admin\/(brand|seo\/(store|\d+))$/.test(api)||!/^[a-f0-9-]{36}$/i.test(offlineId)||!Number.isSafeInteger(b.version))fail("Invalid offline edit.");
      const payloadHash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(api+"\n"+JSON.stringify(b)))),x=>x.toString(16).padStart(2,"0")).join("");
      return txn(true,d=>{
        const shop=authorized(d,session);
        const receipts=(shop.offlineEditReceipts||[]).filter(x=>Date.now()-x.at<7*86400000);
        const previous=receipts.find(x=>x.id===offlineId);
        if(previous){if(previous.hash!==payloadHash)fail("Offline edit identifier conflict.",409);return previous.result;}
        if(api==="/admin/settings"&&method==="PUT")validateRegionalCourierSettings(d,shop,b.config);
        const result=route(d,api.slice(1).split("/"),url.searchParams,method,b,shop);
        shop.offlineEditReceipts=[...receipts.slice(-99),{id:offlineId,hash:payloadHash,at:Date.now(),result}];
        return result;
      });
    }
    // Only single-step online edits receive an initial snapshot. Offline
    // receipts above retain their independent transaction and replay checks.
    const result=await txn(method !== "GET", d=>{
      const shop=authorized(d,session,renewal);
      if(api==="/admin/settings"&&method==="PUT")validateRegionalCourierSettings(d,shop,b.config);
      return route(d,api.slice(1).split("/"),url.searchParams,method,b,shop);
    },editSnapshot);
    if(api==="/admin/plans"&&method==="GET"){const policy=(await db.prepare("SELECT plan,feature,enabled FROM package_feature_policy").all()).results||[];return {...result,plans:result.plans.map(p=>({...p,limits:planLimits(p.name),permissions:packageGrants(policy,p.name)})),paymentMethods:result.paymentMethods.filter(m=>m.type!=="api"||subscriptionRuntime(env))};}
    if(api==="/admin/custom-domains")return {...result,routingReady:domainRoutingReady(env),dnsTarget:domainTarget(env),paymentMethods:domainRoutingReady(env)?result.paymentMethods:[]};
    return result;
  }
  const match = api.match(/^\/stores\/([a-z0-9-]+)(?:\/(revision|seo|events|orders|traffic|affiliate-click|search-analytics|performance-event|cart-observation|newsletter|coupon|customer\/google-handoff|customer\/presence|customer\/account|customer\/history|customer\/addresses|customer\/payments|customer\/wishlist|customer\/rewards|customer\/marketing|wholesale|support|mobile-push|ai-shopper|ai-support|abandoned|gift-card|tracking|payment-status|payment-webhook|products\/\d+\/rating))?$/);
  if (!match) fail("Unavailable.", 404);
  const [, slug, action] = match;
  if (!active(bySlug(state, slug))) fail("Store unavailable.", 404);
  if(bySlug(state,slug).storefrontPublished===false&&!["tracking","payment-status","payment-webhook","support","customer/history"].includes(action))fail("Store unavailable.",404);
  const hostMarket=regionalRequestCountry(state,bySlug(state,slug),url.hostname,selfService);
  if(hostMarket&&method==="POST"&&["orders","coupon"].includes(action)){if(b.country&&b.country!==hostMarket)fail("Checkout country must match this regional hostname.",409);b.country=hostMarket;}
  const assertHostMarket=(d,shop)=>{if(hostMarket&&regionalRequestCountry(d,shop,url.hostname,selfService)!==hostMarket)fail("Regional hostname changed.",409);};
  if(action==="ai-support"){if(method!=="POST")fail("Unavailable.",404);const shop=bySlug(state,slug);if(!active(shop))fail("Store unavailable.",404);assertHostMarket(state,shop);await throttle(db,"ai-support:"+shop.id,10);return supportAIReply(env,shop,b);}
  if(action==="ai-shopper"){if(method!=="POST")fail("Unavailable.",404);const shop=bySlug(state,slug);assertHostMarket(state,shop);await throttle(db,"ai-shopper:"+shop.id,10);if(!await shopperEnabled(env,shop.id))fail("Shopping assistant unavailable.",404);const catalog=await publicApi("/stores/"+slug,"GET",{});return shopRecommendations(env,shop,catalog,b,hostMarket);}
  if(action==="wholesale"){if(method!=="POST")fail("Unavailable.",404);if(hostMarket&&hostMarket!=="PK")fail("Wholesale is available for Pakistan only.",409);await throttle(db,"wholesale:"+slug,120);const user=await verifiedFirebaseUser(env,b.firebaseIdToken);if(!user.verified)fail("Verify your email.",403);return txn(["apply","request","cancel","order"].includes(b.operation),d=>{const shop=bySlug(d,slug);if(!active(shop))fail("Store unavailable.",404);assertHostMarket(d,shop);if(shop.storefrontPublished===false)fail("Store unavailable.",404);if(!googleCustomerAllowed(shop.brand.homepage?.customerAuth,user.provider)||!shop.customerAccounts?.some(c=>c.uid===user.uid))fail("Sign in to this store first.",401);return wholesaleCustomer(shop,d,user,b);});}
  if(action==="mobile-push"){if(method!=="POST")fail("Unavailable.",404);await throttle(db,"mobile-push:"+slug,60);const user=await verifiedFirebaseUser(env,b.firebaseIdToken),shop=bySlug(state,slug);if(!active(shop)||!user.verified||!googleCustomerAllowed(shop.brand.homepage?.customerAuth,user.provider)||!shop.customerAccounts?.some(c=>c.uid===user.uid))fail("Sign in to this store first.",401);assertHostMarket(state,shop);return managePush(db,env,shop,"customer",user.uid,b);}
  if(action==="support"){if(method!=="POST")fail("Unavailable.",404);await throttle(db,"support:"+slug,120);let user=null;if(b.firebaseIdToken){user=await verifiedFirebaseUser(env,b.firebaseIdToken);if(!user.verified)fail("Verify your email.",403);}const write=["create","reply","close","reopen"].includes(b.operation);return txn(write,d=>{const s=bySlug(d,slug);if(!active(s))fail("Store unavailable.",404);assertHostMarket(d,s);if(user&&(!googleCustomerAllowed(s.brand.homepage?.customerAuth,user.provider)||!s.customerAccounts?.some(a=>a.uid===user.uid)))fail("Sign in to this store first.",401);return customerSupport(s,b,user);});}
  const paymentShop=()=>bySlug(state,slug);
  const paymentPrepare=(s,input)=>{if(input.redeemPoints)reconcileGrowth(s);};
  if((action==="payment-status"||action==="payment-webhook")&&method==="POST"){
    if(!sandboxAvailable(env))fail("Sandbox payment service unavailable.",503);
    await throttle(db,"sandbox-status:"+slug,180);
    const shop=paymentShop(),webhook=action==="payment-webhook";
    const pending=webhook?shop.sandboxPayments?.find(p=>p.transactionId===b.data?.tracker):b.access?findSandboxPayment(shop,b.id,b.access):findSandboxReturn(shop,b.id,b.tracker);
    if(!pending)fail("Payment unavailable.",404);
    // Already finalized payments are read-only receipts; no new provider call or charge.
    if(!webhook&&pending.status!=="pending")return sandboxStatus(shop,pending,!!b.access);
    const provider=shop.paymentProviders?.find(p=>p.id===pending.providerId&&p.environment==="sandbox");
    if(!provider)fail("Payment provider unavailable.",409);
    const credentials=await openPaymentCredentials(shop,provider,env),adapter=paymentAdapter(provider,credentials);
    let event;
    if(webhook){if(b.type==="payment.refunded"){event=await signedSafepayEvent(webhookRaw,request.headers.get("X-SFPY-SIGNATURE"),credentials.webhookSecret);return txn(true,d=>{const s=bySlug(d,slug),p=s.sandboxPayments?.find(x=>x.id===pending.id&&x.transactionId===pending.transactionId),cfg=s.paymentProviders?.find(x=>x.id===provider.id&&x.environment===provider.environment);if(!p||JSON.stringify(cfg)!==JSON.stringify(provider))fail("Refund provider changed.",409);return recordSafepayRefundEvent(s,p,event,credentials.apiKey);});}event=await adapter.verifyWebhook(webhookRaw,request.headers,pending);if(!event)return {received:true};}
    if(pending.status!=="pending")return webhook?{received:true}:sandboxStatus(shop,pending,!!b.access);
    const data=await adapter.fetchStatus(pending.transactionId);
    const diagnostic=adapter.diagnostics(pending,data);
    if(!adapter.verifyCapture(pending,data)){
      if(webhook)return {received:true};
      const resumable=!!b.access&&!!sandboxCheckoutOrigin(shop,env,url.origin)&&canResumeEmbedded(pending,data,credentials.apiKey);
      if(b.resumeEmbedded===true||b.startEmbedded===true){
        if(!resumable)fail("Payment cannot be resumed safely. Check its status before paying again.",409);
        if(b.startEmbedded===true){
          return txn(true,d=>{const p=findSandboxPayment(bySlug(d,slug),pending.id,b.access);if(p.status!=="pending"||p.checkoutMode!=="embedded"||p.embeddedSubmitted||p.transactionId!==pending.transactionId)fail("Payment has already started. Check payment status.",409);p.embeddedSubmitted=true;return {started:true};});
        }
        return {status:"pending",...await adapter.checkoutDescriptor(pending)};
      }
      return {...sandboxStatus(shop,pending,!!b.access),...(resumable?{resumeEmbedded:true}:{}),providerState:diagnostic.providerState,nextAction:diagnostic.nextAction};
    }
    return txn(true,d=>{
      const s=bySlug(d,slug),p=s.sandboxPayments?.find(p=>p.id===pending.id&&p.transactionId===pending.transactionId);
      if(!p)fail("Payment unavailable.",404);
      const done=finishSandboxPayment(s,d,p,provider,data,customerCheckout,paymentPrepare,event,credentials.apiKey);
      return webhook?{received:true}:sandboxStatus(bySlug(d,slug),done,!!b.access);
    });
  }
  if(action==="affiliate-click"&&method==="POST"){const shop=bySlug(state,slug);if(shop.brand.homepage?.advancedStore?.consent?.enabled&&b.analyticsConsent!==true)return {recorded:false};await throttle(db,"affiliate-click:"+shop.id,120);return txn(true,d=>{const s=bySlug(d,slug);if(!active(s))fail("Store unavailable.",404);return recordAffiliateClick(s,b);});}
  if(action==="cart-observation"&&method==="POST"){const shop=bySlug(state,slug);if(!active(shop))fail("Store unavailable.",404);await throttle(db,"cart-observation:"+shop.id,240);return recordCart(db,shop,b);}
  if(action==="performance-event"&&method==="POST"){const shop=bySlug(state,slug);if(!active(shop))fail("Store unavailable.",404);await throttle(db,"performance:"+shop.id,240);return recordPerformance(db,shop,b);}
  if(action==="search-analytics"&&method==="POST"){const shop=bySlug(state,slug);if(shop.brand.homepage?.advancedStore?.consent?.enabled&&b.analyticsConsent!==true)return {recorded:false};await throttle(db,"search:"+shop.id,120);return recordSearch(db,shop,b);}
  if(action==="customer/google-handoff"&&method==="POST"){
    const shop=bySlug(state,slug),origin=handoffOrigin(b.origin),host=origin?new URL(origin).hostname:"",addon=shop.domainAddon;
    const entitled=domainEntitled(shop,selfService);
    const primary=entitled?(addon?.domain?.status==="Active"?addon.domain.hostname:addon?.previousActive?.hostname||""):"";
    const region=host?regionalHostRoute(state,host,selfService):null;
    const allowed=active(shop)&&shop.brand.homepage?.customerAuth?.enabled!==false&&cleanCustomerAuth(shop.brand.homepage?.customerAuth).googleEnabled&&!!origin&&!!host&&((primary===host)||(region?.shop?.id===shop.id&&region.hostname===host));
    if(!allowed)fail("Google sign-in is unavailable for this store domain.",403);
    await throttle(db,"google-handoff:"+shop.id+":"+String(request.headers.get("CF-Connecting-IP")||"unknown").slice(0,80),30);
    if(b.operation==="issue"){if(url.origin!==env.PAGES_ORIGIN)fail("Use the platform authentication gateway.",403);const user=await verifiedFirebaseUser(env,b.firebaseIdToken);if(!user.verified||user.provider!=="google.com")fail("Google identity could not be verified.",401);}
    else if(b.operation==="redeem"){if(url.origin!==origin)fail("Return domain mismatch.",403);}
    else fail("Invalid Google sign-in operation.",400);
    return customerGoogleHandoff(db,{operation:b.operation,storeId:shop.id,origin,verifier:b.verifier,code:b.code,token:b.firebaseIdToken,allowed});
  }
  if(action==="customer/presence"&&method==="POST"){const shop=bySlug(state,slug),user=await verifiedFirebaseUser(env,b.firebaseIdToken);if(!active(shop)||!user.verified||!googleCustomerAllowed(shop.brand.homepage?.customerAuth,user.provider)||!shop.customerAccounts?.some(a=>a.uid===user.uid))fail("Sign in to this store first.",401);await throttle(db,"presence:"+shop.id+":"+user.uid,12);const key=await tokenHash(b.firebaseIdToken);await extraPresenceTable(db);if(b.operation==="logout"){await db.prepare("DELETE FROM user_presence WHERE role=? AND store_id=? AND actor=? AND session_key=?").bind("customer",shop.id,user.uid,key).run();await recordActivity(db,"customer",shop.id,user.uid,"Logout");return {recorded:true};}const prior=await db.prepare("SELECT last_seen FROM user_presence WHERE role=? AND store_id=? AND actor=? AND session_key=?").bind("customer",shop.id,user.uid,key).first();if(!prior)await recordActivity(db,"customer",shop.id,user.uid,"Session observed");await extraPresence(db,"customer",shop.id,user.uid,key);return {recorded:true};}
  if (action==="customer/account" || action==="customer/history" || action==="customer/addresses" || action==="customer/payments" || action==="customer/wishlist" || action==="customer/rewards" || action==="customer/marketing") {
    if(method!=="POST")fail("Unavailable.",404);
    await throttle(db,"customer:"+slug,120);
    const user=await verifiedFirebaseUser(env,b.firebaseIdToken);
    if(!user.verified)fail("Verify your Firebase email before signing in.",403);
    return txn(action==="customer/rewards"||action==="customer/marketing"&&b.operation==="save"||action==="customer/account"||(["customer/addresses","customer/payments","customer/wishlist"].includes(action)&&b.operation!=="list"),d=>{
      const shop=bySlug(d,slug);
      if(!active(shop))fail("Store unavailable.",404);
      if(!googleCustomerAllowed(shop.brand.homepage?.customerAuth,user.provider))fail("Google sign-in is disabled for this store.",403);
      if(action==="customer/account"){
        if(shop.brand.homepage?.customerAuth?.enabled===false)fail("Customer accounts are disabled for this store.",409);
        shop.customerAccounts??=[];
        let account=shop.customerAccounts.find(c=>c.uid===user.uid);
        if(!account){
          account={uid:user.uid,email:user.email,createdAt:new Date().toISOString()};
          shop.customerAccounts.push(account);
        }else account.email=user.email;
        return {email:account.email,createdAt:account.createdAt};
      }
      const account=shop.customerAccounts?.find(c=>c.uid===user.uid);
      if(!account)fail("Sign in to this store first.",401);
      if(action==="customer/marketing")return preferences(shop,account,user,b);
      if(action==="customer/rewards")return b.operation?.startsWith("affiliate:")?customerAffiliate(shop,account,{...b,operation:b.operation.slice(10)}):customerGrowth(shop,account,b);
      if(action==="customer/wishlist"){const ids=(account.wishlist||[]).filter(id=>shop.products.some(p=>p.id===id&&p.published!==false));if(b.operation==="list")return {ids};if(!["add","remove"].includes(b.operation)||!Number.isSafeInteger(b.id))fail("Invalid wishlist operation.");if(b.operation==="add"&&!shop.products.some(p=>p.id===b.id&&p.published!==false))fail("Product unavailable.",404);account.wishlist=b.operation==="add"?[...new Set([...ids,b.id])].slice(-200):ids.filter(id=>id!==b.id);return {ids:account.wishlist};}
      if(action==="customer/payments"){
        if(b.operation==="list")return {method:account.paymentPreference||""};
        if(b.operation==="remove"){delete account.paymentPreference;return {method:""};}
        if(b.operation!=="save"||typeof b.method!=="string"||!shop.config.payments.some(p=>p.enabled&&p.name===b.method))fail("Choose an enabled payment method.");
        account.paymentPreference=b.method;return {method:b.method};
      }
      if(action==="customer/addresses"){
        const rows=account.addresses||[];
        if(b.operation==="list")return rows;
        if(b.operation==="remove"){account.addresses=rows.filter(a=>a.id!==b.id);return account.addresses;}
        if(b.operation!=="save")fail("Invalid address action.");
        const fields={label:80,customerName:160,phone:32,city:160,address:600};const input={};
        for(const [key,max] of Object.entries(fields)){if(typeof b[key]!=="string"||!b[key].trim()||b[key].length>max)fail("Complete address details.");input[key]=b[key].trim();}
        const old=b.id&&rows.find(a=>a.id===b.id);if(b.id&&!old)fail("Address unavailable.",404);
        if(!old&&rows.length>=10)fail("Maximum 10 saved addresses.",409);
        account.addresses=[...rows.filter(a=>a.id!==b.id),{...input,id:old?.id||crypto.randomUUID()}];return account.addresses;
      }
      return shop.orders.filter(o=>o.customerUid===user.uid).map(o=>customerOrderView(o,true));
    });
  }
  if(action==="abandoned"&&method==="POST"){
    await throttle(db,"abandoned:"+slug,120);
    if(b.consent!==true||typeof b.id!=="string"||!/^[a-f0-9-]{36}$/i.test(b.id)||typeof b.phone!=="string"||!/^\+?[0-9 ()-]{7,24}$/.test(b.phone)||!Array.isArray(b.items)||!b.items.length||b.items.length>50)fail("Check recovery consent and details.");
    const saved=await txn(true,d=>{
      const shop=bySlug(d,slug);if(!active(shop))fail("Store unavailable.",404);
      if(shop.orders.some(o=>o.requestId===b.id))return {saved:false};
      const items=b.items.map(i=>{const p=shop.products.find(p=>p.id===i.productId);if(!p||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>10000)fail("Check bag.");return {productId:p.id,productName:p.name,quantity:i.quantity};});
      const prior=(shop.abandonedCheckouts||[]).find(r=>r.id===b.id);const valueMinor=items.reduce((n,i)=>{const p=shop.products.find(p=>p.id===i.productId);return n+Math.round((p.salePrice??p.price)*100)*i.quantity;},0);
      shop.abandonedCheckouts=(shop.abandonedCheckouts||[]).filter(r=>r.id!==b.id&&Date.now()-Date.parse(r.updatedAt)<30*86400000).slice(-199);
      shop.abandonedCheckouts.push({id:b.id,phone:b.phone,items,smsConsent:b.smsConsent===true,firstObservedAt:prior?.firstObservedAt||prior?.updatedAt||new Date().toISOString(),valueMinor:Number.isSafeInteger(valueMinor)?valueMinor:null,updatedAt:new Date().toISOString()});return {saved:true};
    });if(saved.saved)await queueRecovery(env,bySlug(state,slug),{id:b.id,phone:b.phone,smsConsent:b.smsConsent===true}).catch(err=>console.error("Recovery queue unavailable",err.message));return saved;
  }
  if(action==="gift-card"&&method==="POST"){
    await throttle(db,"gift-card:"+slug,60);
    const code=typeof b.code==="string"?b.code.replace(/\s/g,"").toUpperCase():"";
    if(!/^[A-F0-9]{32}$/.test(code))fail("Gift card unavailable.",404);
    const card=bySlug(state,slug).giftCards?.find(c=>c.enabled&&c.code===code);
    if(!card)fail("Gift card unavailable.",404);return {balance:card.balance};
  }
  if(action==="tracking"){
    if(method!=="POST")fail("Unavailable.",404);
    await throttle(db,"tracking:"+slug,120);
    if(!Number.isSafeInteger(b.orderId)||typeof b.code!=="string"||!/^\w[\w-]{30,80}$/.test(b.code))fail("Order or tracking code unavailable.",404);
    return txn(false,d=>{
      const shop=bySlug(d,slug);
      const order=active(shop)&&shop.orders.find(o=>matchesRecoveredOrderId(shop,o,b.orderId)&&o.trackingCode===b.code);
      if(!order)fail("Order or tracking code unavailable.",404);
      return customerOrderView(order,false);
    });
  }
  if (action === "traffic" && method === "POST")
    {
      if(b.campaignClick!==undefined)await throttle(db,"campaign-click:"+slug,120);
      return publicApi(api, method, {id:b.id,campaignClick:b.campaignClick,analyticsConsent:b.analyticsConsent===true});
    }
  if (action === "events" && method === "GET")
    return { sse: true };
  if(action==="coupon"&&method==="POST"){
    await throttle(db,"feedback:"+slug,120);
    let customer=null;if(b.firebaseIdToken){customer=await verifiedFirebaseUser(env,b.firebaseIdToken);if(!customer.verified||!googleCustomerAllowed(bySlug(state,slug).brand.homepage?.customerAuth,customer.provider)||!bySlug(state,slug).customerAccounts?.some(c=>c.uid===customer.uid))fail("Sign in to this store first.",401);}
    return publicApi(api,method,{code:b.code,automatic:b.automatic===true,items:b.items,country:b.country,customerUid:customer?.uid||null});
  }
  if (action === "orders" && method === "POST") {
    await throttle(db, "orders:" + slug, 180);
    const order = Object.fromEntries(
      ["customerName", "phone", "city", "address", "paymentMethod", "paymentReference",
       "country", "fulfillment", "expectedTotal", "newsletterCode", "couponCode", "giftCardCode", "redeemPoints", "affiliateCode", "requestId", "items"].map((key) => [key, b[key]]));
    order.socialAttribution=normalizeSocialAttribution(b.socialAttribution);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(order.requestId) ||
        !Array.isArray(order.items) || order.items.length > 100 || !Number.isFinite(order.expectedTotal))
      fail("Check order details.");
    let customer=null;
    if(b.firebaseIdToken){
      customer=await verifiedFirebaseUser(env,b.firebaseIdToken);
      if(!customer.verified)fail("Verify your Firebase email before signing in.",403);
    }
    if(b.providerId){
      const checkoutOrigin=sandboxCheckoutOrigin(bySlug(state,slug),env,url.origin);
      if(!checkoutOrigin)fail("Sandbox payment service unavailable on this storefront.",503);
      const result=await txn(true,d=>{
        const shop=bySlug(d,slug);
        assertHostMarket(d,shop);if(shop.storefrontPublished===false)fail("Store unavailable.",404);if(!active(shop)||!sandboxCheckoutOrigin(shop,env,checkoutOrigin))fail("Store unavailable.",404);
        if(requiresCustomerLogin(shop.brand.homepage?.customerAuth)&&!customer)fail("Sign in before placing an order.",409);
        if(customer&&(!googleCustomerAllowed(shop.brand.homepage?.customerAuth,customer.provider)||!shop.customerAccounts?.some(c=>c.uid===customer.uid)))fail("Sign in to this store first.",401);
        const method=sandboxMethods(shop,env,d).find(p=>p.providerId===b.providerId&&p.name===order.paymentMethod&&gatewaySupportsMarket(p.adapterId,order.country,"PKR"));
        if(!method)fail("Gateway unavailable.",409);
        const provider=shop.paymentProviders.find(p=>p.id===method.providerId);
        const input={...order,socialAttribution:metaCheckoutSettings(shop).enabled?order.socialAttribution:null,customerUid:customer?.uid||null,customerEmail:customer?.email||null};
        if(!shop.sandboxPayments?.some(p=>p.id===input.requestId))rejectBlockedCheckout(shop,input);
        return {...beginSandboxPayment(shop,d,input,provider,b.paymentAccess,(s,w,i)=>requireRegionalDispatch(d,shop,customerCheckout(s,w,i)),paymentPrepare),provider};
      });
      const {session:payment,provider}=result;
      if(payment.status==="paid"||payment.status==="review")return {paymentPending:true,paymentId:payment.id};
      if(!result.created&&payment.status!=="pending")fail("Payment session is not ready. Check payment status before creating another bag.",409);
      let client;
      try{client=paymentAdapter(provider,await openPaymentCredentials(bySlug(state,slug),provider,env));}catch(e){if(result.created)await txn(true,d=>{const p=findSandboxPayment(bySlug(d,slug),payment.id,b.paymentAccess);if(p.status==="creating"){p.status="failed";delete p.input;}});throw e;}
      let tracker=payment.transactionId,providerShopperId=payment.providerShopperId;
      if(result.created){
        try{const session=await client.createSession({...payment,status:"created"});tracker=session.transactionId;providerShopperId=session.providerShopperId;}
        catch(e){await txn(true,d=>{const p=findSandboxPayment(bySlug(d,slug),payment.id,b.paymentAccess);if(p.status==="creating"){p.status="failed";delete p.input;}});fail("Safepay could not create payment. "+(e?.message?.startsWith("Safepay guest shopper creation failed:")?e.message+" ":"")+"Start a new bag.",502);}
        await txn(true,d=>{const p=findSandboxPayment(bySlug(d,slug),payment.id,b.paymentAccess);if(p.status!=="creating")fail("Payment session changed.",409);p.transactionId=tracker;if(providerShopperId)p.providerShopperId=providerShopperId;p.status="pending";});
      }
      if(payment.checkoutMode==="embedded"&&!result.created)return {paymentPending:true,paymentId:payment.id,resumeRequired:true};
      const callback=new URL(checkoutOrigin===env.PAGES_ORIGIN?"/index.html":"/",checkoutOrigin);if(checkoutOrigin===env.PAGES_ORIGIN)callback.searchParams.set("store",slug);callback.searchParams.set("buildzyPayment",payment.id);
      return {paymentPending:true,paymentId:payment.id,adapterId:client.id,...await client.checkoutDescriptor({...payment,transactionId:tracker,providerShopperId},{successUrl:callback.href,cancelUrl:callback.href,trustedStoreOrigin:checkoutOrigin})};
    }
    const placed=await transaction(db,true,d=>{
      const shop=bySlug(d,slug);
      if(shop.sandboxPayments?.some(p=>p.id===order.requestId&&p.status!=="failed"))fail("This bag has a gateway payment in progress.",409);
      if(!active(shop))fail("Store unavailable.",404);
      if(requiresCustomerLogin(shop.brand.homepage?.customerAuth)&&!customer)fail("Sign in before placing an order.",409);
        if(customer&&(!googleCustomerAllowed(shop.brand.homepage?.customerAuth,customer.provider)||!shop.customerAccounts?.some(c=>c.uid===customer.uid)))fail("Sign in to this store first.",401);
      assertHostMarket(d,shop);if(shop.storefrontPublished===false)fail("Store unavailable.",404);const prior=shop.orders.find(o=>o.requestId===order.requestId);
      if(prior&&(prior.customerUid||null)!==(customer?.uid||null))fail("Order request unavailable.",409);
      if(!prior)rejectBlockedCheckout(shop,order);
      // Use the existing transactional checkout rather than duplicating inventory logic.
      if(order.redeemPoints)reconcileGrowth(shop);const placed=customerCheckout(shop,d,{...order,customerUid:customer?.uid||null,customerEmail:customer?.email||null});return prior?placed:requireRegionalDispatch(d,shop,placed);
    },selector,null,true);
    const merchant=bySlug(state,slug);
    if(merchant?.autoPostEx&&!fraudHeld(placed)&&placed.courier==="PostEx"&&(placed.isCod||placed.paymentVerified)&&placed.booking==="Unbooked"){
      try{await bookPostEx(env,merchant.id,placed.id);}catch{/* Order remains valid; merchant can review booking. */}
    }
    return Object.fromEntries(
      ["id", "orderNumber","createdAt","status","address","city","items","total", "shipping", "tax", "country", "fulfillment", "subtotal", "newsletterDiscount", "couponDiscount", "couponCode", "loyaltyDiscount", "loyaltyPoints", "paymentMethod", "trackingCode", "giftCardAmount"]
        .map((key) => [key, placed[key]]));
  }
  if ((method === "GET" && (!action || action === "seo" || action === "revision" || action.endsWith("/rating"))) ||
      (method === "POST" && (action === "newsletter" || action === "coupon" || action?.endsWith("/rating")))) {
    if (method === "POST") await throttle(db, "feedback:" + slug, 120);
    const result=await publicApi(api, method, b);
    if(method==="GET"&&action==="seo"&&hostMarket){const shop=bySlug(state,slug),rule=shop.marketRules?.find(r=>r.country===hostMarket&&r.enabled);if(rule){result.products=(result.products||[]).filter(p=>marketProductAllowed(rule,p.id)).map(p=>({...p,salePrice:marketPrice(rule,p)}));}}
    if(method==="GET"&&!action&&result?.brand){result.regionalDomainCountry=hostMarket;const shop=bySlug(state,slug),checkoutOrigin=sandboxCheckoutOrigin(shop,env,url.origin);if(checkoutOrigin)result.payments=[...(result.payments||[]),...sandboxMethods(shop,env,state).map(p=>({...p,checkoutOrigin}))];}
    if(method==="GET"&&!action&&result?.brand){const shop=bySlug(state,slug);result.aiShopperAvailable=await shopperEnabled(env,shop.id);result.aiSupportAvailable=await supportAIEnabled(env,shop);}
    if(method==="GET"&&!action&&result?.brand){result.brand.customerGoogleClientId=cleanCustomerAuth(result.brand.homepage?.customerAuth).googleEnabled?portalGoogleClientId:"";result.brand.customerGoogleAuthOrigin=env.PAGES_ORIGIN||"";}
    return result;
  }
  fail("Unavailable.", 404);
}
const environmentOf=env=>env.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"&&env.FIREBASE_PROJECT_ID==="buildzy-dev"?"dev":env.PAGES_ORIGIN==="https://storeengine-qa-web.pages.dev"&&env.FIREBASE_PROJECT_ID==="buildzy-qa"?"qa":"production";
// Keep a burst of catalog reads from monopolizing an isolate during saves.
// Only counters cross request boundaries. Each request owns its timers
// and all D1 work. A bounded wait fails open under sustained load.
const adminListingLoad=new WeakMap(), publicListingLoad=new WeakMap();
const settingsReads=new WeakMap(),editing=new WeakMap(),publishing=new WeakMap();
// Only suppress duplicate optional work. Each reader still obtains and
// validates its own snapshot. No pending I/O crosses request boundaries.
async function publishListing(db,full,shop,kind){
  const binding=bindingKey(db);
  let active=publishing.get(binding);
  if(!active)publishing.set(binding,active=new Set());
  const key=JSON.stringify([full.generation,full.revision,shop.id,kind]);
  if(active.has(key))return;
  active.add(key);
  try{
    if(!full.generation)await publishStoreModel(db,full.revision,full.data);
    await publishEntityPage(db,full.revision,full.data,shop,kind);
  }finally{active.delete(key);}
}
// Only anonymous, complete public catalog responses are retained. Key by
// concrete D1 binding, host, slug and release settings. Never cache headers,
// identity, pending promises or workspace snapshots.
const catalogEncoder=new TextEncoder();
const recentCatalogReads=new WeakMap(),publicCatalogs=new WeakMap(),catalogBuilds=new WeakMap();
async function publicCatalogWindow(request,url,env,allowed,origin,gate){
  if(request.method!=="GET"||!env.PAGES_ORIGIN||!allowed.length||
    (origin&&!allowed.includes(origin))||env.AI_CENTER_ENABLED==="true"||
    url.search||request.headers.has("Authorization")||request.headers.has("Cookie")||
    !/^\/api\/stores\/[a-z0-9-]+$/.test(url.pathname))return null;
  // The origin has no path. Keep deployment fields on the entry so
  // matching them does not require allocating a JSON key per request.
  const db=bindingKey(env.DB),key=url.origin+url.pathname;
  let entries=publicCatalogs.get(db);
  if(!entries)publicCatalogs.set(db,entries=new Map());
  const cached=entries.get(key);
  const item=cached && cached.pages===env.PAGES_ORIGIN && cached.project===env.FIREBASE_PROJECT_ID &&
    cached.client===env.GOOGLE_CLIENT_ID ? cached : null;
  // Read both version markers from one snapshot on a warm partition.
  // A removed partition table must go back through generation discovery.
  let meta,generation;
  if(item){
    try{
      if(item.partitioned){
        meta=await env.DB.prepare("SELECT revision,write_token,(SELECT generation FROM partition_mode WHERE id=1) AS generation,(SELECT enabled FROM tenant_maintenance WHERE store_id=?) AS held FROM workspace_meta WHERE id=1").bind(item.id).first();
        generation=meta?.generation||null;
      }else{
        // Always rediscover switches to partitioned storage. Read the
        // Legacy version and maintenance status in a single statement.
        generation=await activeGeneration(env.DB);
        meta=await env.DB.prepare("SELECT revision,write_token,(SELECT enabled FROM tenant_maintenance WHERE store_id=?) AS held FROM workspace_meta WHERE id=1").bind(item.id).first();
      }
    }catch(e){if(!/no such table:\s*(?:partition_mode|tenant_maintenance)\b/i.test(String(e)))throw e;}
  }
  if(!meta){
    generation=await activeGeneration(env.DB);
    meta=await env.DB.prepare("SELECT revision,write_token FROM workspace_meta WHERE id=1").first();
  }
  if(!meta?.write_token)return null;
  if(item && item.generation===generation && item.revision===meta.revision &&
    item.token===meta.write_token && Date.now()<item.until){
    // A warm catalog also checks the tenant hold in this same read.
    // Use the canonical gate for a fallback or a reported hold.
    if(meta.held===undefined || meta.held===1)await gate(item.id,false);
    if(Date.now()<item.until){
      // Construct fresh headers per request. Origin was checked above.
      const headers={"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
      if(origin)headers["Access-Control-Allow-Origin"]=origin;
      return {response:new Response(item.body,{headers})};
    }
  }
  const now=Date.now();
  return {save(shop,snapshot,body){
    if(!shop||snapshot.revision!==meta.revision||(snapshot.generation||null)!==(generation||null)||
      body.length>160000||!active(shop)||shop.storefrontPublished===false)return;
    let until=Math.min(now+10000,now-now%60000+60000,shop.expiresAt?Date.parse(shop.expiresAt):Infinity);
    for(const p of shop.products||[])if(p.publishAt&&Date.parse(p.publishAt)>now)until=Math.min(until,Date.parse(p.publishAt));
    if(until>Date.now()){
      if(entries.size>=24)entries.delete(entries.keys().next().value);
      // A fresh Response copies the bytes. Do not retain request objects,
      // streams or origin-specific response headers in this cache.
      entries.set(key,{generation,revision:meta.revision,token:meta.write_token,
        pages:env.PAGES_ORIGIN,project:env.FIREBASE_PROJECT_ID,client:env.GOOGLE_CLIENT_ID,
        partitioned:!!generation,id:shop.id,body:catalogEncoder.encode(body),until});
    }
  }};
}
async function serveRequest(request,env,requestUrl){
  if(!env.DB)return worker.handle(request,env);
  if(request.method!=="GET"){
    if(request.method!=="PUT" || !new URL(request.url).pathname.startsWith("/api/admin/"))
      return worker.handle(request,env);
    const db=bindingKey(env.DB);
    editing.set(db,(editing.get(db)||0)+1);
    try{return await worker.handle(request,env);}
    finally{editing.set(db,editing.get(db)-1);}
  }
  const parsed=requestUrl,path=parsed.pathname;
  if(path==="/api/admin/settings"){
    const db=bindingKey(env.DB);
    settingsReads.set(db,(settingsReads.get(db)||0)+1);
    try{return await worker.handle(request,env,parsed);}
    finally{settingsReads.set(db,settingsReads.get(db)-1);}
  }
  if(path!=="/api/admin/products" && !/^\/api\/stores\/[a-z0-9-]+$/.test(path))
    return worker.handle(request,env);
  // Browsers must not queue behind an unrelated admin inventory burst.
  const db=bindingKey(env.DB),admin=path==="/api/admin/products";
  // Give concurrent Studio reads a turn without prolonged polling per
  // shopper. Followers yield to their own catalog builder below.
  // Avoid repeating Studio scheduling waits on immediate follow-up
  // reads. This hint never supplies data or skips a freshness check.
  const recent=recentCatalogReads.get(db);
  if(!admin && settingsReads.get(db)>=3 && !(recent?.get(path)>Date.now())){
    // Yield to the settings read, versioned save and preview, with a
    // fixed cap so a steady stream of edits cannot block the catalog.
    for(let i=0;i<4 && (settingsReads.get(db)>0 || editing.get(db)>0);i++)
      await new Promise(resolve=>setTimeout(resolve,1));
  }
  const listingLoad=admin?adminListingLoad:publicListingLoad;
  let load=listingLoad.get(db);
  if(!load)listingLoad.set(db,load={active:0});
  // A wave of already queued reads can otherwise drain between I/O
  // callbacks even when the instantaneous active counter looks low.
  const burst=load.active>=(admin?4:8);
  // Spread synchronized readers over short turns. In particular, a
  // backlog of storefront timers must not drain in one uninterrupted
  // wave while inventory is waiting on session and snapshot I/O.
  const queued=load.waiting||0;
  load.waiting=queued+1;
  try{
    const waves=burst?Math.min(8,Math.floor(queued/64)):0;
    for(let turn=0;turn<24;turn++){
      const yieldToEdits=burst && turn<3 && editing.get(db)>0;
      const yieldToInventory=!admin && turn<waves && adminListingLoad.get(db)?.active>0;
      if(!yieldToEdits && !yieldToInventory && load.active<(admin?64:96))break;
      await new Promise(resolve=>setTimeout(resolve,yieldToEdits?4:Math.min(8,turn+1)));
    }
  }finally{load.waiting--;}
  // Give one anonymous request a short head start to populate a cold
  // catalog. Followers still perform independent authorization, expiry,
  // maintenance and revision checks. Never share a promise or a Response.
  let builds,leader=false;
  if(!admin && !request.headers.has("Authorization") && !request.headers.has("Cookie") &&
    env.AI_CENTER_ENABLED!=="true" && !parsed.search){
    builds=catalogBuilds.get(db);
    if(!builds)catalogBuilds.set(db,builds=new Set());
    if(builds.has(path)){
      for(let turn=0;turn<3 && builds.has(path);turn++)
        await new Promise(resolve=>setTimeout(resolve,1<<turn));
    }else if(builds.size<128){
      builds.add(path);
      leader=true;
    }
  }
  load.active++;
  try{
    const response=await worker.handle(request,env,parsed);
    if(leader && response.ok){
      let hints=recentCatalogReads.get(db);
      if(!hints)recentCatalogReads.set(db,hints=new Map());
      if(hints.size>=24 && !hints.has(path))hints.delete(hints.keys().next().value);
      hints.set(path,Date.now()+16);
    }
    return response;
  }
  finally{load.active--;if(leader)builds.delete(path);}
}
const worker = {
  async scheduled(controller,env,ctx){if(env.DB){const cutover=await readCutover(env.DB);if(isFrozen(cutover))return;env=await routedEnvironment(env,cutover);}if(controller.cron==="2-59/5 * * * *"){if(env.DB)ctx.waitUntil(runMarketplaceLivePayouts(env,{guard:(id,fn)=>withTenantOperation(env.DB,Number(id),"marketplace-live-payout",fn,{skip:true})}).catch(()=>console.error("Marketplace dedicated payout maintenance failed")));return;}ctx.waitUntil(monitorService(env));if(env.DB)ctx.waitUntil(runMarketplaceLivePayouts(env,{guard:(id,fn)=>withTenantOperation(env.DB,Number(id),"marketplace-live-payout",fn,{skip:true})}).catch(()=>console.error("Marketplace live payout maintenance failed")));if(env.DB)ctx.waitUntil(runMarketplaceTestPayouts(env,{guard:(id,fn)=>withTenantOperation(env.DB,Number(id),"marketplace-test-payout",fn,{skip:true})}).catch(()=>console.error("Marketplace sandbox transfer maintenance failed")));if(env.DB)ctx.waitUntil(runWebhookDeliveries(env,{load:async id=>{const snap=await readWorkspace(env.DB,{id:Number(id),tenantOnly:true});return active(snap?.data.stores.find(s=>s.id===Number(id)));},guard:(id,fn)=>withTenantOperation(env.DB,Number(id),"webhook",fn,{skip:true})}).catch(()=>console.error("Webhook delivery maintenance failed")));if(env.DB)ctx.waitUntil(runMobilePush(env,async id=>{const snap=await readWorkspace(env.DB,{id:Number(id),tenantOnly:true});const shop=snap?.data.stores.find(s=>s.id===Number(id));return shop&&active(shop)?shop:null;}).catch(()=>console.error("Mobile push maintenance failed")));if(env.DB&&env.WORKSPACE_BACKUPS)ctx.waitUntil(cleanupRecoveryCandidates(env).then(()=>runScheduledBackups(env,readWorkspace)).catch(()=>console.error("Workspace backup or recovery cleanup failed")));if(env.DB)ctx.waitUntil(runCommerceMaintenance(env).catch(e=>console.error("Commerce maintenance",e.message)));if(env.DB)ctx.waitUntil(runMarketing(env,async id=>{const snap=await readWorkspace(env.DB,{id:Number(id)||id,tenantOnly:true});const shop=snap?.data.stores.find(x=>String(x.id)===id);return shop&&active(shop)?shop:null;},(id,fn)=>withTenantOperation(env.DB,Number(id),"marketing",fn,{skip:true})).catch(e=>console.error("Marketing automation",e.message)));if(env.DB)ctx.waitUntil(runDesignSchedule(env.DB,async(job,payload)=>transaction(env.DB,true,d=>{const shop=d.stores.find(s=>String(s.id)===job.store_id);if(!shop)fail("Store unavailable",404);if(!active(shop))fail("Store is not active",403);if(shop.lastDesignSchedule===job.id)return;if(job.kind==="banner"){shop.brand.banner=payload.banner;shop.brand.bannerSlides=[];}else{const recovery=shop.designRecovery||{revision:0,draft:null,library:[],versions:[]};shop.designRecovery={...recovery,revision:recovery.revision+1,versions:[{at:new Date().toISOString(),layout:JSON.parse(shop.brand.homepage?.layout||"{}")},...(recovery.versions||[])].slice(0,10)};shop.brand.homepage={...shop.brand.homepage,layout:payload.layout};}shop.lastDesignSchedule=job.id;shop.version++;},{id:Number(job.store_id)||job.store_id}),(id,fn)=>withTenantOperation(env.DB,Number(id),"design",fn,{skip:true})).catch(e=>console.error("Design schedule",e.message)));if(env.DB)ctx.waitUntil(ensureDatabaseIndexes(env.DB).then(result=>console.log("Buildzy database indexes",JSON.stringify(result))).catch(e=>console.error("Buildzy database index maintenance failed",e.message)));},
  async fetch(request, env) {
    const started=performance.now();
    const metrics={failedCalls:0,queries:0,rowsRead:0,rowsWritten:0,sqlMs:0,measured:0};
    if(env.DB)env=instrumentBindings(env,metrics);
    let status=500,quotaHit=false;
    const environment=environmentOf(env);
    const requestUrl=new URL(request.url);
    try {
      const response=await serveRequest(request,env,requestUrl);
      status=response.status;
      quotaHit=response.headers?.get("X-Buildzy-D1-Quota")==="exhausted";
      return response;
    } finally {
      const path=requestUrl.pathname;
      observe(env,environment,metrics,quotaHit);
      const route=routeLabel(path);
      if(route){
        console.log("BUILDZY_API_PERFORMANCE",JSON.stringify({environment,method:request.method,route,status,wallMs:Math.round(performance.now()-started),...metrics,unmeasuredQueries:metrics.queries-metrics.measured}));
      }
    }
  },
  async handle(request, env, url = new URL(request.url)) {
    const origin = request.headers.get("Origin");
    let allowed = frontendOrigins(env),tenantLease=null,leaseDb=null;
    const gate=async(id,hold=true)=>{if(!id)return;if(hold){if(tenantLease){if(tenantLease.storeId!==Number(id))fail("Tenant request scope changed.",409);return;}leaseDb=env.DB;tenantLease=await acquireTenantOperation(leaseDb,id);}else await assertTenantAvailable(env.DB,id);};
    try {
      const expectedEnvironment=request.headers.get("X-Buildzy-Expected-Environment");
      const deploymentEnvironment=environmentOf(env);
      if(expectedEnvironment&&expectedEnvironment!==deploymentEnvironment)fail("API binding points to a different environment.",409);
      if (!env.DB) fail("D1 binding DB is missing.", 503);
      const cutover=await readCutover(env.DB);
      if(url.pathname==="/internal/database-cutover"){if(origin||!["GET","POST"].includes(request.method))fail("Unavailable.",404);await authorizeCutover(env,(request.headers.get("Authorization")||"").replace(/^Bearer /,""));const result=request.method==="GET"?await cutoverView(env):await executeCutover(env,await readBody(request,16000),readWorkspace);return Response.json(result,{headers:{"Cache-Control":"no-store"}});}
      if(url.pathname==="/api/owner/database-cutover"&&["GET","OPTIONS"].includes(request.method)){if(origin&&!allowed.includes(origin))fail("Unknown Pages origin.",403);const headers=cors(origin,allowed);if(request.method==="OPTIONS"){headers.set("Access-Control-Allow-Headers","Authorization, Content-Type, X-NW-Request, X-Buildzy-Offline-Id, X-Buildzy-Expected-Environment");headers.set("Access-Control-Allow-Methods","GET, OPTIONS");return new Response(null,{status:204,headers});}const authEnv=isFrozen(cutover)?env:await routedEnvironment(env,cutover),session=await readSession(authEnv.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,"")),snap=await readWorkspace(authEnv.DB,{summaryOnly:true});if(session?.role!=="executive"||session.expires_at<=Date.now()||session.session_version!==snap?.data?.executive?.email)fail("Primary Executive required.",403);return Response.json(await cutoverView(env),{headers});}
      if(isFrozen(cutover)){const headers=cors(origin,allowed);headers.set("X-Buildzy-Environment",deploymentEnvironment);headers.set("Retry-After","60");return Response.json({message:"Database recovery maintenance is in progress.",status:"maintenance"},{status:503,headers});}
      env=await routedEnvironment(env,cutover);
      // Only unambiguous platform catalog URLs can take this early path.
      // Custom domains must resolve their tenant before any catalog lookup.
      const platformCatalog=request.method==="GET" && /^\/api\/stores\/[a-z0-9-]+$/.test(url.pathname) &&
        (!env.CUSTOM_DOMAIN_API_HOST || url.hostname===env.CUSTOM_DOMAIN_API_HOST || url.origin===env.PAGES_ORIGIN);
      const earlyCatalog=platformCatalog?await publicCatalogWindow(request,url,env,allowed,origin,gate):null;
      if(earlyCatalog?.response)return earlyCatalog.response;
      if(request.method==="POST"&&["/api/auth/login-challenge","/api/auth/login-exchange"].includes(url.pathname)){
        if(!origin||!allowed.includes(origin)){
          if(!env.CUSTOM_DOMAIN_API_HOST||url.hostname===env.CUSTOM_DOMAIN_API_HOST||origin!==url.origin||url.protocol!=="https:"||!domainRoutingReady(env))
            fail("Unknown Pages origin.",403);
          const directory=await readWorkspace(env.DB,{summaryOnly:true});
          const tenant=domainStore(directory?.data,url.hostname,env.CUSTOM_DOMAIN_SELF_SERVICE==="true");
          if(!tenant||!active(tenant))fail("Store unavailable.",404);
          await gate(tenant.id,false);
        }
        return Response.json(await protectedLogin(request,env,origin,url.pathname.endsWith("-challenge")),{headers:cors(origin,allowed)});
      }
      if(url.pathname==="/api/cert"&&request.method==="GET"){
        if(origin&&!allowed.includes(origin))fail("Unavailable.",403);
        await throttle(env.DB,"cert-verify:"+String(request.headers.get("CF-Connecting-IP")||"unknown"),60);
        const result=await verifyCertificateId(env.DB,env,url.searchParams.get("id"));
        return Response.json(result,{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Robots-Tag":"noindex","Referrer-Policy":"no-referrer"}});
      }
      if(url.pathname==="/api/subscription-renewal-webhook"){if(request.method!=="POST"||deploymentEnvironment!=="dev"||origin&&!allowed.includes(origin))fail("Unavailable.",404);const raw=await request.text();if(new TextEncoder().encode(raw).length>65536)fail("Request too large.",413);let hint;try{hint=JSON.parse(raw);}catch{fail("Invalid event.",400);}let id=renewalStoreId(hint?.data?.reference);if(!id&&!hint?.data?.reference){const sub=hint?.data?.subscription_id||hint?.data?.id;if(typeof sub==="string"&&/^sub_[a-zA-Z0-9-]{8,100}$/.test(sub)){const full=await readWorkspace(env.DB);const matches=full?.data.stores.filter(s=>s.subscriptionRenewal?.contract?.subscriptionId===sub)||[];if(matches.length===1)id=matches[0].id;}}if(!id)fail("Recurring reference missing or invalid.",400);await gate(id,true);const snap=await readWorkspace(env.DB,{id,tenantOnly:true}),shop=snap?.data.stores.find(s=>s.id===id),c=shop?.subscriptionRenewal?.contract;if(!c||!(c.reference===hint.data.reference||!hint.data.reference&&c.subscriptionId===(hint.data.subscription_id||hint.data.id)))fail("Unknown subscription.",404);const adapter=await contractAdapter(snap.data,c,env),event=await adapter.evidence(raw,request.headers.get("X-SFPY-SIGNATURE"));const result=await transaction(env.DB,true,d=>applyRenewalEvent(d.stores.find(s=>s.id===id),event),{id});return Response.json(result,{headers:{"Cache-Control":"no-store"}});}
      if(url.pathname==="/api/developer/marketplace-subscription-webhook"){if(request.method!=="POST"||!["dev","production"].includes(deploymentEnvironment)||origin&&!allowed.includes(origin))fail("Unavailable.",404);if(Number(request.headers.get("Content-Length"))>65536)fail("Request too large.",413);const raw=await request.text();const result=await processMarketplaceSubscriptionEvent(env,raw,request.headers.get("X-SFPY-SIGNATURE"));return Response.json(result,{headers:{"Cache-Control":"no-store","X-Buildzy-Environment":deploymentEnvironment}});}
      if(url.pathname.startsWith("/api/developer/")){
        const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Buildzy-Environment":deploymentEnvironment};try{if(env.CUSTOM_DOMAIN_API_HOST&&url.hostname!==env.CUSTOM_DOMAIN_API_HOST&&url.origin!==env.PAGES_ORIGIN)fail("Developer API unavailable on custom domains.",404);if(origin&&!allowed.includes(origin))fail("Use a trusted server-side integration.",403);const base=env.PAGES_ORIGIN||url.origin;if(url.pathname==="/api/developer/manifest"&&request.method==="GET")return Response.json(developerManifest(base,deploymentEnvironment),{headers});if(request.method!=="POST")fail("Unavailable.",405);await throttle(env.DB,"developer-public:"+String(request.headers.get("CF-Connecting-IP")||"unknown").slice(0,80),60);let body;if(url.pathname==="/api/developer/token"&&request.headers.get("Content-Type")?.split(";")[0].trim()==="application/x-www-form-urlencoded"){if(Number(request.headers.get("Content-Length"))>16384)fail("Request too large.",413);const raw=await request.text();if(new TextEncoder().encode(raw).length>16384)fail("Request too large.",413);const params=new URLSearchParams(raw);body=Object.create(null);for(const [k,v] of params){if(Object.hasOwn(body,k))fail("Duplicate token parameter.",400);body[k]=v;}}else body=await readBody(request,16384);if(url.pathname==="/api/developer/publisher"){const user=await verifiedFirebaseUser(env,body.firebaseIdToken);await throttle(env.DB,"developer-publisher:"+user.uid,20);return Response.json(await marketplacePublisher(env.DB,user,body),{headers});}if(url.pathname==="/api/developer/sandbox")return Response.json(sandboxExample(body),{headers});if(url.pathname==="/api/developer/token"){const result=await exchangeDeveloperCode(env.DB,body,deploymentEnvironment,async id=>{await gate(id,true);const snapshot=await readWorkspace(env.DB,{id,tenantOnly:true});if(!active(snapshot?.data.stores.find(s=>s.id===id)))fail("Application unavailable.",403);});return Response.json(result,{headers});}fail("Unavailable.",404);}catch(e){if(quotaError(e))throw e;const status=Number.isInteger(e.status)?e.status:500;return Response.json({error:status===400?"invalid_grant":status===429?"rate_limit":"request_failed",error_description:status===500?"Developer service unavailable.":e.message},{status,headers});}
      }
      if(url.pathname.startsWith("/api/v1/")){
        const requestId=crypto.randomUUID(),started=Date.now(),headers=new Headers({"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-Request-Id":requestId,"X-Buildzy-Environment":deploymentEnvironment});let key,target,status=500;
        try{if(env.CUSTOM_DOMAIN_API_HOST&&url.hostname!==env.CUSTOM_DOMAIN_API_HOST&&url.origin!==env.PAGES_ORIGIN)fail("API unavailable on customer domains.",404);if(origin&&!allowed.includes(origin))fail("Use a trusted server-side integration.",403);if(url.pathname==="/api/v1/openapi.json"&&request.method==="GET"){status=200;return Response.json(publicApiSpec(env.PAGES_ORIGIN||url.origin),{headers});}key=await authenticatePublicApi(env.DB,request,deploymentEnvironment);await gate(key.store_id,true);key=await authenticatePublicApi(env.DB,request,deploymentEnvironment);const quota=await reserveApiQuota(env.DB,key);headers.set("X-RateLimit-Limit",String(quota.limit));headers.set("X-RateLimit-Remaining",String(quota.remaining));headers.set("X-RateLimit-Reset",String(quota.reset));await throttle(env.DB,"public-api-tenant:"+key.store_id,key.tenantRate);target=apiTarget(url.pathname,request.method);if(!key.scopes.includes(target.scope))fail("API scope denied.",403);const body=target.write||target.body?await readBody(request,65536):{};const result=await transaction(env.DB,target.write,d=>{const shop=d.stores.find(s=>s.id===key.store_id);if(!active(shop))fail("Store unavailable.",403);return executePublicApi(d,shop,key,target,url.searchParams,body);},{id:key.store_id,tenantOnly:!target.write});status=200;return Response.json(result,{headers});}catch(e){if(quotaError(e)){status=503;throw e;}status=Number.isInteger(e.status)?e.status:500;if(status===429||e.tenantMaintenance)headers.set("Retry-After","60");if(status===401)headers.set("WWW-Authenticate",'Bearer realm="Buildzy Public API"');return Response.json({error:{code:status,message:status===500?"API service unavailable.":e.message,requestId},...(e.tenantMaintenance?{status:"tenant-maintenance"}:{}),...(e.code==="PACKAGE_FEATURE_DISABLED"?{code:e.code}:{})},{status,headers});}finally{if(key)try{await logPublicApi(env.DB,key,requestId,request.method,target?.resource||"unknown",status,started);}catch{console.error("Public API audit unavailable");}}
      }

      const revokeHook=url.pathname.match(/^\/api\/webhooks\/marketplace\/(meta|tiktok|ebay)(?:\/(sandbox))?$/);if(revokeHook){if(revokeHook[2]&&revokeHook[1]!=="ebay")fail("Unavailable.",404);if(env.MARKETPLACE_WEBHOOK_ORIGIN!==url.origin)fail("Webhook origin unavailable.",404);return await revocationWebhook(request,env,revokeHook[1],revokeHook[2]||"production");}
      const fontMatch=url.pathname.match(/^\/api\/fonts\/([a-zA-Z0-9_-]+)\/([a-f0-9]{64})$/);if(fontMatch&&request.method==="GET")return serveFont(env.DB,fontMatch[1],fontMatch[2]);
      const mediaId=url.pathname.match(/^\/api\/media\/([a-f0-9]{64})$/)?.[1];
      if(mediaId&&["GET","HEAD"].includes(request.method))return serveMedia(env.DB,mediaId,request);
      if(url.pathname==="/api/admin/media"&&["GET","POST","DELETE"].includes(request.method)){
        if(!allowed.includes(origin)||request.headers.get("X-NW-Request")!=="portal")fail("Invalid upload origin.",403);
        const session=await readSession(env.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,""));
        if(session?.role!=="admin")fail("Please sign in.",401);if(isStaffSession(session))fail("Staff permission denied.",403);
        const snap=await readWorkspace(env.DB,{id:session.store_id,tenantOnly:true});
        if(!snap)fail("Workspace unavailable.",503);const shop=authorized(snap.data,session);await gate(shop.id,request.method!=="GET");
        await ensurePackagePolicy(env.DB,env);
        const mediaGrants=packageGrants((await env.DB.prepare("SELECT plan,feature,enabled FROM package_feature_policy WHERE plan=?").bind(shop.plan||"").all()).results||[],shop.plan);
        if(!mediaAllowed(mediaGrants))fail("Media access disabled for your current package.",403,"PACKAGE_FEATURE_DISABLED");
        if(request.method==="GET")return Response.json(await listMedia(env.DB,shop.id,env.PAGES_ORIGIN),{headers:cors(origin,allowed)});
        if(request.method==="DELETE"){await audit(env.DB,"admin",shop.id,session.session_version,"DELETE /api/admin/media","Attempt",env,request);try{const result=await removeMediaReference(env.DB,shop.id,url.searchParams.get("id")||"");await audit(env.DB,"admin",shop.id,session.session_version,"DELETE /api/admin/media","Response returned",env,request);return Response.json(result,{headers:cors(origin,allowed)});}catch(e){await audit(env.DB,"admin",shop.id,session.session_version,"DELETE /api/admin/media","Rejected",env,request);throw e;}}
        await throttle(env.DB,"media:"+shop.id,60);
        const mime=request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
        if(isPromoVideo(mime)){
          await throttle(env.DB,"media-video:"+shop.id,6);
          await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Attempt",env,request);
          try{
            const bytes=await readPromoVideo(request,mime);
            const result=await savePromoVideo(env.DB,bytes,mime,env.PAGES_ORIGIN,shop.id,url.searchParams.get("name")||"");
            await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Response returned",env,request);
            return Response.json(result,{headers:cors(origin,allowed)});
          }catch(e){await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Rejected",env,request);throw e;}
        }
        const body=await readBody(request,1500000);
        await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Attempt",env,request);try{const result=await saveMedia(env.DB,body.promo??body.image,env.PAGES_ORIGIN,shop.id,body.name,body.promo!==undefined);await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Response returned",env,request);return Response.json(result,{headers:cors(origin,allowed)});}catch(e){await audit(env.DB,"admin",shop.id,session.session_version,"POST /api/admin/media","Rejected",env,request);throw e;}
      }
      // Once configured, all non-platform hostnames are customer-only surfaces.
      if(env.CUSTOM_DOMAIN_API_HOST && url.hostname!==env.CUSTOM_DOMAIN_API_HOST && url.origin!==env.PAGES_ORIGIN && !(url.pathname==="/api/domain-route"&&request.method==="GET")){
        const directory=await readWorkspace(env.DB,{summaryOnly:true});
        const target=domainStore(directory?.data,url.hostname,env.CUSTOM_DOMAIN_SELF_SERVICE==="true");
        if(!target)return new Response("Store unavailable.",{status:404,headers:{"Cache-Control":"no-store"}});
        const snapshot=directory.generation?await readWorkspace(env.DB,{id:target.id},directory.generation):directory;
        if(snapshot.revision!==directory.revision)fail("Domain routing changed. Please retry.",409);
        const shop=domainStore(snapshot?.data,url.hostname,env.CUSTOM_DOMAIN_SELF_SERVICE==="true");
        if(!shop||!active(shop)||!domainRoutingReady(env))return new Response("Store unavailable.",{status:404,headers:{"Cache-Control":"no-store"}});
        if(!url.pathname.startsWith("/api/")&&request.method==="GET"){
          if(await tenantMaintenanceEnabled(env.DB,shop.id))return tenantMaintenanceResponse();
        }else await gate(shop.id,request.method!=="GET");
        if(tenantLease){const current=await env.DB.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();if(current?.revision!==snapshot.revision)fail("Store changed while opening the request. Please retry.",409);}
        const region=regionalHostRoute(snapshot.data,url.hostname,env.CUSTOM_DOMAIN_SELF_SERVICE==="true");
        if(region?.redirect){if(request.method==="GET"&&["/","/index.html","/store.html"].includes(url.pathname)){const next=new URL(url);next.hostname=region.hostname;next.searchParams.delete("store");next.searchParams.delete("market");return Response.redirect(next.href,302);}return new Response("Store unavailable.",{status:404});}
        return await customDomainResponse(request,env,shop,async safeRequest=>dispatch(safeRequest,env,snapshot.data,snapshot.generation?{id:shop.id}:null),region?.country||null);
      }
      if (url.pathname === "/internal/bootstrap") {
        if (request.method !== "POST") fail("Unavailable.", 404);
        const secret = env.BOOTSTRAP_TOKEN;
        const provided = request.headers.get("Authorization")?.replace(/^Bearer /, "");
        if (!secret || !provided || secret !== provided) fail("Unauthorized.", 401);
        if (await readWorkspace(env.DB)) fail("Backend is already initialized.", 409);
        const data = await readBody(request);
        if (new URL(data.origin).origin !== allowed[0]) fail("The workspace Pages origin does not match.", 400);
        await bootstrapWorkspace(env.DB, data);
        return Response.json({ status: "ok", importedStores: data.stores.length });
      }
      if (url.pathname === "/health" && request.method === "GET" && allowed.length) {
        if(origin&&!allowed.includes(origin))fail("Unknown Pages origin.",403);
        const headers=cors(origin,allowed);
        headers.set("X-Buildzy-Environment",deploymentEnvironment);
        headers.set("X-Buildzy-Storage",(await activeGeneration(env.DB))?"partitioned":"legacy");
        headers.set("X-Buildzy-Registration","append-v1");
        const meta=await env.DB.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();
        return Response.json({status:"ok",database:"connected",initialized:!!meta},{headers});
      }
      if(request.method==="GET"&&allowed.length&&["/api/owner/stores","/api/owner/plans","/api/owner/system-health"].includes(url.pathname)){
        if(origin&&!allowed.includes(origin))fail("Unknown Pages origin.",403);
        const session=await readSession(env.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,""));
        if(session?.role!=="executive"||session.expires_at<=Date.now())fail("Executive login required.",401);
        const headers=cors(origin,allowed);
        if(url.pathname==="/api/owner/system-health"){
          const live=await probeDatabase(env.DB);
          if(live.reason==="daily_capacity")throw Error("D1_ERROR: daily quota exhausted");
          const history=await healthHistory(env.DB);
          const quota=await usageView(env,deploymentEnvironment);
          return Response.json({live,history,quota,alert:criticalAlert(live,history),environment:deploymentEnvironment,checkedAt:new Date().toISOString()},{headers});
        }
        let model=await readStoreModel(env.DB);
        if(!model){
          const full=await readWorkspace(env.DB,{summaryOnly:true});
          if(!full)fail("StoreEngine backend has not been initialized.",503);
          await publishStoreModel(env.DB,full.revision,full.data);
          model=full.data;
        }
        const result=executiveRoute(model,["owner",url.pathname.endsWith("/plans")?"plans":"stores"],"GET",{});
        return Response.json(url.pathname.endsWith("/stores")?await storePresence(env.DB,result,model):result,{headers});
      }
      const entityKind=url.pathname.match(/^\/api\/admin\/(products|orders|customers)$/)?.[1];
      const pagination=request.method==="GET"&&entityKind?pageRequest(url.searchParams):null;
      if(pagination){
        if(!allowed.length && origin)fail("Unknown Pages origin.",403);
        if(origin&&!allowed.includes(origin))fail("Unknown Pages origin.",403);
        const pageToken=(request.headers.get("Authorization")||"").replace(/^Bearer /,"");
        const session=await readSession(env.DB,pageToken);
        if(session?.role!=="admin"||session.expires_at<=Date.now())fail("Please sign in to an active store.",401);if(isStaffSession(session))fail("Staff permission denied.",403);
        await gate(session.store_id,false);
        // The entity and authorization projections share one atomic snapshot.
        const generation=await activeGeneration(env.DB);
        await ensurePackagePolicy(env.DB,env);
        const respond=async (page,revision)=>{
          const result=await consistentPage(page,url.searchParams.get("snapshot"),pageToken,session.store_id,entityKind,generation,revision);
          if(session.expires_at<=Date.now())fail("Please sign in to an active store.",401);
          return Response.json(result,{headers:cors(origin,allowed)});
        };
        const allowPage=async shop=>{
          const policy=await env.DB.prepare("SELECT plan,feature,enabled FROM package_feature_policy WHERE plan=?").bind(shop.plan||"").all();
          if(!routeAllowed(packageGrants(policy.results||[],shop.plan),url.pathname))fail("Functionality disabled for your current package.",403,"PACKAGE_FEATURE_DISABLED");
        };
        const admission=generation && entityKind==="products" && pagination.page===1 && !url.searchParams.has("snapshot")
          ? productProjection(env.DB,generation,session.store_id) : null;
        const cached=admission?.bypass?null:await readEntityPage(env.DB,session.store_id,entityKind,pagination,{generation});
        if(cached){
          await allowPage(authorized({stores:[cached.shop]},session));
          const current=await env.DB.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();
          if(current?.revision===cached.revision){
            authorized({stores:[cached.shop]},session);
            admission?.hit();
            return await respond(cached.result,cached.revision);
          }
        }
        // A concurrent edit can invalidate the page while optional projections
        // are being published. Only restart a fresh, unpinned first-page GET.
        // Never advance a caller's snapshot or replay a mutation.
        const restartable=pagination.page===1 && !url.searchParams.has("snapshot");
        // At most two fresh reads after the original. Skip projection writes on both.
        for(let attempt=0;attempt<3;attempt++){
          if(attempt){
            const current=await readSession(env.DB,pageToken);
            if(current?.role!=="admin" || current.store_id!==session.store_id ||
              current.session_version!==session.session_version || current.expires_at<=Date.now() ||
              isStaffSession(current))fail("Please sign in to an active store.",401);
            await gate(current.store_id,false);
            if(await activeGeneration(env.DB)!==generation)fail("Storage generation changed.",409);
          }
          const full=await readWorkspace(env.DB,{id:session.store_id,tenantOnly:true},generation);
          if(!full)fail("StoreEngine backend has not been initialized.",503);
          const shop=authorized(full.data,session);
          await allowPage(shop);
          // As on cache hits, linearize fresh reads at the final revision
          // check. Hashing a continuation token can otherwise queue behind
          // unrelated writes. Pinned pages must still validate before publish.
          const buildPage=()=>{
            const products=entityKind==="products";
            const rows=products?shop.products:route(full.data,["admin",entityKind],url.searchParams,"GET",{},shop);
            const page=paginate(rows,pagination);
            if(products)page.items=page.items.map(p=>({...p,tags:p.tags||[]}));
            return respond(page,full.revision);
          };
          const response=restartable?null:await buildPage();
          if(!attempt && !admission?.bypass){
            admission?.miss();
            await publishListing(env.DB,full,shop,entityKind);
          }
          const after=await env.DB.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();
          if(after?.revision===full.revision){
            authorized(full.data,session);
            return restartable?await buildPage():response;
          }
          if(!restartable)break;
        }
        fail("Collection changed. Reload to continue.",409);
      }
      // Password reset delivery needs only rate-limit rows and email configuration.
      if(url.pathname==="/api/auth/password-reset"&&request.method==="POST"&&emailEnvironment(env)&&allowed.length){
        if(origin&&!allowed.includes(origin))fail("Unknown Pages origin.",403);
        if(request.headers.get("X-NW-Request")!=="portal")fail("Missing request header.",403);
        const b=await readBody(request,64*1024),db=env.DB;
        const email=typeof b.email==="string"?b.email.trim():"";
        if(!validResetEmail(email))fail("Enter your registered email address.");
        await throttle(db,"password-reset-mail",30);
        const hash=async value=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value))),x=>x.toString(16).padStart(2,"0")).join("");
        await throttle(db,"password-reset-mail-ip:"+await hash(request.headers.get("CF-Connecting-IP")||"unknown"),8);
        await throttle(db,"password-reset-mail-address:"+await hash(email.toLowerCase()),3);
            return Response.json(await deliverResetEmail(env,email),{headers:cors(origin,allowed)});
      }
      // Store-scoped requests load only their own business data; other stores are metadata.
      // Cross-store mutations retain the full authoritative path.
      let selector=null,validatedSession;
      const storeMatch=url.pathname.match(/^\/api\/stores\/([a-z0-9-]+)(?:\/|$)/);
      // Executive lifecycle PUT and DELETE mutate only the requested tenant. Read its
      // full partition plus global policy and other store summaries; do not
      // rewrite all merchants for a status/plan change.
      const executiveStoreUpdate=["PUT","DELETE"].includes(request.method)?url.pathname.match(/^\/api\/owner\/stores\/(\d+)$/):null;
      if(storeMatch)selector={slug:storeMatch[1],tenantOnly:request.method==="GET" && (url.hostname===env.CUSTOM_DOMAIN_API_HOST||url.origin===env.PAGES_ORIGIN||!env.CUSTOM_DOMAIN_API_HOST && url.hostname.endsWith(".workers.dev"))};
      else if(executiveStoreUpdate){const id=Number(executiveStoreUpdate[1]);if(Number.isSafeInteger(id)&&id>0)selector={id};}
      else if(url.pathname.startsWith("/api/admin/")&&(request.method==="GET"||!url.pathname.includes("/custom-domains"))){
        const session=await readSession(env.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,""));validatedSession=session;
        if(session?.role==="admin")selector={id:session.store_id,tenantOnly:request.method==="GET" && /^\/api\/admin\/(access|package-access|dashboard|orders|customers|products|profile|payment-providers|subscription-payments|custom-domains|staff-access|settings|plans)$/.test(url.pathname)};
        else if(request.method==="GET")fail("Please sign in to an active store.",401);
      }else if(request.method==="POST"&&["/api/auth/admin/login","/api/auth/owner/login","/api/auth/owner/google","/api/auth/admin/mfa","/api/auth/owner/mfa","/api/auth/staff/invite","/api/auth/signup"].includes(url.pathname))selector={summaryOnly:true};
      else if(request.method==="POST"&&url.pathname==="/api/mobile-pair")selector={summaryOnly:true};
      else if(request.method==="GET"&&url.pathname==="/api/owner/access"||["GET","PUT"].includes(request.method)&&url.pathname==="/api/owner/auth-email")selector={summaryOnly:true,globalOnly:true};
      else if(request.method==="GET"&&["/api/directory","/api/domain-route","/api/auth/owner/google","/api/registration-markets","/api/owner/global-markets"].includes(url.pathname))selector={summaryOnly:true};
      const globalRead=request.method==="GET" && (
        ["/api/auth/owner/google","/api/registration-markets","/api/owner/fees"].includes(url.pathname) ||
        (url.pathname==="/api/owner/presence" && url.searchParams.get("heartbeat")==="1")
      );
      const globalAuth=request.method==="POST" && ["/api/auth/owner/login","/api/auth/admin/logout","/api/auth/owner/logout"].includes(url.pathname);
      if(request.method==="OPTIONS" || url.pathname==="/health" || globalRead || globalAuth)
        selector={summaryOnly:true,globalOnly:true};
      // These edits need one complete tenant and global policy only.
      if(request.method==="PUT" && selector?.id!=null &&
        ["/api/admin/brand","/api/admin/customers/contact"].includes(url.pathname))
        selector.singleStoreEdit=true;
      if(selector?.singleStoreEdit && url.pathname==='/api/admin/brand')selector.brandEdit=true;
      const headerOnly=selector?.tenantOnly && !isStaffSession(validatedSession) && ["/api/admin/access","/api/admin/package-access"].includes(url.pathname);
      if(selector?.tenantOnly && (url.pathname==="/api/admin/settings"||/^\/api\/stores\/[a-z0-9-]+$/.test(url.pathname)))
        selector.indexedRead=true;
      const catalog=platformCatalog?earlyCatalog:storeMatch?await publicCatalogWindow(request,url,env,allowed,origin,gate):null;
      if(catalog?.response)return catalog.response;
      let snapshot = await readWorkspace(env.DB,headerOnly?{...selector,headerOnly:true}:selector);
      if(headerOnly && snapshot?.generation && !snapshot.data.stores[0]?.adminAccountStatus)
        snapshot=await readWorkspace(env.DB,selector,snapshot.generation);
      if (snapshot && !env.PAGES_ORIGIN) allowed = frontendOrigins(env,snapshot.data.origin);
      const headers = cors(origin, allowed);
      if (origin && !allowed.includes(origin)) fail("Unknown Pages origin.", 403);
      if (url.pathname === "/health" && request.method === "GET") {
        headers.set("X-Buildzy-Environment",deploymentEnvironment);
        const check = await env.DB.prepare("SELECT 1 AS connected").first();
        return Response.json({
          status: check?.connected === 1 ? "ok" : "error",
          database: "connected",
          initialized: Boolean(snapshot),
        }, { headers });
      }
      if (request.method === "OPTIONS") {
        headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type, X-NW-Request, X-Buildzy-Offline-Id");
        headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        return new Response(null, { status: 204, headers });
      }
      if (!url.pathname.startsWith("/api/")) fail("Unavailable.", 404);
      if (!snapshot) fail("StoreEngine backend has not been initialized.", 503);
      if (request.method !== "GET" && request.headers.get("X-NW-Request") !== "portal" && !(request.method==="POST"&&/^\/api\/stores\/[a-z0-9-]+\/payment-webhook$/.test(url.pathname)))
        fail("Missing request header.", 403);
      if(storeMatch){const shop=findStoreBySlug(snapshot.data,storeMatch[1]);if(shop)await gate(shop.id,request.method!=="GET");}
      else if(url.pathname.startsWith("/api/admin/")){if(validatedSession===undefined)validatedSession=await readSession(env.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,""));const adminSession=validatedSession;if(adminSession?.role==="admin"&&adminSession.expires_at>Date.now())await gate(adminSession.store_id,request.method!=="GET"||!/^\/api\/admin\/(package-access|products|orders|customers|settings|profile|dashboard|custom-domains|staff-access|subscription-payments|plans)$/.test(url.pathname));}
      if(tenantLease){const current=await env.DB.prepare("SELECT revision FROM workspace_meta WHERE id=1").first();if(current?.revision!==snapshot.revision)fail("Store changed while opening the request. Please retry.",409);}
      globalThis.NATUR_WALA_GOOGLE_CLIENT_ID = env.GOOGLE_CLIENT_ID || "";
      const audited=request.method!=="GET"&&/^\/api\/(admin|owner)\//.test(url.pathname);const candidateActor=audited?(validatedSession!==undefined?validatedSession:await readSession(env.DB,(request.headers.get("Authorization")||"").replace(/^Bearer /,""))):null;const actor=candidateActor&&candidateActor.expires_at>Date.now()?candidateActor:null;const action=request.method+" "+url.pathname.replace(/[^a-zA-Z0-9/_-]/g,"").slice(0,120);if(actor&&actor.expires_at>Date.now())await audit(env.DB,actor.role,actor.store_id,actor.session_version,action,"Attempt",env,request);let result;try{result=await dispatch(request, env, snapshot.data, snapshot.generation&&selector&&!selector.summaryOnly?selector:null,validatedSession!==undefined?validatedSession:audited?candidateActor:undefined,request.method==="PUT" && ["/api/admin/profile","/api/admin/brand","/api/admin/customers/contact"].includes(url.pathname) ? snapshot : null);}catch(e){if(actor)try{await audit(env.DB,actor.role,actor.store_id,actor.session_version,action,"Rejected",env,request);}catch{console.error("Portal audit rejection write failed");}throw e;}if(actor)try{await audit(env.DB,actor.role,actor.store_id,actor.session_version,action,"Response returned",env,request);}catch{console.error("Portal audit outcome write failed");}
      if (result?.sse) {
        headers.set("Content-Type", "text/event-stream");
        return new Response("retry: 30000\ndata: ready\n\n", { headers });
      }
      if(catalog && result?.brand && Array.isArray(result.products)){
        const body=JSON.stringify(result);
        catalog.save(findStoreBySlug(snapshot.data,storeMatch[1]),snapshot,body);
        headers.set("Content-Type","application/json");
        return new Response(body,{headers});
      }
      return result === undefined ? new Response(null, { status: 204, headers }) :
        Response.json(result, { headers });
    } catch (e) {
      const quotaExhausted=quotaError(e);
      const status = quotaExhausted?503:Number.isInteger(e.status) ? e.status : 500;
      if(quotaExhausted) console.error("D1 daily capacity reached");
      else if (status === 500) console.error("StoreEngine Worker failure:", e?.message || e);
      const headers = cors(origin, allowed);
      if(env.PAGES_ORIGIN==="https://storeengine-dev-web.pages.dev"&&env.FIREBASE_PROJECT_ID==="buildzy-dev")headers.set("X-Buildzy-Environment","dev");else if(env.PAGES_ORIGIN==="https://storeengine-qa-web.pages.dev"&&env.FIREBASE_PROJECT_ID==="buildzy-qa")headers.set("X-Buildzy-Environment","qa");
      if(status===429){
        headers.set("Retry-After","61");
        headers.set("Access-Control-Expose-Headers","Retry-After");
      }
      if(quotaExhausted){headers.set("Retry-After",String(retrySeconds(Date.now())));headers.set("X-Buildzy-D1-Quota","exhausted");headers.set("Cache-Control","no-store");}
      if(e.tenantMaintenance){headers.set("Retry-After","60");headers.set("X-Robots-Tag","noindex");}
      return Response.json({...(quotaExhausted?{code:"D1_DAILY_QUOTA"}:{}),message:quotaExhausted?"Database daily capacity reached. Please retry after the daily reset.":status===500?"The service could not complete the request.":e.message,...(e.tenantMaintenance?{status:"tenant-maintenance"}:{})},{status,headers});
    }finally{if(tenantLease)try{await releaseTenantOperation(leaseDb,tenantLease);}catch(e){console.error("Tenant operation lease release failed",e.message);}}
  },
};


// Request-local D1 counters; no extra SQL or persistent writes.
export default worker;