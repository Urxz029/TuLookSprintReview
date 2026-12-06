import {
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  signInAnonymously,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  appleProvider,
  auth,
  db,
  githubProvider,
  googleProvider,
  handleFirestoreError,
  microsoftProvider,
  OperationType,
} from '../firebase';
import {
  AuthProviderType,
  ClothingItem,
  ColorFamily,
  CommunityComment,
  CommunityPost,
  GarmentType,
  Occasion,
  Outfit,
  UserPlan,
  UserProfile,
  WeatherType,
} from '../types/wardrobe';
import { safeImageSrc, sanitizeTextInput } from '../utils/security';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const EMAIL_LINK_STORAGE_KEY = 'tulook_pending_email_link';

function sanitizeDocId(rawId: string, fallbackPrefix = 'item'): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now()}`;
}

function clampString(value: string | undefined, maxLen: number, fallback = ''): string {
  const normalized = sanitizeTextInput(value, maxLen);
  return normalized || fallback;
}

const VALID_TYPES: GarmentType[] = ['superior', 'inferior', 'abrigo', 'calzado', 'vestido', 'accesorio'];
const VALID_COLORS: ColorFamily[] = [
  'Blanco',
  'Negro',
  'Azul',
  'Beige',
  'Gris',
  'Marrón',
  'Verde',
  'Rojo',
  'Amarillo',
  'Rosa',
  'Multicolor',
];

function detectAuthProvider(firebaseUser: FirebaseUser): AuthProviderType {
  if (firebaseUser.isAnonymous) return 'anonymous';
  const primaryProvider = firebaseUser.providerData?.[0]?.providerId;
  if (primaryProvider === 'github.com') return 'github';
  if (primaryProvider === 'apple.com') return 'apple';
  if (primaryProvider === 'microsoft.com') return 'microsoft';
  if (primaryProvider === 'emailLink') return 'email_link';
  if (primaryProvider === 'password') return 'password';
  return 'google';
}

function buildGarmentPayload(uid: string, item: ClothingItem, includeCreatedAt: boolean) {
  const safeId = sanitizeDocId(item.id, 'item');
  const safeType: GarmentType = VALID_TYPES.includes(item.type) ? item.type : 'superior';
  const safeColor: ColorFamily = VALID_COLORS.includes(item.colorFamily) ? item.colorFamily : 'Negro';
  const safeHex = item.colorHex && item.colorHex.length >= 4 ? item.colorHex.slice(0, 32) : '#18181B';
  const safeImg = safeImageSrc(item.imageUrl).slice(0, 450000) || '/favicon.ico';

  const payload: Record<string, unknown> = {
    id: safeId,
    ownerId: uid,
    name: clampString(item.name, 160, 'Prenda sin nombre'),
    type: safeType,
    typeName: clampString(item.typeName, 100, safeType),
    colorFamily: safeColor,
    colorHex: safeHex,
    imageUrl: safeImg,
    season: (Array.isArray(item.season) ? item.season : ['primavera', 'otono'])
      .slice(0, 4)
      .map((s) => String(s).slice(0, 60)),
    occasions: (Array.isArray(item.occasions) ? item.occasions : ['casual'])
      .slice(0, 6)
      .map((o) => String(o).slice(0, 60)),
    tags: (Array.isArray(item.tags) ? item.tags : []).slice(0, 15).map((t) => String(t).slice(0, 60)),
    timesWorn: typeof item.timesWorn === 'number' && item.timesWorn >= 0 ? Math.min(item.timesWorn, 100000) : 0,
    favorite: Boolean(item.favorite),
    updatedAt: serverTimestamp(),
  };

  if (includeCreatedAt) {
    payload.createdAt = serverTimestamp();
  }
  if (item.brand && item.brand.trim()) {
    payload.brand = clampString(item.brand, 100);
  }
  if (item.lastWorn && item.lastWorn.trim()) {
    payload.lastWorn = clampString(item.lastWorn, 60);
  }
  if (item.material && item.material.trim()) {
    payload.material = clampString(item.material, 120);
  }

  return { safeId, payload };
}

// --- Multi-Provider Authentication ---
export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signInWithGitHub() {
  return signInWithPopup(auth, githubProvider);
}

export async function signInWithApple() {
  return signInWithPopup(auth, appleProvider);
}

export async function signInWithMicrosoft() {
  return signInWithPopup(auth, microsoftProvider);
}

export async function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(name: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (credential.user && name.trim()) {
    await updateProfile(credential.user, { displayName: clampString(name, 120, 'Estilista') });
  }
  try {
    if (credential.user) {
      await sendEmailVerification(credential.user);
    }
  } catch {
    // Verification email failure shouldn't block registration
  }
  return credential;
}

export async function sendMagicEmailLink(email: string) {
  const cleanEmail = email.trim();
  const actionCodeSettings = {
    url: window.location.origin,
    handleCodeInApp: true,
  };
  await sendSignInLinkToEmail(auth, cleanEmail, actionCodeSettings);
  try {
    window.localStorage.setItem(EMAIL_LINK_STORAGE_KEY, cleanEmail);
  } catch {
    // ignore storage errors
  }
}

export async function completeMagicEmailLinkIfPresent(fallbackEmail?: string): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!isSignInWithEmailLink(auth, window.location.href)) return false;

  let email = fallbackEmail?.trim() || '';
  if (!email) {
    try {
      email = window.localStorage.getItem(EMAIL_LINK_STORAGE_KEY) || '';
    } catch {
      email = '';
    }
  }
  if (!email) return false;

  await signInWithEmailLink(auth, email, window.location.href);
  try {
    window.localStorage.removeItem(EMAIL_LINK_STORAGE_KEY);
    const cleanUrl = window.location.origin + window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  } catch {
    // ignore cleanup errors
  }
  return true;
}

export function hasPendingEmailLink(): boolean {
  if (typeof window === 'undefined') return false;
  return isSignInWithEmailLink(auth, window.location.href);
}

export async function resetPasswordEmail(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function signInAsGuest() {
  return signInAnonymously(auth);
}

export async function signOutFromGoogle() {
  return signOut(auth);
}

// --- Profile & Preferences Sync ---
export async function syncUserProfileOnLogin(
  firebaseUser: FirebaseUser,
  fallbackProfile: UserProfile,
  localPlan: UserPlan
): Promise<{ profile: UserProfile; plan: UserPlan }> {
  const uid = firebaseUser.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const authProvider = detectAuthProvider(firebaseUser);

  const defaultDisplayName =
    authProvider === 'anonymous'
      ? 'Invitado Cloud'
      : firebaseUser.email
      ? firebaseUser.email.split('@')[0]
      : 'Estilista Tu Look';

  const resolvedName = clampString(firebaseUser.displayName || undefined, 120, defaultDisplayName);
  const resolvedEmail = clampString(firebaseUser.email || undefined, 200, '');
  const resolvedAvatar = safeImageSrc(firebaseUser.photoURL || undefined).slice(0, 1000);

  try {
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      const initialPlan: UserPlan = localPlan === 'premium' ? 'premium' : 'free';
      const stylePersona = clampString(fallbackProfile.stylePersona, 120, 'Streetwear & Urban Minimal');
      const location = clampString(fallbackProfile.location, 120, 'Santiago, CL');

      await setDoc(userRef, {
        uid,
        name: resolvedName,
        email: resolvedEmail,
        avatar: resolvedAvatar,
        stylePersona,
        location,
        plan: initialPlan,
        authProvider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return {
        profile: {
          id: uid,
          name: resolvedName,
          email: resolvedEmail,
          avatar: resolvedAvatar,
          stylePersona,
          location,
          isLoggedIn: true,
          plan: initialPlan,
          authProvider,
        },
        plan: initialPlan,
      };
    }

    const data = snap.data();
    const resolvedPlan: UserPlan = data.plan === 'premium' ? 'premium' : 'free';
    const resolvedPersona = clampString(data.stylePersona, 120, 'Streetwear & Urban Minimal');
    const resolvedLocation = clampString(data.location, 120, 'Santiago, CL');
    const cloudName = clampString(data.name, 120, resolvedName);
    const cloudAvatar = safeImageSrc(data.avatar).slice(0, 1000) || resolvedAvatar;

    if (
      data.name !== (firebaseUser.displayName ? resolvedName : cloudName) ||
      data.email !== resolvedEmail ||
      data.avatar !== (firebaseUser.photoURL ? resolvedAvatar : cloudAvatar) ||
      data.authProvider !== authProvider
    ) {
      await updateDoc(userRef, {
        name: firebaseUser.displayName ? resolvedName : cloudName,
        email: resolvedEmail,
        avatar: firebaseUser.photoURL ? resolvedAvatar : cloudAvatar,
        authProvider,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      profile: {
        id: uid,
        name: firebaseUser.displayName ? resolvedName : cloudName,
        email: resolvedEmail,
        avatar: firebaseUser.photoURL ? resolvedAvatar : cloudAvatar,
        stylePersona: resolvedPersona,
        location: resolvedLocation,
        isLoggedIn: true,
        plan: resolvedPlan,
        authProvider,
      },
      plan: resolvedPlan,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateCloudUserPreferences(
  uid: string,
  updates: { stylePersona?: string; location?: string; plan?: UserPlan; name?: string }
): Promise<void> {
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.stylePersona !== undefined) {
    payload.stylePersona = clampString(updates.stylePersona, 120, 'Streetwear & Urban Minimal');
  }
  if (updates.location !== undefined) {
    payload.location = clampString(updates.location, 120, 'Santiago, CL');
  }
  if (updates.plan !== undefined) {
    payload.plan = updates.plan === 'premium' ? 'premium' : 'free';
  }
  if (updates.name !== undefined && updates.name.trim()) {
    payload.name = clampString(updates.name, 120);
  }

  try {
    await updateDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

// --- Wardrobe CRUD ---
export async function syncWardrobeOnLogin(uid: string, localClothes: ClothingItem[]): Promise<ClothingItem[]> {
  const wardrobePath = `users/${uid}/wardrobe`;
  const wardrobeCol = collection(db, 'users', uid, 'wardrobe');

  try {
    const q = query(wardrobeCol, where('ownerId', '==', uid));
    const snapshot = await getDocs(q);

    const cloudItemsMap = new Map<string, ClothingItem>();
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const createdAtVal =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toISOString().split('T')[0]
          : typeof data.createdAt === 'string'
          ? data.createdAt
          : new Date().toISOString().split('T')[0];

      cloudItemsMap.set(docSnap.id, {
        id: docSnap.id,
        name: String(data.name || ''),
        type: (VALID_TYPES.includes(data.type) ? data.type : 'superior') as GarmentType,
        typeName: String(data.typeName || ''),
        colorFamily: (VALID_COLORS.includes(data.colorFamily) ? data.colorFamily : 'Negro') as ColorFamily,
        colorHex: String(data.colorHex || '#18181B'),
        brand: typeof data.brand === 'string' ? data.brand : undefined,
        imageUrl: safeImageSrc(String(data.imageUrl || '')),
        season: Array.isArray(data.season)
          ? (data.season as ('primavera' | 'verano' | 'otono' | 'invierno')[])
          : ['primavera', 'otono'],
        occasions: Array.isArray(data.occasions) ? (data.occasions as Occasion[]) : ['casual'],
        tags: Array.isArray(data.tags) ? (data.tags as string[]) : [],
        timesWorn: typeof data.timesWorn === 'number' ? data.timesWorn : 0,
        lastWorn: typeof data.lastWorn === 'string' ? data.lastWorn : undefined,
        favorite: Boolean(data.favorite),
        material: typeof data.material === 'string' ? data.material : undefined,
        createdAt: createdAtVal,
      });
    });

    const mergedMap = new Map<string, ClothingItem>(cloudItemsMap);
    for (const localItem of localClothes) {
      if (localItem.isSuggested) continue;
      const safeId = sanitizeDocId(localItem.id, 'item');
      if (!mergedMap.has(safeId)) {
        const normalizedLocal: ClothingItem = { ...localItem, id: safeId };
        mergedMap.set(safeId, normalizedLocal);
        const { payload } = buildGarmentPayload(uid, normalizedLocal, true);
        await setDoc(doc(db, 'users', uid, 'wardrobe', safeId), payload);
      }
    }

    return Array.from(mergedMap.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, wardrobePath);
  }
}

export async function saveGarmentToCloud(uid: string, item: ClothingItem): Promise<void> {
  const { safeId, payload } = buildGarmentPayload(uid, item, true);
  const itemPath = `users/${uid}/wardrobe/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'wardrobe', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, itemPath);
  }
}

export async function updateGarmentFavoriteInCloud(uid: string, itemId: string, favorite: boolean): Promise<void> {
  const safeId = sanitizeDocId(itemId, 'item');
  const itemPath = `users/${uid}/wardrobe/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'wardrobe', safeId), {
      favorite: Boolean(favorite),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, itemPath);
  }
}

export async function markGarmentWornInCloud(
  uid: string,
  itemId: string,
  timesWorn: number,
  lastWorn: string
): Promise<void> {
  const safeId = sanitizeDocId(itemId, 'item');
  const itemPath = `users/${uid}/wardrobe/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'wardrobe', safeId), {
      timesWorn: Math.max(0, Math.min(timesWorn, 100000)),
      lastWorn: clampString(lastWorn, 60, 'Hoy'),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, itemPath);
  }
}

export async function deleteGarmentFromCloud(uid: string, itemId: string): Promise<void> {
  const safeId = sanitizeDocId(itemId, 'item');
  const itemPath = `users/${uid}/wardrobe/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wardrobe', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemPath);
  }
}

// --- Saved Outfits Cloud Persistence ---
export async function saveOutfitToCloud(uid: string, outfit: Outfit): Promise<void> {
  const safeId = sanitizeDocId(outfit.id, 'outfit');
  const path = `users/${uid}/savedOutfits/${safeId}`;
  const validWeathers: WeatherType[] = ['soleado', 'templado', 'fresco', 'lluvioso', 'frio'];
  const safeWeather: WeatherType = validWeathers.includes(outfit.weather) ? outfit.weather : 'templado';

  const itemNames = Object.values(outfit.items)
    .filter((i): i is ClothingItem => Boolean(i))
    .slice(0, 10)
    .map((i) => clampString(i.name, 60, 'Prenda'));

  try {
    await setDoc(doc(db, 'users', uid, 'savedOutfits', safeId), {
      id: safeId,
      ownerId: uid,
      title: clampString(outfit.title, 160, 'Look Tu Look'),
      description: clampString(outfit.description, 500, 'Outfit guardado'),
      styleAdvice: clampString(outfit.styleAdvice, 500, ''),
      colorTheory: clampString(outfit.colorTheory, 500, ''),
      urbanVibe: clampString(outfit.urbanVibe, 140, 'Urbano'),
      weather: safeWeather,
      score: typeof outfit.score === 'number' ? Math.max(0, Math.min(100, outfit.score)) : 95,
      itemNames,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Circular Fashion Community Cloud CRUD (Zero PII) ---
export async function loadCommunityPostsFromCloud(): Promise<CommunityPost[]> {
  const path = 'communityPosts';
  try {
    const q = query(
      collection(db, 'communityPosts'),
      where('type', 'in', ['intercambio', 'venta', 'regalo']),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snapshot = await getDocs(q);
    const loaded: CommunityPost[] = [];

    for (const docSnap of snapshot.docs) {
      const data = docSnap.data();
      let comments: CommunityComment[] = [];
      try {
        const commentsQuery = query(
          collection(db, 'communityPosts', docSnap.id, 'comments'),
          where('postId', '==', docSnap.id),
          orderBy('createdAt', 'asc'),
          limit(30)
        );
        const commentsSnap = await getDocs(commentsQuery);
        comments = commentsSnap.docs.map((c) => {
          const cd = c.data();
          const timeStr =
            cd.createdAt instanceof Timestamp
              ? cd.createdAt.toDate().toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' })
              : 'Reciente';
          return {
            id: c.id,
            authorId: String(cd.authorId || ''),
            author: sanitizeTextInput(String(cd.authorName || 'Miembro'), 120),
            avatar: safeImageSrc(String(cd.authorAvatar || '')),
            text: sanitizeTextInput(String(cd.text || ''), 500),
            time: timeStr,
          };
        });
      } catch {
        comments = [];
      }

      const createdStr =
        data.createdAt instanceof Timestamp
          ? data.createdAt.toDate().toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })
          : 'Reciente';

      loaded.push({
        id: docSnap.id,
        authorId: String(data.authorId || ''),
        author: {
          name: sanitizeTextInput(String(data.authorName || 'Miembro Tu Look'), 120),
          avatar: safeImageSrc(String(data.authorAvatar || '')),
          location: sanitizeTextInput(String(data.zoneLabel || 'Santiago'), 120),
          rating: 5.0,
        },
        lat: typeof data.lat === 'number' ? data.lat : -33.4489,
        lng: typeof data.lng === 'number' ? data.lng : -70.6693,
        zoneLabel: sanitizeTextInput(String(data.zoneLabel || 'Santiago'), 120),
        type: data.type === 'regalo' ? 'regalo' : data.type === 'venta' ? 'venta' : 'intercambio',
        title: sanitizeTextInput(String(data.title || ''), 180),
        description: sanitizeTextInput(String(data.description || ''), 800),
        imageUrl: safeImageSrc(String(data.imageUrl || '')),
        size: sanitizeTextInput(String(data.size || 'Única'), 60),
        condition:
          data.condition === 'como_nuevo' || data.condition === 'buen_estado' || data.condition === 'vintage'
            ? data.condition
            : 'excelente',
        price: sanitizeTextInput(String(data.price || ''), 100),
        tags: Array.isArray(data.tags) ? data.tags.map((t) => sanitizeTextInput(String(t), 40)) : [],
        likes: typeof data.likesCount === 'number' ? data.likesCount : 0,
        isLiked: false,
        comments,
        createdAt: createdStr,
      });
    }

    return loaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCommunityPostInCloud(uid: string, post: CommunityPost): Promise<CommunityPost> {
  const safeId = sanitizeDocId(post.id, 'post');
  const path = `communityPosts/${safeId}`;
  try {
    await setDoc(doc(db, 'communityPosts', safeId), {
      id: safeId,
      authorId: uid,
      authorName: clampString(post.author.name, 120, 'Estilista Tu Look'),
      authorAvatar: safeImageSrc(post.author.avatar).slice(0, 1000),
      zoneLabel: clampString(post.zoneLabel, 120, 'Santiago'),
      lat: Math.max(-90, Math.min(90, Number(post.lat) || -33.4489)),
      lng: Math.max(-180, Math.min(180, Number(post.lng) || -70.6693)),
      type: post.type,
      title: clampString(post.title, 180, 'Prenda Circular'),
      description: clampString(post.description, 800, 'Disponible en comunidad'),
      imageUrl: safeImageSrc(post.imageUrl).slice(0, 450000) || '/favicon.ico',
      size: clampString(post.size, 60, 'Talla M'),
      condition: post.condition || 'excelente',
      price: clampString(post.price, 100, 'Intercambio'),
      tags: (post.tags || ['circular']).slice(0, 8).map((t) => sanitizeTextInput(String(t), 60)),
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...post, id: safeId, authorId: uid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleCommunityPostLikeInCloud(postId: string, delta: 1 | -1): Promise<void> {
  const safeId = sanitizeDocId(postId, 'post');
  const path = `communityPosts/${safeId}`;
  try {
    await updateDoc(doc(db, 'communityPosts', safeId), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addCommunityCommentInCloud(
  postId: string,
  uid: string,
  comment: CommunityComment
): Promise<void> {
  const safePostId = sanitizeDocId(postId, 'post');
  const safeCommentId = sanitizeDocId(comment.id, 'comment');
  const commentPath = `communityPosts/${safePostId}/comments/${safeCommentId}`;

  try {
    await setDoc(doc(db, 'communityPosts', safePostId, 'comments', safeCommentId), {
      id: safeCommentId,
      postId: safePostId,
      authorId: uid,
      authorName: clampString(comment.author, 120, 'Miembro'),
      authorAvatar: safeImageSrc(comment.avatar).slice(0, 1000),
      text: clampString(comment.text, 500, ''),
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'communityPosts', safePostId), {
      commentsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, commentPath);
  }
}
