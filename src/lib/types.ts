// Database Types based on Supabase schema
export interface Profile {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  updated_at: string;
}

export interface Family {
  id: string;
  owner_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  email: string;
  name: string;
  user_id: string | null;
  notification_preferences: NotificationPreferences;
  status: 'invited' | 'active' | 'unsubscribed';
  invitation_token: string;
  created_at: string;
  updated_at: string;
}

export interface Vital {
  id: string;
  family_id: string;
  vital_type: VitalType;
  value_numeric: number | null;
  value_json: Record<string, any> | null;
  unit: string;
  notes: string | null;
  recorded_by: string;
  recorded_at: string;
  created_at: string;
}

// Vital Types
export type VitalType = 
  | 'blood_pressure'
  | 'heart_rate'
  | 'blood_glucose'
  | 'weight'
  | 'temperature'
  | 'oxygen_saturation'
  | 'custom';

// Notification Preferences
export interface NotificationPreferences {
  enabled: boolean;
  frequency: 'immediate' | 'daily' | 'weekly';
  types: VitalType[] | ['all'];
  threshold_alerts?: boolean;
}

// Blood Pressure specific type (stored in value_json)
export interface BloodPressureValue {
  systolic: number;
  diastolic: number;
}

// Extended types with relations
export interface FamilyWithMembers extends Family {
  family_members: FamilyMember[];
}

export interface VitalWithRecorder extends Vital {
  recorder: Profile;
}

// Form types
export interface VitalFormData {
  vital_type: VitalType;
  value_numeric?: number;
  value_json?: Record<string, any>;
  unit: string;
  notes?: string;
  recorded_at?: string;
}

export interface FamilyMemberFormData {
  email: string;
  name: string;
  notification_preferences?: Partial<NotificationPreferences>;
}

// API Response types
export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Email types
export interface EmailTemplate {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export interface VitalNotificationData {
  vital: VitalWithRecorder;
  family: Family;
  familyMember: FamilyMember;
  vitalDisplayValue: string;
}

export interface InvitationEmailData {
  inviterName: string;
  familyName: string;
  invitationToken: string;
  appUrl: string;
}

// Utility types
export type CreateVitalInput = Omit<Vital, 'id' | 'created_at'>;
export type UpdateVitalInput = Partial<Pick<Vital, 'value_numeric' | 'value_json' | 'unit' | 'notes'>>;

export type CreateFamilyMemberInput = Omit<FamilyMember, 'id' | 'created_at' | 'updated_at' | 'invitation_token'>;
export type UpdateFamilyMemberInput = Partial<Pick<FamilyMember, 'name' | 'notification_preferences' | 'status'>>;
