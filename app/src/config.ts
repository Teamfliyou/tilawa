import { Capacitor } from '@capacitor/core';

declare const __BUILD__: number;
export const BUILD = __BUILD__;

/** Adresse du site : l'application Android y lit l'API et ses mises à jour. */
export const SITE = 'https://tilawa-tan.vercel.app';
/** `versionCode` du dernier APK publié : les applications plus anciennes proposent de l'installer. À augmenter APRÈS sa publication. */
export const APK_VERSION = 2;
export const APK_ADRESSE = 'https://github.com/Teamfliyou/tilawa/releases/latest/download/tilawa.apk';
export const NATIF = Capacitor.isNativePlatform();
export const API = NATIF ? SITE : '';
