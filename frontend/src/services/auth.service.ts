import { AUTH_KEY } from "../constants/storage-key";
import { AccessToken } from "../models/login";
import { decodeToken } from "../utils/jwt";
import {
  getFromLocalStorage,
  removeFromLocalStorage,
  setToLocalStorage,
} from "../utils/local-storage";
import { validateTokenPayload } from "../utils/auth-validator";

const AUTH_CHANGE_EVENT = "story-spark-auth-change";

const emitAuthChange = () => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};
const normalizeTokenPayload = (
  decodedData: RawJwtPayload,
): RawJwtPayload => ({
  ...decodedData,
  userId:
    decodedData.userId ||
    decodedData._id ||
    decodedData.sub ||
    "",
});

export type AuthUserInfo = {
  email: string;
  userId: string;
  name: string;
  postsCount: number;
  role: string;
  subscriptionType: string;
  exp: number;
  iat: number;
  avatar?: string;
};

// Raw shape of the decoded JWT payload — fields are optional because
// different token versions or providers may omit some of them
interface RawJwtPayload {
  email?: string;
  userId?: string;
  _id?: string;
  sub?: string;
  name?: string;
  postsCount?: number;
  role?: string;
  subscriptionType?: string;
  exp?: number;
  iat?: number;
  avatar?: string;
}

// Maps raw JWT payload to a typed AuthUserInfo object
// Uses optional chaining + fallbacks to safely handle any missing fields
const buildUserInfo = (decodedData: RawJwtPayload): AuthUserInfo => ({
  email: decodedData?.email || "",
  userId: decodedData?.userId || decodedData?._id || decodedData?.sub || "",
  name: decodedData?.name || "",
  postsCount: decodedData?.postsCount || 0,
  role: decodedData?.role || "guest",
  subscriptionType: decodedData?.subscriptionType || "free",
  exp: decodedData?.exp || 0,
  iat: decodedData?.iat || 0,
  avatar: decodedData?.avatar || undefined,
});

export const getValidDecodedToken = () => {
  const authToken = getFromLocalStorage(AUTH_KEY);

  if (!authToken) return null;

  try {
    const decodedData = decodeToken(authToken) as RawJwtPayload;
    const normalizedData = normalizeTokenPayload(decodedData);

    validateTokenPayload(
      normalizedData as Record<string, unknown>,
    );

    return buildUserInfo(normalizedData);
  } catch (error) {
    console.error("Invalid auth token:", error);
    removeFromLocalStorage(AUTH_KEY);
    return null;
  }
};
export const storeUserInfo = ({ accessToken }: AccessToken) => {
  try {
    const decodedData = decodeToken(accessToken) as RawJwtPayload;
    const normalizedData = normalizeTokenPayload(decodedData);

    validateTokenPayload(
      normalizedData as Record<string, unknown>,
    );
  } catch (error) {
    console.error("Refusing to store invalid access token:", error);

    throw new Error(
      "Received an invalid access token. Please try logging in again.",
    );
  }

  const result = setToLocalStorage(AUTH_KEY, accessToken);
  emitAuthChange();

  return result;
};

export const getUserInfo = (): AuthUserInfo | null => {
  return getValidDecodedToken();
};

export const isLoggedIn = () => {
  return getUserInfo() !== null;
};

export const removeUserInfo = () => {
  const result = removeFromLocalStorage(AUTH_KEY);
  emitAuthChange();
  return result;
};

export const getToken = () => getFromLocalStorage(AUTH_KEY);

export const authChangeEventName = AUTH_CHANGE_EVENT;
