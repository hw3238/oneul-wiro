declare const __DATA_MODE__: 'supabase' | 'stub';

interface Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
}
