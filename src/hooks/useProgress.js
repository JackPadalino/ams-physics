// The signed-in person's saved work. Components using these update by themselves when it changes.
// To change a record, call changeRecord from lib/progress.js.
import { useSyncExternalStore } from 'react';
import { allWork, saveStatus, subscribe } from '../lib/progress.js';

export const useWork = () => useSyncExternalStore(subscribe, allWork);                    // { lessonId: record }
export const useRecord = (id) => useSyncExternalStore(subscribe, () => allWork()[id]);    // undefined if never opened
export const useSaveStatus = () => useSyncExternalStore(subscribe, saveStatus);
