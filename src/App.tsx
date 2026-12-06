/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import {
  syncUserProfileOnLogin,
  syncWardrobeOnLogin,
  saveGarmentToCloud,
  saveOutfitToCloud,
  updateGarmentFavoriteInCloud,
  markGarmentWornInCloud,
  deleteGarmentFromCloud,
  updateCloudUserPreferences,
  signOutFromGoogle,
  completeMagicEmailLinkIfPresent,
} from './services/firebaseWardrobeService';
import { Navbar } from './components/Navbar';
import { BottomNav, ActiveTab } from './components/BottomNav';
import { MotivationalBanner } from './components/MotivationalBanner';
import { WardrobeGallery } from './components/WardrobeGallery';
import { DailyOutfitSuggester } from './components/DailyOutfitSuggester';
import { StreetstyleFeed } from './components/StreetstyleFeed';
import { CommunitySection } from './components/CommunitySection';
import { OutfitBuilder } from './components/OutfitBuilder';
import { ScannerModal } from './components/ScannerModal';
import { LoginModal } from './components/LoginModal';
import { PremiumModal } from './components/PremiumModal';
import { TravelPlannerModal } from './components/TravelPlannerModal';
import {
  ClothingItem,
  Outfit,
  UserProfile,
  UserPlan,
  DailyUsage,
  UserColorimetry,
} from './types/wardrobe';
import { INITIAL_CLOTHES, SAMPLE_STARTER_PACK, INITIAL_USER } from './data/initialWardrobe';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const savedTheme = localStorage.getItem('tulook_theme');
      return savedTheme === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [currentTab, setCurrentTab] = useState<ActiveTab>('wardrobe');
  const [inspiredPrompt, setInspiredPrompt] = useState('');
  const [selectedInfluencerId, setSelectedInfluencerId] = useState<string | null>(null);
  const [preferredOutfitItem, setPreferredOutfitItem] = useState<ClothingItem | null>(null);
  const [userColorimetry, setUserColorimetry] = useState<UserColorimetry | null>(() => {
    try {
      const saved = localStorage.getItem('tulook_colorimetry');
      return saved ? (JSON.parse(saved) as UserColorimetry) : null;
    } catch {
      return null;
    }
  });

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [isTravelPlannerOpen, setIsTravelPlannerOpen] = useState(false);

  const [userPlan, setUserPlan] = useState<UserPlan>(() => {
    try {
      const saved = localStorage.getItem('tulook_plan');
      return saved === 'premium' ? 'premium' : 'free';
    } catch {
      return 'free';
    }
  });

  const getLocalDateStr = () => new Date().toLocaleDateString('en-CA');
  const todayDateStr = getLocalDateStr();
  const [dailyUsage, setDailyUsage] = useState<DailyUsage>(() => {
    try {
      const saved = localStorage.getItem('tulook_daily_usage');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.date === todayDateStr) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return {
      date: todayDateStr,
      outfitsGenerated: 0,
      weatherChecks: 0,
    };
  });

  const [clothes, setClothes] = useState<ClothingItem[]>(() => {
    try {
      const saved = localStorage.getItem('tulook_wardrobe_items');
      return saved ? JSON.parse(saved) : INITIAL_CLOTHES;
    } catch {
      return INITIAL_CLOTHES;
    }
  });

  const [user, setUser] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('tulook_user_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...INITIAL_USER,
          stylePersona: parsed.stylePersona || INITIAL_USER.stylePersona,
          location: parsed.location || INITIAL_USER.location,
          isLoggedIn: false,
        };
      }
      return INITIAL_USER;
    } catch {
      return INITIAL_USER;
    }
  });
  const [isAuthSyncing, setIsAuthSyncing] = useState(false);

  const activeUidRef = useRef<string | null>(null);
  const clothesRef = useRef<ClothingItem[]>(clothes);
  const userRef = useRef<UserProfile>(user);
  const planRef = useRef<UserPlan>(userPlan);

  useEffect(() => {
    clothesRef.current = clothes;
  }, [clothes]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    planRef.current = userPlan;
  }, [userPlan]);

  const [savedOutfits, setSavedOutfits] = useState<Outfit[]>(() => {
    try {
      const saved = localStorage.getItem('tulook_saved_outfits');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('tulook_theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch (e) {
      console.error(e);
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('tulook_wardrobe_items', JSON.stringify(clothes));
    } catch {
      try {
        const safeItems = clothes.slice(0, 50).map((item) => ({
          ...item,
          imageUrl: item.imageUrl.length > 300000 ? item.imageUrl.slice(0, 300000) : item.imageUrl,
        }));
        localStorage.setItem('tulook_wardrobe_items', JSON.stringify(safeItems));
      } catch (innerErr) {
        console.warn('Almacenamiento local restringido por el navegador:', innerErr);
      }
    }
  }, [clothes]);

  useEffect(() => {
    try {
      localStorage.setItem('tulook_user_profile', JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem('tulook_saved_outfits', JSON.stringify(savedOutfits));
    } catch (e) {
      console.error(e);
    }
  }, [savedOutfits]);

  useEffect(() => {
    try {
      if (userColorimetry) {
        localStorage.setItem('tulook_colorimetry', JSON.stringify(userColorimetry));
      } else {
        localStorage.removeItem('tulook_colorimetry');
      }
    } catch (e) {
      console.error(e);
    }
  }, [userColorimetry]);

  useEffect(() => {
    try {
      localStorage.setItem('tulook_plan', userPlan);
    } catch (e) {
      console.error(e);
    }
  }, [userPlan]);

  useEffect(() => {
    try {
      localStorage.setItem('tulook_daily_usage', JSON.stringify(dailyUsage));
    } catch (e) {
      console.error(e);
    }
  }, [dailyUsage]);

  useEffect(() => {
    const checkDayRollover = () => {
      const currentDay = getLocalDateStr();
      setDailyUsage((prev) => {
        if (prev.date !== currentDay) {
          return {
            date: currentDay,
            outfitsGenerated: 0,
            weatherChecks: 0,
          };
        }
        return prev;
      });
    };
    const interval = setInterval(checkDayRollover, 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    completeMagicEmailLinkIfPresent().catch(() => {
      // Prompt modal cleanly if user arrives on link from another device
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setIsAuthSyncing(true);
        try {
          const { profile, plan } = await syncUserProfileOnLogin(
            firebaseUser,
            userRef.current,
            planRef.current
          );
          setUser(profile);
          setUserPlan(plan);

          const mergedClothes = await syncWardrobeOnLogin(
            firebaseUser.uid,
            clothesRef.current
          );
          setClothes(mergedClothes);
          activeUidRef.current = firebaseUser.uid;
        } catch (err) {
          console.error('Error sincronizando sesión con Firebase:', err);
        } finally {
          setIsAuthSyncing(false);
        }
      } else {
        if (activeUidRef.current) {
          setClothes([]);
          try {
            localStorage.removeItem('tulook_wardrobe_items');
          } catch {
            // ignore storage errors
          }
        }
        activeUidRef.current = null;
        setUser((prev) => ({
          ...INITIAL_USER,
          stylePersona: prev.stylePersona || INITIAL_USER.stylePersona,
          location: prev.location || INITIAL_USER.location,
          isLoggedIn: false,
        }));
      }
    });

    return () => unsubscribe();
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleResetDailyUsage = () => {
    setDailyUsage({
      date: getLocalDateStr(),
      outfitsGenerated: 0,
      weatherChecks: 0,
    });
  };

  const handleIncrementOutfitUsage = () => {
    const currentDay = getLocalDateStr();
    setDailyUsage((prev) =>
      prev.date !== currentDay
        ? { date: currentDay, outfitsGenerated: 1, weatherChecks: 0 }
        : { ...prev, outfitsGenerated: prev.outfitsGenerated + 1 }
    );
  };

  const handleIncrementWeatherCheck = () => {
    const currentDay = getLocalDateStr();
    setDailyUsage((prev) =>
      prev.date !== currentDay
        ? { date: currentDay, outfitsGenerated: 0, weatherChecks: 1 }
        : { ...prev, weatherChecks: prev.weatherChecks + 1 }
    );
  };

  const handleSelectPlan = (newPlan: UserPlan) => {
    setUserPlan(newPlan);
    if (activeUidRef.current) {
      updateCloudUserPreferences(activeUidRef.current, { plan: newPlan }).catch(console.error);
    }
  };

  const handleSaveItem = (newItem: ClothingItem) => {
    setClothes((prev) => [newItem, ...prev]);
    setCurrentTab('wardrobe');
    if (activeUidRef.current) {
      saveGarmentToCloud(activeUidRef.current, newItem).catch(console.error);
    }
  };

  const handleToggleFavorite = (id: string) => {
    const target = clothes.find((item) => item.id === id);
    const nextFavorite = target ? !target.favorite : true;
    setClothes((prev) =>
      prev.map((item) => (item.id === id ? { ...item, favorite: nextFavorite } : item))
    );
    if (activeUidRef.current) {
      updateGarmentFavoriteInCloud(activeUidRef.current, id, nextFavorite).catch(console.error);
    }
  };

  const handleDeleteItem = (id: string) => {
    setClothes((prev) => prev.filter((item) => item.id !== id));
    if (activeUidRef.current) {
      deleteGarmentFromCloud(activeUidRef.current, id).catch(console.error);
    }
  };

  const handleMarkWorn = (id: string) => {
    const target = clothes.find((item) => item.id === id);
    const nextTimesWorn = (target?.timesWorn || 0) + 1;
    setClothes((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, timesWorn: nextTimesWorn, lastWorn: 'Hoy' } : item
      )
    );
    if (activeUidRef.current) {
      markGarmentWornInCloud(activeUidRef.current, id, nextTimesWorn, 'Hoy').catch(console.error);
    }
  };

  const handleMarkOutfitWorn = (items: ClothingItem[]) => {
    const itemIds = new Set(items.map((i) => i.id));
    const updatesForCloud: { id: string; timesWorn: number }[] = [];
    setClothes((prev) =>
      prev.map((item) => {
        if (!itemIds.has(item.id)) return item;
        const nextTimesWorn = item.timesWorn + 1;
        updatesForCloud.push({ id: item.id, timesWorn: nextTimesWorn });
        return { ...item, timesWorn: nextTimesWorn, lastWorn: 'Hoy' };
      })
    );
    if (activeUidRef.current) {
      const uid = activeUidRef.current;
      updatesForCloud.forEach((u) => {
        markGarmentWornInCloud(uid, u.id, u.timesWorn, 'Hoy').catch(console.error);
      });
    }
  };

  const handleSaveOutfit = (outfit: Outfit) => {
    setSavedOutfits((prev) => {
      if (prev.some((o) => o.id === outfit.id)) return prev;
      return [outfit, ...prev];
    });
    if (activeUidRef.current) {
      saveOutfitToCloud(activeUidRef.current, outfit).catch(console.error);
    }
  };

  const handleLoadSampleWardrobe = () => {
    setClothes(SAMPLE_STARTER_PACK);
    if (activeUidRef.current) {
      const uid = activeUidRef.current;
      SAMPLE_STARTER_PACK.forEach((item) => {
        saveGarmentToCloud(uid, item).catch(console.error);
      });
    }
  };

  const handleUpdateUserPreferences = async (updates: {
    stylePersona: string;
    location: string;
  }) => {
    setUser((prev) => ({ ...prev, ...updates }));
    if (activeUidRef.current) {
      await updateCloudUserPreferences(activeUidRef.current, updates);
    }
  };

  const handleLogout = async () => {
    await signOutFromGoogle();
  };

  const isDark = theme === 'dark';
  const showOutfitModeSwitch = currentTab === 'outfit' || currentTab === 'personal';

  return (
    <div
      className={`min-h-screen flex flex-col font-sans pb-20 md:pb-10 transition-colors duration-200 selection:bg-indigo-600 selection:text-white dark:selection:bg-indigo-400 dark:selection:text-slate-950 ${
        isDark
          ? 'bg-[#0F101A] text-slate-100'
          : 'bg-[#FBF8F4] text-slate-900'
      }`}
    >
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenScanner={() => setIsScannerOpen(true)}
        onOpenLogin={() => setIsLoginOpen(true)}
        user={user}
        userPlan={userPlan}
        onOpenPremium={() => setIsPremiumOpen(true)}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {showOutfitModeSwitch && (
          <div
            className={`inline-flex p-1 rounded-2xl border text-xs font-medium shadow-xs ${
              isDark ? 'bg-[#161726] border-indigo-950/80' : 'bg-white border-indigo-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setCurrentTab('outfit')}
              className={`px-4 py-1.5 rounded-xl transition-all ${
                currentTab === 'outfit'
                  ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-semibold shadow-sm'
                  : 'text-slate-500 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-indigo-300'
              }`}
            >
              Estilista IA
            </button>
            <button
              type="button"
              onClick={() => setCurrentTab('personal')}
              className={`px-4 py-1.5 rounded-xl transition-all ${
                currentTab === 'personal'
                  ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white font-semibold shadow-sm'
                  : 'text-slate-500 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-indigo-300'
              }`}
            >
              Armar Manual
            </button>
          </div>
        )}

        {currentTab === 'wardrobe' && (
          <WardrobeGallery
            clothes={clothes}
            onToggleFavorite={handleToggleFavorite}
            onDeleteItem={handleDeleteItem}
            onMarkWorn={handleMarkWorn}
            onOpenScanner={() => setIsScannerOpen(true)}
            onSelectForOutfit={(item) => {
              setPreferredOutfitItem(item);
              setCurrentTab('outfit');
            }}
            onLoadSampleWardrobe={handleLoadSampleWardrobe}
            userPlan={userPlan}
            onOpenPremium={() => setIsPremiumOpen(true)}
            isDark={isDark}
          />
        )}

        {currentTab === 'outfit' && (
          <DailyOutfitSuggester
            wardrobe={clothes}
            onMarkOutfitWorn={handleMarkOutfitWorn}
            savedOutfits={savedOutfits}
            onSaveOutfit={handleSaveOutfit}
            onOpenScanner={() => setIsScannerOpen(true)}
            onLoadSampleWardrobe={handleLoadSampleWardrobe}
            onSwitchToBuilder={() => setCurrentTab('personal')}
            userPlan={userPlan}
            dailyUsage={dailyUsage}
            onIncrementOutfitUsage={handleIncrementOutfitUsage}
            onIncrementWeatherCheck={handleIncrementWeatherCheck}
            onResetDailyUsage={handleResetDailyUsage}
            onOpenPremium={() => setIsPremiumOpen(true)}
            onOpenTravelPlanner={() => setIsTravelPlannerOpen(true)}
            initialPrompt={inspiredPrompt}
            preferredItem={preferredOutfitItem}
            onClearPreferredItem={() => setPreferredOutfitItem(null)}
            userColorimetry={userColorimetry}
            onChangeColorimetry={setUserColorimetry}
            selectedInfluencerId={selectedInfluencerId}
            onSelectInfluencerId={setSelectedInfluencerId}
            isDark={isDark}
          />
        )}

        {currentTab === 'streetstyle' && (
          <StreetstyleFeed
            onInspireWithOutfit={(streetOutfit) => {
              setInspiredPrompt(streetOutfit.urbanVibe || streetOutfit.title);
              setCurrentTab('outfit');
            }}
            isDark={isDark}
          />
        )}

        {currentTab === 'community' && (
          <CommunitySection
            currentUser={user}
            userPlan={userPlan}
            onOpenPremium={() => setIsPremiumOpen(true)}
            onOpenLogin={() => setIsLoginOpen(true)}
            onInspireWithInfluencer={(influencer) => {
              setSelectedInfluencerId(influencer.id);
              setInspiredPrompt(influencer.promptPreset);
              setCurrentTab('outfit');
            }}
            isDark={isDark}
          />
        )}

        {currentTab === 'personal' && (
          <OutfitBuilder
            wardrobe={clothes}
            onSaveOutfit={handleSaveOutfit}
            onOpenScanner={() => setIsScannerOpen(true)}
            onLoadSampleWardrobe={handleLoadSampleWardrobe}
            isDark={isDark}
          />
        )}
      </main>

      <footer className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-6">
        <MotivationalBanner isDark={isDark} />
      </footer>

      <BottomNav
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenScanner={() => setIsScannerOpen(true)}
        clothesCount={clothes.length}
        isDark={isDark}
      />

      <ScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        wardrobe={clothes}
        onSaveItem={handleSaveItem}
        userPlan={userPlan}
        onOpenPremium={() => setIsPremiumOpen(true)}
      />

      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        currentUser={user}
        onUpdatePreferences={handleUpdateUserPreferences}
        onLogout={handleLogout}
        isSyncing={isAuthSyncing}
        isDark={isDark}
      />

      <PremiumModal
        isOpen={isPremiumOpen}
        onClose={() => setIsPremiumOpen(false)}
        currentPlan={userPlan}
        onSelectPlan={handleSelectPlan}
        isDark={isDark}
      />

      <TravelPlannerModal
        isOpen={isTravelPlannerOpen}
        onClose={() => setIsTravelPlannerOpen(false)}
        wardrobe={clothes}
        userPlan={userPlan}
        onOpenPremium={() => setIsPremiumOpen(true)}
        isDark={isDark}
      />
    </div>
  );
}
