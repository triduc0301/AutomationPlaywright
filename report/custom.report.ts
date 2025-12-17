import { FullConfig, FullResult, Reporter, Suite, TestCase, TestResult } from '@playwright/test/reporter';
import * as dotenv from "dotenv";
import * as path from "path";

const pathEnvFile = path.join(__dirname, `.env`);
dotenv.config({ path: pathEnvFile });

export default class CustomReporterDucbt implements Reporter {
    totalTest: number = 0;
    passedCases: Record<string, any> = {};
    failedCases: Record<string, any> = {};
    timeoutCases: Record<string, any> = {};
    flakyCases: Record<string, any> = {};

    async onBegin(config: FullConfig, suite: Suite): Promise<void> {
        this.totalTest = suite.allTests().length;
    }

    onTestBegin(test: TestCase, result: TestResult): void {

    }

    onTestEnd(test: TestCase, result: TestResult): void {
        const testInfo = {
            status: result.status,
            duration: result.duration / 1000,
            retry: result.retry,
        };

        switch (result.status) {
            case 'passed':
                this.passedCases[test.title] = testInfo;
                break;
            case 'failed':
                this.failedCases[test.title] = testInfo;
                break;
            case 'timedOut':
                this.timeoutCases[test.title] = testInfo;
                break;
        }
    }

    async onEnd(result: FullResult): Promise<void | { status?: FullResult['status']; } | undefined> {
        //Get content
        const content: string[] = [];
        content.push(`Total tests: ${this.totalTest}`);
        const passTests = new Set(Object.keys(this.passedCases));
        const failedTests = new Set(Object.keys(this.failedCases));
        const flakyTests = [...passTests].filter((key) => failedTests.has(key));

        for (const key of flakyTests) {
            const testInfo = this.passedCases[key] || this.failedCases[key];
            delete this.passedCases[key];
            delete this.failedCases[key];
            this.flakyCases[key] = testInfo;
        }

        const testResults = [
            {
                title: 'Passed tests',
                totalNum: Object.keys(this.passedCases).length,
                allTests: Object.keys(this.passedCases).map((key) => `${key} - retry: ${this.passedCases[key].retry} - (${this.passedCases[key].duration.toFixed(2)}s)`),
            },
            {
                title: 'Failed tests',
                totalNum: Object.keys(this.failedCases).length,
                allTests: Object.keys(this.failedCases).map((key) => `${key} - retry: ${this.failedCases[key].retry} - (${this.failedCases[key].duration.toFixed(2)}s)`),
            },
            {
                title: 'Time out tests',
                totalNum: Object.keys(this.timeoutCases).length,
                allTests: Object.keys(this.timeoutCases).map((key) => `${key} - retry: ${this.timeoutCases[key].retry} - (${this.timeoutCases[key].duration.toFixed(2)}s)`),
            },
            {
                title: 'Flaky tests',
                totalNum: Object.keys(this.flakyCases).length,
                allTests: Object.keys(this.flakyCases).map((key) => `${key} - retry: ${this.flakyCases[key].retry} - (${this.flakyCases[key].duration.toFixed(2)}s)`),
            },
        ];

        for (const test of testResults) {
            content.push(`- ${test.title}: ${test.totalNum}/${this.totalTest} (${(test.totalNum / this.totalTest * 100).toFixed(2)}%)`);
            for (const item of test.allTests) {
                content.push(`  - ${item}`);
            }
        }

        //Send noti
        const bodyDiscord = {
            content: content.join('\n')
        };

        const bodySlack = {
            text: content.join('\n')
        };

        const bodyTele = {
            chat_id: process.env.TELEGRAM_CHATID,
            text: content.join('\n')
        }

        const channelsToNoti = process.env.REPORT_CHANNELS?.split(',').map(channel => channel.trim());

        const urlSlack: string = process.env.SLACK_WEBHOOK || "";
        const urlDiscord: string = process.env.DISCORD_WEBHOOK || "";
        const urlTele: string = process.env.TELEGRAM_WEBHOOK || "";

        const channelMap: Record<string, { body: any; url: string }> = {
            slack: { body: bodySlack, url: urlSlack },
            discord: { body: bodyDiscord, url: urlDiscord },
            telegram: { body: bodyTele, url: urlTele },
        };

        if (channelsToNoti) {
            for (const channel of channelsToNoti) {
                await sendMessage(channelMap[channel].body, channelMap[channel].url);
            }
        }
    }
}

export async function sendMessage(body: any, webhook: string) {
    const response = await fetch(webhook, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
    });

    console.log(response.status);
}