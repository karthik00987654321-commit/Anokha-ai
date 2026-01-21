
import { Conversation, VoiceProfile } from '../types';

const DB_NAME = 'AnokhaDB';
const DB_VERSION = 1;
const STORE_CONVERSATIONS = 'conversations';
const STORE_PROFILES = 'profiles';

class StorageService {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    if (this.db) return;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_CONVERSATIONS)) {
          db.createObjectStore(STORE_CONVERSATIONS, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORE_PROFILES)) {
          db.createObjectStore(STORE_PROFILES, { keyPath: 'id' });
        }
      };

      request.onsuccess = (event: any) => {
        this.db = event.target.result;
        resolve();
      };

      request.onerror = (event: any) => {
        console.error('Database error:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  private async getStore(name: string, mode: IDBTransactionMode): Promise<IDBObjectStore> {
    await this.init();
    const transaction = this.db!.transaction(name, mode);
    return transaction.objectStore(name);
  }

  async getAllConversations(): Promise<Conversation[]> {
    const store = await this.getStore(STORE_CONVERSATIONS, 'readonly');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => {
        // Sort by last updated descending
        const results = request.result as Conversation[];
        resolve(results.sort((a, b) => b.lastUpdated - a.lastUpdated));
      };
    });
  }

  async saveConversation(convo: Conversation): Promise<void> {
    const store = await this.getStore(STORE_CONVERSATIONS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.put(convo);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async deleteConversation(id: string): Promise<void> {
    const store = await this.getStore(STORE_CONVERSATIONS, 'readwrite');
    return new Promise((resolve, reject) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async getAllProfiles(): Promise<VoiceProfile[]> {
    const store = await this.getStore(STORE_PROFILES, 'readonly');
    return new Promise((resolve) => {
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
    });
  }

  async saveProfile(profile: VoiceProfile): Promise<void> {
    const store = await this.getStore(STORE_PROFILES, 'readwrite');
    return new Promise((resolve) => {
      const request = store.put(profile);
      request.onsuccess = () => resolve();
    });
  }

  async deleteProfile(id: string): Promise<void> {
    const store = await this.getStore(STORE_PROFILES, 'readwrite');
    return new Promise((resolve) => {
      const request = store.delete(id);
      request.onsuccess = () => resolve();
    });
  }
}

export const storageService = new StorageService();
