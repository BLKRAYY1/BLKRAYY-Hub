import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export function useMaintenanceMode() {
  const [isMaintenance, setIsMaintenance] = useState(false);

  useEffect(() => {
    const fetchMaintenance = async () => {
      const { data } = await supabase
        .from('system_settings')
        .select('value')
        .eq('key', 'maintenance_mode')
        .single();
      setIsMaintenance(data?.value === 'true');
    };
    fetchMaintenance();

    const channel = supabase
      .channel('system_settings_maintenance')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'system_settings',
        filter: `key=eq.maintenance_mode`,
      }, (payload) => {
        if (payload.new && typeof payload.new === 'object' && 'value' in payload.new) {
          setIsMaintenance((payload.new as { value: string }).value === 'true');
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { isMaintenance };
}
