import type { Generated } from 'kysely';

export interface DefaultPreferencesTable {
  id: Generated<number>;
  notification_type: string;
  channel: string;
  enabled: boolean;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface UserPreferenceOverridesTable {
  id: Generated<number>;
  user_id: string;
  notification_type: string;
  channel: string;
  enabled: boolean;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface UserQuietHoursTable {
  id: Generated<number>;
  user_id: string;
  enabled: boolean;
  start_time: string;
  end_time: string;
  timezone: string;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface GlobalPoliciesTable {
  id: Generated<number>;
  notification_type: string;
  channel: string;
  region: string;
  allowed: boolean;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface Database {
  default_preferences: DefaultPreferencesTable;
  user_preference_overrides: UserPreferenceOverridesTable;
  user_quiet_hours: UserQuietHoursTable;
  global_policies: GlobalPoliciesTable;
}
