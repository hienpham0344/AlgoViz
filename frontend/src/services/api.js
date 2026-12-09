const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const TOKEN_KEY = "algoviz-token";
const REFRESH_TOKEN_KEY = "algoviz-refresh-token";
const USER_KEY = "algoviz-user";
const PUBLIC_CACHE_TTL_MS = 15 * 60 * 1000;
const USER_CACHE_TTL_MS = 5 * 60 * 1000;
const SESSION_CACHE_PREFIX = "algoviz-api-cache:";

const responseCache = new Map();
const inFlightRequests = new Map();

function getLocalStore() {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function getSessionStore() {
  try {
    return typeof sessionStorage !== "undefined" ? sessionStorage : null;
  } catch {
    return null;
  }
}

function hashScopeToken(token) {
  let hash = 2166136261;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

const getUserScope = () => {
  const token = getToken();
  if (!token) return "anon";
  const user = getUserData();
  if (user?.id !== undefined && user?.id !== null) return `id:${user.id}`;
  if (user?.username) return `u:${user.username}`;
  return `t:${hashScopeToken(token)}`;
};
const userCachePrefix = () => `usr:${getUserScope()}:`;
const userCacheKey = (key) => `${userCachePrefix()}${key}`;

function cloneCacheValue(value) {
  if (value === null || typeof value !== "object") return value;
  if (typeof structuredClone === "function") {
    try { return structuredClone(value); } catch { /* fallback */ }
  }
  try { return JSON.parse(JSON.stringify(value)); } catch { return value; }
}

function readCacheEntry(key) {
  const now = Date.now();
  const mem = responseCache.get(key);
  if (mem) {
    if (mem.expiresAt > now) return cloneCacheValue(mem.value);
    responseCache.delete(key);
  }
  const store = getSessionStore();
  if (!store) return undefined;
  const storageKey = `${SESSION_CACHE_PREFIX}${key}`;
  try {
    const raw = store.getItem(storageKey);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.expiresAt > now) {
      responseCache.set(key, parsed);
      return cloneCacheValue(parsed.value);
    }
    store.removeItem(storageKey);
  } catch {
    try { store.removeItem(storageKey); } catch { /* ignore */ }
  }
  return undefined;
}

function writeCacheEntry(key, value, ttlMs) {
  const cloned = cloneCacheValue(value);
  const entry = { value: cloned, expiresAt: Date.now() + ttlMs };
  responseCache.set(key, entry);
  const store = getSessionStore();
  if (!store) return;
  const storageKey = `${SESSION_CACHE_PREFIX}${key}`;
  const serialized = JSON.stringify(entry);
  try {
    store.setItem(storageKey, serialized);
  } catch {
    // Evict cached problem details first if sessionStorage approaches quota.
    try {
      for (let i = store.length - 1; i >= 0; i--) {
        const k = store.key(i);
        if (k && k.startsWith(`${SESSION_CACHE_PREFIX}pub:problems:detail:`)) {
          store.removeItem(k);
        }
      }
      store.setItem(storageKey, serialized);
    } catch { /* ignore storage quota limits */ }
  }
}

function removeExactCacheKey(key) {
  responseCache.delete(key);
  inFlightRequests.delete(key);
  const store = getSessionStore();
  if (store) {
    try { store.removeItem(`${SESSION_CACHE_PREFIX}${key}`); } catch { /* ignore */ }
  }
}

export function clearApiCache(prefix = "") {
  const store = getSessionStore();
  if (!prefix) {
    responseCache.clear();
    inFlightRequests.clear();
    if (store) {
      try {
        for (let i = store.length - 1; i >= 0; i--) {
          const k = store.key(i);
          if (k && k.startsWith(SESSION_CACHE_PREFIX)) store.removeItem(k);
        }
      } catch { /* ignore */ }
    }
    return;
  }
  for (const key of [...responseCache.keys()]) {
    if (key.startsWith(prefix)) responseCache.delete(key);
  }
  for (const key of [...inFlightRequests.keys()]) {
    if (key.startsWith(prefix)) inFlightRequests.delete(key);
  }
  if (store) {
    try {
      const storagePrefix = `${SESSION_CACHE_PREFIX}${prefix}`;
      for (let i = store.length - 1; i >= 0; i--) {
        const k = store.key(i);
        if (k && k.startsWith(storagePrefix)) store.removeItem(k);
      }
    } catch { /* ignore */ }
  }
}

function cachedRequest(keyOrFn, ttlMs, fetcher, { force = false } = {}) {
  const resolveKey = typeof keyOrFn === "function" ? keyOrFn : () => keyOrFn;
  const initialKey = resolveKey();
  if (!force) {
    const cached = readCacheEntry(initialKey);
    if (cached !== undefined) return Promise.resolve(cached);
    const existing = inFlightRequests.get(initialKey);
    if (existing) return existing;
  }

  const promise = Promise.resolve()
    .then(fetcher)
    .then((data) => {
      if (inFlightRequests.get(initialKey) === promise) {
        const finalKey = resolveKey();
        if (finalKey !== initialKey) {
          removeExactCacheKey(initialKey);
        }
        writeCacheEntry(finalKey, data, ttlMs);
      }
      return cloneCacheValue(data);
    })
    .finally(() => {
      if (inFlightRequests.get(initialKey) === promise) {
        inFlightRequests.delete(initialKey);
      }
    });

  inFlightRequests.set(initialKey, promise);
  return promise;
}

function prependSubmissionCache(key, result) {
  inFlightRequests.delete(key);
  const existing = readCacheEntry(key);
  if (Array.isArray(existing) && result?.id) {
    writeCacheEntry(key, [result, ...existing.filter((item) => item.id !== result.id)], USER_CACHE_TTL_MS);
  } else {
    removeExactCacheKey(key);
  }
}

export const getToken = () => {
  const store = getLocalStore();
  if (!store) return null;
  const token = store.getItem(TOKEN_KEY);
  return token && !/^(guest|offline)-session-/.test(token) ? token : null;
};
export const getRefreshToken = () => getLocalStore()?.getItem(REFRESH_TOKEN_KEY) ?? null;
export const getUserData = () => {
  const store = getLocalStore();
  if (!store) return null;
  try { return JSON.parse(store.getItem(USER_KEY) || "null"); }
  catch { return null; }
};

export function setAuthData(token, user, refreshToken) {
  const store = getLocalStore();
  if (!store) return;
  if (token) store.setItem(TOKEN_KEY, token);
  if (refreshToken) store.setItem(REFRESH_TOKEN_KEY, refreshToken);
  if (user) {
    store.setItem(USER_KEY, JSON.stringify(user));
    store.setItem("algoviz-user-name", user.fullName || user.username || "");
  }
  store.setItem("algoviz-auth", "true");
}

export function clearAuthData() {
  const store = getLocalStore();
  if (store) {
    [TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY, "algoviz-user-name", "algoviz-user-profile"]
      .forEach((key) => store.removeItem(key));
    store.setItem("algoviz-auth", "false");
  }
  clearApiCache("usr:");
}

function expireSession() {
  clearAuthData();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("algoviz:logout"));
  }
}

let refreshPromise = null;
async function refreshSession() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    expireSession();
    throw new Error("Session expired. Please sign in again.");
  }
  try {
    const data = await request("/auth/refresh", {
      method: "POST", body: JSON.stringify({ refreshToken }),
    }, { public: true });
    if (getRefreshToken() !== refreshToken) throw new Error("The active session changed.");
    if (!data?.token) {
      const error = new Error("Session expired. Please sign in again.");
      error.status = 401;
      throw error;
    }
    setAuthData(data.token, data.user, data.refreshToken);
  } catch (error) {
    // A temporary outage must not erase an otherwise valid refresh token.
    if (getRefreshToken() !== refreshToken || !error.status || error.status >= 500) throw error;
    expireSession();
    throw new Error("Session expired. Please sign in again.", { cause: error });
  }
}

async function request(endpoint, options = {}, settings = {}) {
  const token = settings.public ? null : getToken();
  const headers = { "Content-Type": "application/json", ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options, headers, signal: options.signal || AbortSignal.timeout(60000),
    });
  } catch (cause) {
    throw new Error("Cannot connect to the server. Please try again.", { cause });
  }
  if (response.status === 401 && !settings.public && !settings.retry) {
    if (!refreshPromise) {
      refreshPromise = refreshSession().finally(() => { refreshPromise = null; });
    }
    await refreshPromise;
    return request(endpoint, options, { ...settings, retry: true });
  }
  if (response.status === 204) return null;
  const rawText = await response.text();
  const contentType = response.headers?.get?.("content-type") || "";
  let data = null;
  if (rawText) {
    if (!contentType || contentType.includes("json")) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }
    } else if (response.ok) {
      return rawText;
    }
  }
  if (!response.ok) {
    if (response.status === 401 && !settings.public) expireSession();
    const details = data?.data && typeof data.data === "object"
      ? Object.values(data.data).filter((value) => typeof value === "string").join(". ") : "";
    const error = new Error(details || data?.message || data?.error || (rawText && !data ? rawText : "") || `Request failed (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  if (!rawText) return null;
  if (data === null) throw new Error("The server returned an invalid response. Please try again.");
  return data;
}

async function authenticate(endpoint, credentials) {
  const data = await request(endpoint, {
    method: "POST", body: JSON.stringify(credentials),
  }, { public: true });
  if (!data?.token || !data?.user) throw new Error("The server returned an invalid sign-in response.");
  clearAuthData();
  setAuthData(data.token, data.user, data.refreshToken);
  return data;
}

export const api = {
  login: (usernameOrEmail, password) => authenticate("/auth/login", { usernameOrEmail, password }),
  register: (username, email, password, fullName) => authenticate("/auth/register", {
    username, email, password, fullName: fullName || username,
  }),
  logout: async () => {
    const logoutRequest = request("/auth/logout", {
      method: "POST", body: JSON.stringify({ refreshToken: getRefreshToken() }),
    }, { retry: true });
    expireSession();
    await logoutRequest;
  },
  getProblems: (difficulty = "", category = "", options = {}) => {
    const params = new URLSearchParams();
    if (difficulty) params.set("difficulty", difficulty);
    if (category) params.set("category", category);
    const cacheKey = `pub:problems:list:${difficulty}:${category}`;
    return cachedRequest(
      cacheKey,
      PUBLIC_CACHE_TTL_MS,
      () => request(`/problems${params.size ? `?${params}` : ""}`, {}, { public: true }),
      options,
    );
  },
  getProblemById: (id, options = {}) => cachedRequest(
    `pub:problems:detail:${id}`,
    PUBLIC_CACHE_TTL_MS,
    () => request(`/problems/${id}`, {}, { public: true }),
    options,
  ),
  runCode: (language, code, customInput = "") => request("/submissions/run", {
    method: "POST", body: JSON.stringify({ language, code, customInput }),
  }, { public: true }),
  submitCode: async (problemId, language, code) => {
    const result = await request("/submissions/submit", {
      method: "POST", body: JSON.stringify({ problemId, language, code }),
    });
    prependSubmissionCache(userCacheKey("submissions:history"), result);
    prependSubmissionCache(userCacheKey(`submissions:problem:${problemId}`), result);
    removeExactCacheKey(userCacheKey("profile"));
    return result;
  },
  getSubmissionHistory: (options = {}) => cachedRequest(
    () => userCacheKey("submissions:history"),
    USER_CACHE_TTL_MS,
    () => request("/submissions/history"),
    options,
  ),
  getProblemSubmissions: (problemId, options = {}) => cachedRequest(
    () => userCacheKey(`submissions:problem:${problemId}`),
    USER_CACHE_TTL_MS,
    () => request(`/submissions/problem/${problemId}`),
    options,
  ),
  deleteSubmission: async (id) => {
    const res = await request(`/submissions/${id}`, { method: "DELETE" });
    const subPrefix = userCacheKey("submissions:");
    const keysToUpdate = new Set(
      [...responseCache.keys()].filter((key) => key.startsWith(subPrefix)),
    );
    const store = getSessionStore();
    if (store) {
      try {
        const storagePrefix = `${SESSION_CACHE_PREFIX}${subPrefix}`;
        for (let i = 0; i < store.length; i++) {
          const k = store.key(i);
          if (k && k.startsWith(storagePrefix)) {
            keysToUpdate.add(k.slice(SESSION_CACHE_PREFIX.length));
          }
        }
      } catch { /* ignore */ }
    }
    for (const key of keysToUpdate) {
      const existing = readCacheEntry(key);
      if (Array.isArray(existing)) {
        writeCacheEntry(key, existing.filter((item) => item.id !== id), USER_CACHE_TTL_MS);
      } else {
        removeExactCacheKey(key);
      }
    }
    for (const key of [...inFlightRequests.keys()]) {
      if (key.startsWith(subPrefix)) inFlightRequests.delete(key);
    }
    removeExactCacheKey(userCacheKey("profile"));
    return res;
  },
  analyzeCode: (code, language = "python", problemContext = "") => request("/ai/analyze", {
    method: "POST", body: JSON.stringify({ code, language, problemContext }),
  }, { public: true }),
  getProfile: (options = {}) => cachedRequest(
    () => userCacheKey("profile"),
    USER_CACHE_TTL_MS,
    () => request("/users/me"),
    options,
  ),
  getLearningProgress: (options = {}) => cachedRequest(
    () => userCacheKey("learning-progress"),
    USER_CACHE_TTL_MS,
    () => request("/users/learning-progress"),
    options,
  ),
  saveLearningProgress: async (courseId, lessonId, completed) => {
    const res = await request("/users/learning-progress", {
      method: "PUT", body: JSON.stringify({ courseId, lessonId, completed }),
    });
    const progressKey = userCacheKey("learning-progress");
    const existing = readCacheEntry(progressKey);
    if (Array.isArray(existing)) {
      const remaining = existing.filter(
        (item) => item.courseId !== courseId || item.lessonId !== lessonId,
      );
      writeCacheEntry(
        progressKey,
        completed ? [...remaining, { courseId, lessonId }] : remaining,
        USER_CACHE_TTL_MS,
      );
    }
    inFlightRequests.delete(progressKey);
    return res;
  },
  updateProfile: async (profile) => {
    const user = await request("/users/profile", { method: "PUT", body: JSON.stringify(profile) });
    setAuthData(null, user);
    const profileKey = userCacheKey("profile");
    writeCacheEntry(profileKey, user, USER_CACHE_TTL_MS);
    inFlightRequests.delete(profileKey);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("algoviz:profile-updated"));
    }
    return user;
  },
  changePassword: (currentPassword, newPassword) => request("/users/password", {
    method: "PUT", body: JSON.stringify({ currentPassword, newPassword }),
  }),
};
