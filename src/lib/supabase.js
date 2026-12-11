import { createClient } from '@supabase/supabase-js';
import { config } from '../config.js';

export const configured = Boolean(
  config.supabaseUrl && !config.supabaseUrl.startsWith('YOUR_')
  && config.supabasePublishableKey && !config.supabasePublishableKey.startsWith('YOUR_')
);
export const client = configured ? createClient(config.supabaseUrl, config.supabasePublishableKey) : null;
