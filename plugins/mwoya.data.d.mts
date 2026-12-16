import mwoyaData = require('./mwoya.data.js');

export type {
  MwDataGetOptions,
  MwDataSetOptions,
  MwDataClearOptions,
  MwDataApi,
  MwDataPlugin
} from './mwoya.data.js';

export declare const version: mwoyaData.MwDataApi['version'];
export declare const get: mwoyaData.MwDataApi['get'];
export declare const set: mwoyaData.MwDataApi['set'];
export declare const clear: mwoyaData.MwDataApi['clear'];

export default mwoyaData;
