import { AppError } from '../errors/app.error';

export const validateRequired = (data: any, requiredFields: string[]) => {
  const missingFields = requiredFields.filter((field) => !String(data[field]));
  if (missingFields.length > 0) {
    throw new AppError(
      `Missing required fields: ${missingFields.join(', ')}`,
      400,
    );
  }
  return data;
};
