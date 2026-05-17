import { Capacitor } from '@capacitor/core';

// Automatically use the host machine's IP address
export const API_BASE_URL = Capacitor.isNativePlatform() ? 'http://192.168.0.198:5000' : 'http://localhost:5000';
