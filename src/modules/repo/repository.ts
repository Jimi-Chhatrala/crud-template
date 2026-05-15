import { sheets } from '../../config/google';
import { validateRequired } from '../../core/validators/validator';
import { ENV } from '../../config/env';
import { AppError } from 'src/core/errors/app.error';
import { UUID } from 'crypto';
const { v4: uuidv4 } = require('uuid');

export class Repository {
  async funGetTableWithCountWhereData(params: {
    limit: number;
    offset: number;
    table: any;
    attributes: string[];
  }) {
    validateRequired(params, ['limit', 'offset', 'table', 'attributes']);

    const result: any = { count: 0, rows: [] };
    const totalRecords = await this.funManageTotalRecordsCount(params);
    if (totalRecords === 0) {
      return result;
    }

    const to = totalRecords - params.offset + 1;
    if (to <= 0) {
      return result;
    }

    const from = Math.max(to - 9, 2);

    const ranges = params.attributes.map((attribute) => {
      const alphabet = params.table.columns[attribute];
      if (!alphabet) {
        throw new AppError(`Invalid attribute: ${attribute}`, 400);
      }
      return `${params.table.name}!${alphabet}${from}:${alphabet}${to}`;
    });

    let response: any = await sheets.spreadsheets.values.batchGet({
      spreadsheetId: ENV.SPREADSHEET_ID,
      ranges: ranges,
      valueRenderOption: 'FORMATTED_VALUE',
    });
    response = response.data.valueRanges || null;
    if (!response) {
      return result;
    }

    const maxRecordCount = Math.max(
      ...response.map((range: any) => range.values?.length || 0),
    );

    const rows: any = [];

    for (let i = 0; i < maxRecordCount; i++) {
      const row: any = {};

      for (let j = 0; j < params.attributes.length; j++) {
        const attribute = params.attributes[j];
        row[attribute] = response[j].values?.[i]?.[0] || null;
      }
      // row.id = from + i;
      rows.unshift(row);
    }
    result.count = totalRecords;
    result.rows = rows;
    return result;
  }

  async funManageTotalRecordsCount(params: { table: any }) {
    validateRequired(params, ['table']);

    let response = await sheets.spreadsheets.values.get({
      spreadsheetId: ENV.SPREADSHEET_ID,
      range: `${params.table.name}!Z1`,
      valueRenderOption: 'UNFORMATTED_VALUE',
    });
    return response.data.values?.[0]?.[0] || 0;
  }

  async funTestConnection() {
    let response = await sheets.spreadsheets.get({
      spreadsheetId: ENV.SPREADSHEET_ID,
    });
    return response.data.properties?.title || null;
  }

  async funDeleteRowById(params: { table: any; id: number }) {
    validateRequired(params, ['table', 'id']);

    const meta = await sheets.spreadsheets.get({
      spreadsheetId: ENV.SPREADSHEET_ID,
    });

    const sheetId = meta.data.sheets?.find(
      (sheet: any) => sheet.properties?.title === params.table.name,
    )?.properties?.sheetId;

    if (!String(sheetId)) {
      throw new AppError('Table not found', 404);
    }

    const requests = [
      {
        deleteDimension: {
          range: {
            sheetId: sheetId,
            dimension: 'ROWS',
            startIndex: params.id - 1,
            endIndex: params.id,
          },
        },
      },
    ];

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: ENV.SPREADSHEET_ID,
      requestBody: {
        requests,
      },
    });
    return true;
  }

  async funUpdateRowById(params: { table: any; id: UUID; data: any }) {
    validateRequired(params, ['table', 'id', 'data']);

    let idList: any = await sheets.spreadsheets.values.get({
      spreadsheetId: ENV.SPREADSHEET_ID,
      range: `${params.table.name}!A:A`,
      valueRenderOption: 'UNFORMATTED_VALUE',
    });
    idList = idList?.data?.values?.flat() || [];

    params.id = idList?.indexOf(params?.id) + 1;

    const now = new Date().toISOString();
    params.data.updated_at = now;

    const requests = Object.entries(params.data)
      .filter(([key]) => params.table.columns[key])
      .map(([key, value]) => ({
        range: `${params.table.name}!${params.table.columns[key]}${params.id}`,
        values: [[value]],
      }));

    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: ENV.SPREADSHEET_ID,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: requests,
      },
    });
    return true;
  }

  async funInsertRow(params: { table: any; data: any }) {
    validateRequired(params, ['table', 'data']);

    const now = new Date().toISOString();
    params.data.id = uuidv4();
    params.data.created_at = now;
    params.data.updated_at = now;

    const row = Object.keys(params.table.columns).map(
      (column) => params.data[column],
    );

    await sheets.spreadsheets.values.append({
      spreadsheetId: ENV.SPREADSHEET_ID,
      range: params.table.name,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [row],
      },
    });
    return true;
  }
}
