<<<<<<< HEAD
/**
 * In-memory localStorage mock for use in Vitest/jsdom test environments.
 *
 * Usage:
 *   import { localStorageMock } from '../helpers/localStorageMock.js';
 *
 *   beforeEach(() => {
 *     localStorageMock.reset();
 *     Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });
 *   });
 */

const _store = new Map();

export const localStorageMock = {
  /**
   * Retrieves the value for the given key, or null if not present.
   * @param {string} key
   * @returns {string|null}
   */
  getItem(key) {
    return _store.has(key) ? _store.get(key) : null;
  },

  /**
   * Stores a string value under the given key.
   * @param {string} key
   * @param {string} value
   */
  setItem(key, value) {
    _store.set(key, String(value));
  },

  /**
   * Removes the entry for the given key.
   * @param {string} key
   */
  removeItem(key) {
    _store.delete(key);
  },

  /**
   * Clears all stored entries.
   */
  clear() {
    _store.clear();
  },

  /**
   * Resets the mock to an empty state. Call this in beforeEach to
   * prevent state leaking between tests.
   */
  reset() {
    _store.clear();
  },

  /** Returns the number of stored entries. */
  get length() {
    return _store.size;
  },

  /**
   * Returns the key at the given numeric index (insertion order).
   * @param {number} index
   * @returns {string|null}
   */
  key(index) {
    const keys = Array.from(_store.keys());
    return index >= 0 && index < keys.length ? keys[index] : null;
  },
};
=======
/**
 * In-memory localStorage mock for use in Vitest/jsdom test environments.
 *
 * Usage:
 *   import { localStorageMock } from '../helpers/localStorageMock.js';
 *
 *   beforeEach(() => {
 *     localStorageMock.reset();
 *     Object.defineProperty(globalThis, 'localStorage', { value: localStorageMock, writable: true });
 *   });
 */

const _store = new Map();

export const localStorageMock = {
  /**
   * Retrieves the value for the given key, or null if not present.
   * @param {string} key
   * @returns {string|null}
   */
  getItem(key) {
    return _store.has(key) ? _store.get(key) : null;
  },

  /**
   * Stores a string value under the given key.
   * @param {string} key
   * @param {string} value
   */
  setItem(key, value) {
    _store.set(key, String(value));
  },

  /**
   * Removes the entry for the given key.
   * @param {string} key
   */
  removeItem(key) {
    _store.delete(key);
  },

  /**
   * Clears all stored entries.
   */
  clear() {
    _store.clear();
  },

  /**
   * Resets the mock to an empty state. Call this in beforeEach to
   * prevent state leaking between tests.
   */
  reset() {
    _store.clear();
  },

  /** Returns the number of stored entries. */
  get length() {
    return _store.size;
  },

  /**
   * Returns the key at the given numeric index (insertion order).
   * @param {number} index
   * @returns {string|null}
   */
  key(index) {
    const keys = Array.from(_store.keys());
    return index >= 0 && index < keys.length ? keys[index] : null;
  },
};
>>>>>>> dc941aa20d5e0a686ec3a949718d36feb86f3c7f
