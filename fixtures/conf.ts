import { test as base, TestInfo } from '@playwright/test';
import { mergeConfig } from '../utlis/merge.conf';

export const test = base.extend<{ conf: any }>({
    conf: async ({ }, use: any, testInfo: TestInfo) => {
        const testFilePath = testInfo.file;

        let caseID: any = testInfo?.tags ? [0] : undefined;

        if (!caseID) {
            throw new Error(`caseID tag is missing in test: ${testInfo.title}`);
        }

        caseID = caseID.replace('@', '');

        const env = process.env.TEST_ENV || 'dev';

        const conf = mergeConfig(testFilePath, caseID, env, 'all');
        await use(conf);
    }
});

export { expect } from "@playwright/test";