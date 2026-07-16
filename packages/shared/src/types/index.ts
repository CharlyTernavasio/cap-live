export type AssetStatus = 'CREATED'|'IN_STOCK'|'ASSIGNED'|'SOLD'|'ACTIVE'|'LOST'|'DAMAGED'|'RETIRED';
export type IdentifierType = 'RFID_EPC'|'NFC_UID'|'QR_CODE'|'BARCODE'|'SERIAL_NUMBER'|'BLE_BEACON';
export type ReadTechnology = 'RFID'|'NFC'|'QR'|'BARCODE'|'MANUAL';
export type InputSourceType = 'MOCK'|'CSV'|'RFID_READER'|'NFC_READER'|'QR_SCANNER'|'BARCODE_SCANNER'|'MOBILE_APP';
export type LocationType = 'WAREHOUSE'|'BOX'|'STORE'|'EVENT_VENUE'|'STAND'|'CHECKPOINT'|'SPORT_ZONE'|'CUSTOMER';
export type InventorySessionStatus = 'OPEN'|'PROCESSING'|'CLOSED'|'CANCELLED';
export type InventoryEventType = 'CREATED'|'RECEIVED'|'SCANNED'|'MOVED'|'SOLD'|'RETURNED'|'MISSING'|'FOUND'|'DAMAGED'|'ASSIGNED_TO_EVENT';
export type PartyType = 'CUSTOMER'|'FAN'|'ATHLETE'|'STAFF'|'ORGANIZATION'|'SPONSOR'|'OPERATOR';
export type OwnershipType = 'OWNER'|'ASSIGNED_TO'|'BORROWED_BY'|'REGISTERED_TO'|'CLAIMED_BY';
export type CampaignType = 'CONCERT'|'SPORT_EVENT'|'RACE'|'RETAIL_DROP'|'BRAND_ACTIVATION'|'LOYALTY_PROGRAM'|'PRODUCT_LAUNCH';
export type CampaignAssetRole = 'MERCHANDISE'|'ACCESS_PASS'|'MEDAL'|'KIT'|'COLLECTIBLE'|'REWARD';
export type EngagementEventType = 'NFC_TAP'|'QR_SCAN'|'WELCOME_VIEWED'|'CONTENT_UNLOCKED'|'REWARD_CLAIMED'|'CHECKPOINT_REACHED'|'AUTHENTICATED'|'PROFILE_LINKED'|'GAME_ACTION';
export type EngagementChannel = 'NFC'|'QR'|'WEB'|'MOBILE'|'RFID'|'MANUAL';
export type RewardType = 'DISCOUNT'|'CONTENT'|'BADGE'|'POINTS'|'ACCESS'|'CERTIFICATE'|'COLLECTIBLE';

export interface NormalizedReadEvent {
  technology: ReadTechnology;
  identifierType: IdentifierType;
  identifierValue: string;
  sourceId: string;
  locationId?: string;
  signalStrength?: number;
  readAt: string;
  rawPayload: Record<string, unknown>;
}

export interface Product {
  id: string; organizationId: string; sku: string; name: string;
  description?: string; category?: string; vertical?: string;
  attributesJson: Record<string, unknown>; createdAt: string; updatedAt: string;
}
export interface Asset {
  id: string; productId: string; serialNumber?: string; status: AssetStatus;
  currentLocationId?: string; metadataJson: Record<string, unknown>;
  createdAt: string; updatedAt: string;
  product?: Product; identifiers?: AssetIdentifier[]; currentLocation?: Location;
}
export interface AssetIdentifier {
  id: string; assetId: string; identifierType: IdentifierType;
  identifierValue: string; active: boolean; metadataJson: Record<string, unknown>;
  assignedAt: string; createdAt: string;
}
export interface Location {
  id: string; organizationId: string; locationType: LocationType; name: string;
  description?: string; parentLocationId?: string; metadataJson: Record<string, unknown>; createdAt: string;
}
export interface Party {
  id: string; partyType: PartyType; name: string; email?: string; phone?: string;
  externalReference?: string; metadataJson: Record<string, unknown>; createdAt: string;
}
export interface Campaign {
  id: string; organizationId: string; campaignType: CampaignType; name: string;
  description?: string; startDate?: string; endDate?: string; locationId?: string;
  metadataJson: Record<string, unknown>; createdAt: string;
}
export interface Reward {
  id: string; campaignId: string; name: string; description?: string;
  rewardType: RewardType; rulesJson: Record<string, unknown>; active: boolean; createdAt: string;
}
export interface EngagementEvent {
  id: string; assetId: string; partyId?: string; campaignId?: string;
  eventType: EngagementEventType; channel: EngagementChannel;
  metadataJson: Record<string, unknown>; createdAt: string;
}
export interface ExperienceResponse {
  asset: Asset; party?: Party; campaign?: Campaign;
  engagementEvent: EngagementEvent; unlockedRewards: Reward[]; message: string;
}
