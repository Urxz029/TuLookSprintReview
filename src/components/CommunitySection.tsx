import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  MessageSquare,
  Repeat,
  Gift,
  DollarSign,
  Plus,
  MapPin,
  Heart,
  Send,
  X,
  Lock,
  Navigation,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  CommunityPost,
  CommunityComment,
  FashionInfluencer,
  UserProfile,
  UserPlan,
} from '../types/wardrobe';
import { COMMUNITY_ZONES, INITIAL_COMMUNITY_POSTS } from '../data/initialWardrobe';
import { FAMOUS_INFLUENCERS } from '../data/styleCatalog';
import { CommunityRadiusMap, calculateDistanceKm } from './CommunityRadiusMap';
import { SafeImage } from './SafeImage';
import { sanitizeTextInput } from '../utils/security';
import {
  loadCommunityPostsFromCloud,
  createCommunityPostInCloud,
  toggleCommunityPostLikeInCloud,
  addCommunityCommentInCloud,
} from '../services/firebaseWardrobeService';
import { auth } from '../firebase';
import confetti from 'canvas-confetti';

interface CommunitySectionProps {
  currentUser: UserProfile;
  userPlan: UserPlan;
  onOpenPremium: () => void;
  onOpenLogin: () => void;
  onInspireWithInfluencer?: (influencer: FashionInfluencer) => void;
  isDark?: boolean;
}

const RADIUS_OPTIONS: { label: string; value: number | null }[] = [
  { label: '1 km', value: 1 },
  { label: '3 km', value: 3 },
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '25 km', value: 25 },
  { label: 'Todo', value: null },
];

export const CommunitySection: React.FC<CommunitySectionProps> = ({
  currentUser,
  userPlan,
  onOpenPremium,
  onOpenLogin,
  onInspireWithInfluencer,
  isDark = false,
}) => {
  const [subTab, setSubTab] = useState<'nearby' | 'influencers'>('nearby');
  const [posts, setPosts] = useState<CommunityPost[]>(INITIAL_COMMUNITY_POSTS);
  const [filterType, setFilterType] = useState<'all' | 'intercambio' | 'regalo' | 'venta'>('all');
  const [radiusKm, setRadiusKm] = useState<number | null>(10);
  const [userCenter, setUserCenter] = useState<{ lat: number; lng: number; label: string }>({
    lat: COMMUNITY_ZONES[0].lat,
    lng: COMMUNITY_ZONES[0].lng,
    label: COMMUNITY_ZONES[0].label,
  });
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [isPublishModalOpen, setIsPublishModalOpen] = useState(false);
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newType, setNewType] = useState<'intercambio' | 'regalo' | 'venta'>('intercambio');
  const [newSize, setNewSize] = useState('Talla M');
  const [newPrice, setNewPrice] = useState('Intercambio por otra prenda');
  const [newZoneId, setNewZoneId] = useState(COMMUNITY_ZONES[0].id);

  useEffect(() => {
    let active = true;
    const syncCommunity = async () => {
      if (!auth.currentUser) return;
      try {
        const cloudPosts = await loadCommunityPostsFromCloud();
        if (!active || cloudPosts.length === 0) return;
        setPosts((prev) => {
          const cloudIds = new Set(cloudPosts.map((p) => p.id));
          const remainingSeed = prev.filter((p) => !cloudIds.has(p.id));
          return [...cloudPosts, ...remainingSeed];
        });
      } catch {
        // Keep seeded listings gracefully
      }
    };
    syncCommunity();
    return () => {
      active = false;
    };
  }, [currentUser.isLoggedIn, currentUser.id]);

  const cardBg = isDark
    ? 'bg-[#161726] border-indigo-950/90 text-slate-100'
    : 'bg-white border-indigo-100 text-slate-900 shadow-[0_6px_24px_-10px_rgba(67,56,202,0.08)]';
  const subCardBg = isDark ? 'bg-[#101222] border-indigo-950' : 'bg-[#F8F5FE] border-indigo-100';
  const textMuted = isDark ? 'text-slate-400' : 'text-slate-500';

  const handleRequestGeolocation = () => {
    if (!navigator.geolocation) {
      setLocationNotice('Tu navegador no soporta geolocalización. Selecciona una comuna en el selector.');
      return;
    }
    setIsLocating(true);
    setLocationNotice('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCenter({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
          label: 'Tu ubicación actual',
        });
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        setLocationNotice('No pudimos acceder al GPS. Puedes elegir tu zona en el menú del mapa.');
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  };

  const postsWithinRadius = useMemo(() => {
    const withDist = posts.map((post) => ({
      post,
      distanceKm: calculateDistanceKm(userCenter.lat, userCenter.lng, post.lat, post.lng),
    }));

    return withDist
      .filter(({ post, distanceKm }) => {
        if (filterType !== 'all' && post.type !== filterType) return false;
        if (radiusKm !== null && distanceKm > radiusKm) return false;
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [posts, userCenter.lat, userCenter.lng, filterType, radiusKm]);

  const handleSelectPostOnMap = (postId: string) => {
    setSelectedPostId(postId);
    const el = document.getElementById(`community-post-${postId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleToggleLike = (id: string) => {
    let delta: 1 | -1 = 1;
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const isLiked = !p.isLiked;
          delta = isLiked ? 1 : -1;
          return {
            ...p,
            isLiked,
            likes: Math.max(0, isLiked ? p.likes + 1 : p.likes - 1),
          };
        }
        return p;
      })
    );
    if (auth.currentUser && !['post_1', 'post_2', 'post_3', 'post_4'].includes(id)) {
      toggleCommunityPostLikeInCloud(id, delta).catch(() => {});
    }
  };

  const handleSendComment = (postId: string) => {
    const cleanText = sanitizeTextInput(commentInputs[postId], 500);
    if (!cleanText) return;

    const newComment: CommunityComment = {
      id: `c_${Date.now()}`,
      authorId: currentUser.id,
      author: currentUser.isLoggedIn ? sanitizeTextInput(currentUser.name, 100) : 'Visitante',
      avatar: currentUser.avatar,
      text: cleanText,
      time: 'Justo ahora',
    };

    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p))
    );
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));

    if (auth.currentUser && !['post_1', 'post_2', 'post_3', 'post_4'].includes(postId)) {
      addCommunityCommentInCloud(postId, auth.currentUser.uid, newComment).catch(() => {});
    }
  };

  const handleOpenPublish = () => {
    if (!currentUser.isLoggedIn) {
      onOpenLogin();
      return;
    }
    if (userPlan === 'free') {
      onOpenPremium();
      return;
    }
    setIsPublishModalOpen(true);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = sanitizeTextInput(newTitle, 180);
    if (!cleanTitle) return;

    const chosenZone = COMMUNITY_ZONES.find((z) => z.id === newZoneId) || COMMUNITY_ZONES[0];
    setIsSubmittingPost(true);

    const draftPost: CommunityPost = {
      id: `post_${Date.now()}`,
      authorId: auth.currentUser?.uid || currentUser.id,
      author: {
        name: sanitizeTextInput(currentUser.name, 120) || 'Miembro',
        avatar: currentUser.avatar,
        location: chosenZone.label,
        rating: 5.0,
      },
      lat: chosenZone.lat + (Math.random() - 0.5) * 0.008,
      lng: chosenZone.lng + (Math.random() - 0.5) * 0.008,
      zoneLabel: chosenZone.label,
      type: newType,
      title: cleanTitle,
      description:
        sanitizeTextInput(newDescription, 800) ||
        'Prenda lista para coordinar entrega en la zona.',
      imageUrl: 'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80',
      size: sanitizeTextInput(newSize, 60) || 'Talla M',
      condition: 'excelente',
      price:
        newType === 'regalo'
          ? 'Gratis (Regalo comunitario)'
          : sanitizeTextInput(newPrice, 100) || 'Intercambio',
      tags: [newType, 'segunda-vida', 'circular'],
      likes: 0,
      isLiked: false,
      comments: [],
      createdAt: 'Hace un momento',
    };

    try {
      let savedPost = draftPost;
      if (auth.currentUser) {
        savedPost = await createCommunityPostInCloud(auth.currentUser.uid, draftPost);
      }
      setPosts((prev) => [savedPost, ...prev]);
      setIsPublishModalOpen(false);
      setNewTitle('');
      setNewDescription('');
      confetti({ particleCount: 40, spread: 50 });
    } catch {
      setPosts((prev) => [draftPost, ...prev]);
      setIsPublishModalOpen(false);
    } finally {
      setIsSubmittingPost(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-emerald-600 dark:text-emerald-400">
            Moda Circular & Íconos Reales
          </p>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold mt-0.5">
            Comunidad Circular
          </h2>
          <p className={`text-xs sm:text-sm ${textMuted} mt-1`}>
            Cambia, regala o vende prendas en tu radio cercano e inspírate con referentes reales de moda.
          </p>
        </div>

        <button
          onClick={handleOpenPublish}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-bold text-xs tracking-wide transition-all self-start sm:self-auto whitespace-nowrap ${
            userPlan === 'premium' && currentUser.isLoggedIn
              ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
              : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-900'
          }`}
        >
          {userPlan === 'premium' && currentUser.isLoggedIn ? (
            <>
              <Plus className="w-4 h-4" />
              <span>Publicar Prenda</span>
            </>
          ) : (
            <>
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              <span>{currentUser.isLoggedIn ? 'Publicar (Premium)' : 'Entrar para Publicar'}</span>
            </>
          )}
        </button>
      </div>

      {/* Sub-navegación ordenada para que no se amontone nada */}
      <div className={`inline-flex p-1 rounded-2xl border text-xs font-semibold ${cardBg}`}>
        <button
          type="button"
          onClick={() => setSubTab('nearby')}
          className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
            subTab === 'nearby'
              ? 'bg-emerald-600 text-white shadow-xs'
              : `${textMuted} hover:opacity-90`
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          <span>Mapa y Prendas Cercanas ({postsWithinRadius.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('influencers')}
          className={`px-4 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
            subTab === 'influencers'
              ? 'bg-gradient-to-r from-indigo-600 to-rose-600 text-white shadow-xs'
              : `${textMuted} hover:opacity-90`
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Referentes Reales ({FAMOUS_INFLUENCERS.length})</span>
        </button>
      </div>

      {/* PESTAÑA 1: MAPA POR RADIO + PRENDAS DE COMUNIDAD */}
      {subTab === 'nearby' && (
        <div className="space-y-5">
          <CommunityRadiusMap
            center={userCenter}
            radiusKm={radiusKm}
            postsWithDistance={postsWithinRadius}
            selectedPostId={selectedPostId}
            onSelectPost={handleSelectPostOnMap}
            onSelectZone={setUserCenter}
            onRequestGeolocation={handleRequestGeolocation}
            isLocating={isLocating}
            isDark={isDark}
          />

          {locationNotice && (
            <p className="text-xs text-amber-600 dark:text-amber-400 px-1">{locationNotice}</p>
          )}

          {/* Barra unificada: Filtro por Tipo + Filtro por Radio */}
          <div className={`p-3.5 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${cardBg}`}>
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {[
                { id: 'all', label: 'Todas', icon: null },
                { id: 'intercambio', label: 'Intercambios', icon: Repeat },
                { id: 'regalo', label: 'Regalos', icon: Gift },
                { id: 'venta', label: 'Venta', icon: DollarSign },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = filterType === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterType(tab.id as typeof filterType)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : isDark
                        ? 'bg-[#101222] text-slate-300 hover:bg-indigo-950'
                        : 'bg-[#F8F5FE] text-slate-700 hover:bg-indigo-50'
                    }`}
                  >
                    {Icon && <Icon className="w-3.5 h-3.5" />}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              <span className={`text-[11px] font-medium flex items-center gap-1 mr-1 whitespace-nowrap ${textMuted}`}>
                <Navigation className="w-3 h-3 text-emerald-500" />
                Radio:
              </span>
              {RADIUS_OPTIONS.map((opt) => {
                const active = radiusKm === opt.value;
                return (
                  <button
                    key={String(opt.value)}
                    type="button"
                    onClick={() => setRadiusKm(opt.value)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white font-bold'
                        : isDark
                        ? 'bg-[#101222] text-slate-400 hover:text-slate-200'
                        : 'bg-[#F8F5FE] text-slate-600 hover:text-indigo-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {postsWithinRadius.length === 0 ? (
            <div className={`p-8 rounded-3xl border text-center space-y-2 ${cardBg}`}>
              <p className="text-sm font-semibold">No hay prendas dentro de este radio ({radiusKm} km).</p>
              <p className={`text-xs ${textMuted}`}>
                Amplía el radio de búsqueda o cambia la categoría para ver más prendas cercanas.
              </p>
              <button
                type="button"
                onClick={() => setRadiusKm(null)}
                className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
              >
                Ver todas las zonas
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {postsWithinRadius.map(({ post, distanceKm }) => {
                const typeLabel =
                  post.type === 'intercambio' ? 'Intercambio' : post.type === 'regalo' ? 'Regalo' : 'Venta';
                const isHighlighted = selectedPostId === post.id;

                return (
                  <div
                    id={`community-post-${post.id}`}
                    key={post.id}
                    onClick={() => setSelectedPostId(post.id)}
                    className={`rounded-3xl border p-4 sm:p-5 transition-all ${cardBg} ${
                      isHighlighted ? 'ring-2 ring-emerald-500/70' : ''
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                      <div className="sm:col-span-4 relative aspect-square rounded-2xl overflow-hidden bg-slate-950">
                        <SafeImage
                          src={post.imageUrl}
                          alt={post.title}
                          fallbackLabel={post.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-indigo-950/80 text-white backdrop-blur-sm">
                          {typeLabel}
                        </span>
                        <span className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-emerald-600/90 text-white">
                          a {distanceKm.toFixed(1)} km
                        </span>
                      </div>

                      <div className="sm:col-span-8 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center space-x-2 min-w-0">
                              <SafeImage
                                src={post.author.avatar}
                                alt={post.author.name}
                                fallbackLabel={post.author.name.charAt(0)}
                                className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold truncate">{post.author.name}</p>
                                <p className={`text-[11px] ${textMuted} flex items-center truncate`}>
                                  <MapPin className="w-3 h-3 mr-1 text-emerald-500 flex-shrink-0" />
                                  {post.zoneLabel} · {post.createdAt}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleLike(post.id);
                              }}
                              className={`px-2.5 py-1 rounded-full border flex items-center space-x-1 text-xs transition-colors ${
                                post.isLiked
                                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                                  : isDark
                                  ? 'border-indigo-950 text-slate-400'
                                  : 'border-indigo-100 text-slate-600'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${post.isLiked ? 'fill-current' : ''}`} />
                              <span className="text-[11px] font-mono font-semibold">{post.likes}</span>
                            </button>
                          </div>

                          <h3 className="text-base font-bold leading-snug">{post.title}</h3>
                          <p className={`text-xs ${textMuted} mt-1 leading-relaxed`}>{post.description}</p>

                          <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs">
                            <span className="font-medium text-slate-700 dark:text-slate-300">{post.size}</span>
                            <span className="opacity-30">•</span>
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">{post.price}</span>
                          </div>
                        </div>

                        <div className={`p-3 rounded-2xl border ${subCardBg} space-y-2`}>
                          <div className="text-xs font-semibold flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-emerald-500" />
                            <span>Mensajes ({post.comments.length})</span>
                          </div>

                          {post.comments.length > 0 && (
                            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                              {post.comments.map((comment) => (
                                <div
                                  key={comment.id}
                                  className="text-xs p-2 rounded-xl bg-white dark:bg-[#161726] border border-indigo-100 dark:border-indigo-950"
                                >
                                  <div className="flex items-center justify-between mb-0.5">
                                    <span className="font-bold text-[11px]">{comment.author}</span>
                                    <span className={`text-[10px] ${textMuted}`}>{comment.time}</span>
                                  </div>
                                  <p className="text-[11px] opacity-90">{comment.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-1.5 pt-0.5">
                            <input
                              type="text"
                              placeholder="Escribe para coordinar..."
                              value={commentInputs[post.id] || ''}
                              onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleSendComment(post.id);
                                }
                              }}
                              className={`flex-1 px-3 py-1.5 rounded-xl text-xs border focus:outline-none focus:border-emerald-500 ${
                                isDark ? 'bg-[#161726] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => handleSendComment(post.id)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center space-x-1"
                            >
                              <Send className="w-3 h-3" />
                              <span>Enviar</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PESTAÑA 2: 10 REFERENTES E INFLUENCERS REALES */}
      {subTab === 'influencers' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
            <p className={`text-xs ${textMuted}`}>
              Elige a un referente real para adaptar automáticamente su silueta y actitud a tu Estilista IA y colorimetría.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {FAMOUS_INFLUENCERS.map((inf) => (
              <article
                key={inf.id}
                className={`group rounded-3xl border overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 ${cardBg}`}
              >
                <div>
                  <div className="relative aspect-[3/4] bg-slate-950 overflow-hidden">
                    <SafeImage
                      src={inf.imageUrl}
                      alt={inf.name}
                      fallbackLabel={inf.name}
                      className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                    <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                      <p className="text-[11px] uppercase tracking-wider text-rose-300 font-semibold">
                        {inf.styleTag} · {inf.colorimetryLabel}
                      </p>
                      <h4 className="text-lg font-serif font-bold leading-tight mt-0.5">
                        {inf.name}
                      </h4>
                      <p className="text-[11px] text-white/80">{inf.handle}</p>
                    </div>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <p className="text-xs font-semibold leading-snug">{inf.circularPick}</p>
                    <p className={`text-[11px] ${textMuted} leading-relaxed line-clamp-2`}>
                      {inf.bio}
                    </p>
                    <div className="flex items-center gap-1 pt-0.5">
                      {inf.paletteHexes.map((hex, idx) => (
                        <span
                          key={idx}
                          className="w-4 h-4 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                      <span className={`text-[10px] ${textMuted} ml-1 truncate`}>
                        Paleta firma
                      </span>
                    </div>
                  </div>
                </div>

                {onInspireWithInfluencer && (
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onInspireWithInfluencer(inf)}
                      className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all bg-gradient-to-r from-indigo-600 to-rose-600 hover:from-indigo-500 hover:to-rose-500 text-white"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Inspirarme con {inf.name.split(' ')[0]}</span>
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Modal para Publicar Prenda */}
      {isPublishModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className={`relative w-full max-w-lg rounded-3xl border p-6 shadow-2xl ${cardBg}`}>
            <button
              onClick={() => setIsPublishModalOpen(false)}
              className={`absolute top-4 right-4 p-2 rounded-full ${textMuted} hover:bg-indigo-50 dark:hover:bg-indigo-950`}
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <h3 className="text-lg font-serif font-bold">Publicar Prenda Cercana</h3>
              <p className={`text-xs ${textMuted}`}>
                Solo mostramos tu comuna aproximada para proteger tu privacidad.
              </p>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2">
                {(['intercambio', 'regalo', 'venta'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setNewType(t);
                      setNewPrice(
                        t === 'regalo'
                          ? 'Gratis (Regalo comunitario)'
                          : t === 'venta'
                          ? '$12.000 CLP'
                          : 'Intercambio por otra prenda'
                      );
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border capitalize ${
                      newType === t
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : isDark
                        ? 'bg-[#101222] border-indigo-950 text-slate-300'
                        : 'bg-[#F8F5FE] border-indigo-100 text-slate-700'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Título de la prenda</label>
                <input
                  type="text"
                  required
                  maxLength={180}
                  placeholder="Ej. Chaqueta Denim Vintage Talla M"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none focus:border-emerald-500 ${
                    isDark ? 'bg-[#101222] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                  }`}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold mb-1">Zona aproximada</label>
                  <select
                    value={newZoneId}
                    onChange={(e) => setNewZoneId(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-[#101222] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                    }`}
                  >
                    {COMMUNITY_ZONES.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Talla</label>
                  <input
                    type="text"
                    maxLength={60}
                    value={newSize}
                    onChange={(e) => setNewSize(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-[#101222] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Precio / Swap</label>
                  <input
                    type="text"
                    maxLength={100}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs ${
                      isDark ? 'bg-[#101222] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Estado y coordinación</label>
                <textarea
                  rows={2}
                  maxLength={800}
                  placeholder="Describe el estado y zona de encuentro cercana..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className={`w-full px-3 py-2 rounded-xl border text-xs ${
                    isDark ? 'bg-[#101222] border-indigo-950 text-slate-100' : 'bg-white border-indigo-100 text-slate-900'
                  }`}
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPublishModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-medium border ${
                    isDark ? 'border-indigo-950 text-slate-400' : 'border-indigo-100 text-slate-600'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPost}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  {isSubmittingPost && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Publicar</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
