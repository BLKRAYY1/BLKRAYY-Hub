import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShoppingBag, Coins, Check, Lock, Sparkles, 
  ChevronRight, Star, Shield, Zap, LayoutGrid,
  Palette, UserCircle, Frame
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import Layout from '@/components/Layout';
import { formatCoins, CURRENCY_NAME } from '@/lib/index';
import type { Item, UserItem } from '@/lib/index';
import { toast } from 'sonner';

export default function Shop() {
  const { profile, refreshProfile } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [userItems, setUserItems] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'avatar' | 'border' | 'owned'>('all');

  const fetchData = async () => {
    setLoading(true);
    const [itemsRes, userItemsRes] = await Promise.all([
      supabase.from('items').select('*').order('price', { ascending: true }),
      supabase.from('user_items').select('*').eq('user_id', profile?.user_id)
    ]);
    if (itemsRes.data) setItems(itemsRes.data as Item[]);
    if (userItemsRes.data) setUserItems(userItemsRes.data as UserItem[]);
    setLoading(false);
  };

  useEffect(() => {
    if (profile) fetchData();
  }, [profile?.user_id]);

  const buyItem = async (item: Item) => {
    if (!profile) return;
    if (profile.rayy_coins < item.price) {
      toast.error(`Not enough ${CURRENCY_NAME}!`);
      return;
    }

    setBuyingId(item.id);
    const { error: purchaseError } = await supabase.from('user_items').insert({
      user_id: profile.user_id,
      item_id: item.id
    });

    if (purchaseError) {
      toast.error('Purchase failed');
    } else {
      // Deduct coins
      await supabase.from('profiles').update({
        rayy_coins: profile.rayy_coins - item.price
      }).eq('user_id', profile.user_id);
      
      // Log transaction
      await supabase.from('currency_transactions').insert({
        user_id: profile.user_id,
        amount: -item.price,
        type: 'spend',
        description: `Purchased item: ${item.name}`
      });

      toast.success(`Purchased ${item.name}!`);
      await refreshProfile();
      await fetchData();
    }
    setBuyingId(null);
  };

  const equipItem = async (item: Item, userItemId: string) => {
    if (!profile) return;
    
    // Unequip others of same type
    await supabase.from('user_items')
      .update({ is_equipped: false })
      .eq('user_id', profile.user_id)
      .neq('id', userItemId);

    // Equip this one
    const { error } = await supabase.from('user_items')
      .update({ is_equipped: true })
      .eq('id', userItemId);

    if (!error) {
      // Update profile record for easier access
      const updateData = item.type === 'avatar' 
        ? { equipped_avatar: item.image_url } 
        : { equipped_border: item.image_url };
      
      await supabase.from('profiles').update(updateData).eq('user_id', profile.user_id);
      
      toast.success(`${item.name} equipped!`);
      await refreshProfile();
      await fetchData();
    }
  };

  const isOwned = (itemId: string) => userItems.some(ui => ui.item_id === itemId);
  const getOwnedItem = (itemId: string) => userItems.find(ui => ui.item_id === itemId);

  const filteredItems = items.filter(i => {
    if (activeTab === 'all') return true;
    if (activeTab === 'owned') return isOwned(i.id);
    return i.type === activeTab;
  });

  return (
    <Layout title="NEON MARKET">
      <div className="p-4 space-y-6">
        
        {/* Balance Header */}
        <div className="p-6 rounded-3xl relative overflow-hidden border border-primary/20"
          style={{ background: 'oklch(0.16 0.03 250)', boxShadow: 'inset 0 0 40px oklch(0.65 0.28 270 / 0.1)' }}>
          <div className="absolute -top-12 -right-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl" />
          <div className="relative flex flex-col items-center text-center gap-2">
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Available Balance</p>
            <div className="flex items-center gap-3">
              <Coins className="w-8 h-8 text-primary drop-shadow-[0_0_12px_oklch(0.65_0.28_270)]" />
              <span className="text-4xl font-black text-foreground font-mono" style={{ fontFamily: 'Rajdhani, sans-serif' }}>
                {formatCoins(profile?.rayy_coins ?? 0)}
              </span>
            </div>
            <p className="text-[10px] text-primary font-bold tracking-widest mt-1 uppercase">RAYY COINS</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'all', label: 'All', icon: LayoutGrid },
            { id: 'avatar', label: 'Avatars', icon: UserCircle },
            { id: 'border', label: 'Borders', icon: Frame },
            { id: 'owned', label: 'My Gear', icon: Shield },
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border ${
                activeTab === tab.id 
                  ? 'bg-primary text-primary-foreground border-primary' 
                  : 'bg-muted/20 text-muted-foreground border-border/40 hover:border-primary/40'
              }`}>
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Items Grid */}
        <div className="grid grid-cols-2 gap-4">
          {loading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-3xl bg-muted/20 animate-pulse border border-border/20" />
            ))
          ) : filteredItems.length === 0 ? (
            <div className="col-span-2 py-12 text-center space-y-3">
              <ShoppingBag className="w-12 h-12 text-muted-foreground/20 mx-auto" />
              <p className="text-sm text-muted-foreground font-medium">No items found in this category.</p>
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const owned = getOwnedItem(item.id);
              const isBuying = buyingId === item.id;
              
              return (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative flex flex-col rounded-3xl border border-border/40 bg-muted/10 overflow-hidden hover:border-primary/50 transition-all"
                >
                  {/* Rarity Tag */}
                  <div className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest z-10 ${
                    item.rarity === 'legendary' ? 'bg-accent text-accent-foreground' :
                    item.rarity === 'epic' ? 'bg-purple-500 text-white' :
                    item.rarity === 'rare' ? 'bg-blue-500 text-white' :
                    'bg-muted-foreground/20 text-muted-foreground'
                  }`}>
                    {item.rarity}
                  </div>

                  {/* Preview Image */}
                  <div className="aspect-square relative flex items-center justify-center bg-muted/5 border-b border-border/20">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center border border-primary/20">
                        {item.type === 'avatar' ? <UserCircle className="w-8 h-8 text-primary" /> : <Frame className="w-8 h-8 text-primary" />}
                      </div>
                    )}
                    {owned?.is_equipped && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-green-500 flex items-center justify-center text-white shadow-lg shadow-green-500/30">
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="p-3 space-y-2 flex-1 flex flex-col">
                    <div className="flex-1">
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">{item.type}</p>
                      <h4 className="text-sm font-bold text-foreground truncate">{item.name}</h4>
                    </div>

                    {owned ? (
                      <button 
                        onClick={() => !owned.is_equipped && equipItem(item, owned.id)}
                        disabled={owned.is_equipped}
                        className={`w-full py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                          owned.is_equipped 
                            ? 'bg-green-500/10 text-green-500 border border-green-500/30' 
                            : 'bg-primary text-primary-foreground hover:shadow-lg hover:shadow-primary/20'
                        }`}
                      >
                        {owned.is_equipped ? 'Equipped' : 'Equip'}
                      </button>
                    ) : (
                      <button 
                        onClick={() => buyItem(item)}
                        disabled={isBuying || (profile?.rayy_coins ?? 0) < item.price}
                        className="w-full py-2 rounded-xl bg-muted/30 border border-border/50 text-[10px] font-black uppercase tracking-widest hover:border-primary/50 transition-all group-hover:bg-primary group-hover:text-primary-foreground flex items-center justify-center gap-1.5 disabled:opacity-40"
                      >
                        {isBuying ? (
                          <Sparkles className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <>
                            <Coins className="w-3.5 h-3.5" />
                            {item.price}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Quest Teaser */}
        <div className="p-4 rounded-3xl bg-accent/5 border border-accent/20 flex items-center justify-between group cursor-pointer"
          onClick={() => toast.info('Quests system coming in next update!')}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center border border-accent/20">
              <Zap className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">Need more coins?</p>
              <p className="text-[10px] text-muted-foreground">Complete daily quests for bonus rewards</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-accent group-hover:translate-x-1 transition-transform" />
        </div>

      </div>
    </Layout>
  );
}
