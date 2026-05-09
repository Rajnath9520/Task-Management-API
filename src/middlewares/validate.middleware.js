import { AppError } from '../utils/helpers.js';


export const validate = (schema, target = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[target], {
    abortEarly: false,
    stripUnknown: true,
    convert: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message.replace(/['"]/g, ''));
    return next(new AppError('Validation failed', 422, messages));
  }

  req[target] = value; 
  next();
};
