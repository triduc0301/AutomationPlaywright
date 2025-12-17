import merge from 'lodash.merge';
import path from 'path';
import fs from 'fs';

export function mergeConfig(testFilePath: string, caseID: string, env: string, type: string) {
    const testDir = path.dirname(testFilePath); // Lấy thư mục chứa file test
    const testBase = path.basename(testFilePath, '.spec.ts'); // Lấy tên file test không có đuôi .spec.ts
    const jsonFile = path.join(testDir, `${testBase}.json`); // Tạo đường dẫn đến file json tương ứng
    let configRaw: any;

    if (!fs.existsSync(jsonFile)) {
        throw new Error(`Configuration file not found: ${jsonFile}`);
    }

    try {
        configRaw = JSON.parse(fs.readFileSync(jsonFile, 'utf-8'));
    } catch (error) {
        throw new Error(`Error parsing JSON file: ${jsonFile}`);
    }
    
    // Hàm lấy giá trị từ object theo chuỗi keys
    const get = (obj: any, ...keys: string[]) => keys.reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);

    const merged = { data: {}, expect: {} };

    const rules = [
        {
            // Lấy cấu hình từ common.suite_config
            types: ["all", "suiteConf"],
            paths: ['common', 'suite_config']
        },
        {
            // Lấy cấu hình từ common.case_config[caseID]
            types: ["all", "caseConf"],
            paths: ['common', 'case_config', caseID]
        },
        {
            //Lấy cấu hình từ by_env[env].suite_config
            types: ["all", "suiteConf"],
            paths: ['by_env', env, 'suite_config']
        },
        {
            // Lấy cấu hình từ by_env[env].case_config[caseID]
            types: ["all", "caseConf"],
            paths: ['by_env', env, 'case_config', caseID]
        }
    ];

    for (const rule of rules) {
        if (rule.types.includes(type)) {
            const conf = get(configRaw, ...rule.paths) || {};
            merge(merged.data, conf.data || {});
            merge(merged.expect, conf.expect || {});
        }
    }

    if (Object.keys(merged.data).length === 0 && Object.keys(merged.expect).length === 0) {
        throw new Error(`No configuration found for caseID: ${caseID}, env: ${env}, type: ${type}`);
    }

    return merged;
}