import { APIRequestContext, Page } from "@playwright/test";
export class BasePage {
    page: Page | undefined;
    baseURL: string = "";
    request: APIRequestContext | undefined;

    constructor(page?: Page, request?: APIRequestContext) {
        this.page = page;
        this.request = request;
        this.baseURL = process.env.BASE_URL || "http://localhost:3000";
    }

    async goTo(url: string) {
        return this.page?.goto(url);
    }

    genLocator(locator: string) {
        return this.page?.locator(locator);
    }

    async reload() {
        await this.page?.reload();
    }
}