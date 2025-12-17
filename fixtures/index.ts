import { mergeTests } from '@playwright/test';
import { test as test1, expect as confExpect } from './conf';

export const test = mergeTests([test1]);

export const expect = confExpect;